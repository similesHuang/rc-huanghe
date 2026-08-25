import { OutboxTable } from "./outbox/outboxTable.js";
import { BusinessSystem } from "./outbox/businessSystem.js";
import { Relay } from "./relay/relay.js";
import { createGateway } from "./gateway/server.js";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForTaskStatus(
  taskTable: ReturnType<typeof createGateway>["taskTable"],
  taskId: number,
  statuses: string[],
  timeoutMs = 15000
) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const task = taskTable.get(taskId);
    if (task && statuses.includes(task.status)) return task;
    await sleep(200);
  }
  throw new Error(`task ${taskId} did not reach ${statuses.join("/")} in time`);
}

async function main() {
  console.log("请先在另一个终端运行: npm run mock-vendor\n");
  console.log("等待 2 秒确保 mock-vendor 已启动...\n");
  await sleep(2000);

  const { app, queue, taskTable, consumer, retryScheduler } = createGateway();
  await app.listen({ port: 3000 });
  console.log("notification gateway listening on :3000 (started by demo.ts)\n");

  const outbox = new OutboxTable();
  const orderSystem = new BusinessSystem("order_service", outbox);
  const relay = new Relay(outbox, queue, taskTable, 300);

  relay.start();
  consumer.start();
  retryScheduler.start();

  console.log("=== 场景1: 正常成功路径 ===");
  const task1 = orderSystem.submitNotification({
    vendor: "crm",
    eventType: "contact.activated",
    payload: { contactId: "c-001", status: "active" },
    idempotencyKey: "order_service:evt-001"
  });
  console.log(`业务系统写入 outbox 记录 id=${task1.id}`);
  const result1 = await waitForTaskStatus(taskTable, task1.id, ["SUCCESS", "FAILED", "DEAD"]);
  console.log(`最终状态: ${result1.status}\n`);

  console.log("=== 场景2: 幂等去重（同一 idempotencyKey 重复提交两次）===");
  const dup1 = orderSystem.submitNotification({
    vendor: "ad_platform",
    eventType: "user.registered",
    payload: { userId: "u-100" },
    idempotencyKey: "order_service:evt-002"
  });
  const dup2 = orderSystem.submitNotification({
    vendor: "ad_platform",
    eventType: "user.registered",
    payload: { userId: "u-100" },
    idempotencyKey: "order_service:evt-002"
  });
  console.log(`两次提交返回同一个 outbox 记录 id: ${dup1.id} === ${dup2.id} -> ${dup1.id === dup2.id}`);
  const result2 = await waitForTaskStatus(taskTable, dup1.id, ["SUCCESS", "FAILED", "DEAD"]);
  console.log(`最终状态: ${result2.status}\n`);

  console.log("=== 场景3: 供应商 5xx 触发重试 ===");
  console.log("提示：mock-vendor 默认返回 200。若要观察真实重试/DEAD 行为，可在 mock-vendor 中固定返回 500 后重启观察。\n");

  console.log(`演示结束，网关仍在运行，可执行: curl http://localhost:3000/tasks`);
  console.log("按 Ctrl+C 结束进程。");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

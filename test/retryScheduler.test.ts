import { describe, it, expect } from "vitest";
import { TaskTable, MAX_RETRIES } from "../src/gateway/taskTable.js";
import { InMemoryQueue } from "../src/mq/inMemoryQueue.js";
import { RetryScheduler } from "../src/gateway/retryScheduler.js";

function createTask(table: TaskTable, key: string) {
  return table.create({
    bizSystem: "order_service",
    vendor: "crm",
    eventType: "contact.activated",
    payload: {},
    idempotencyKey: key
  });
}

describe("retry backoff", () => {
  it("schedules nextRetryAt in the future and increments retryCount on failure", () => {
    const table = new TaskTable();
    const task = createTask(table, "r-1");
    table.tryClaim(task.id);
    const before = Date.now();
    table.markFailedRetryable(task.id);
    const updated = table.get(task.id)!;
    expect(updated.status).toBe("FAILED");
    expect(updated.retryCount).toBe(1);
    expect(updated.nextRetryAt).toBeGreaterThan(before);
  });

  it("marks task DEAD after exceeding max retries", () => {
    const table = new TaskTable();
    const task = createTask(table, "r-2");
    for (let i = 0; i < MAX_RETRIES; i++) {
      table.tryClaim(task.id);
      table.markFailedRetryable(task.id);
    }
    table.tryClaim(task.id);
    table.markFailedRetryable(task.id);
    const updated = table.get(task.id)!;
    expect(updated.status).toBe("DEAD");
    expect(updated.nextRetryAt).toBeNull();
  });
});

describe("RetryScheduler", () => {
  it("republishes only tasks whose nextRetryAt is due", () => {
    const table = new TaskTable();
    const queue = new InMemoryQueue();
    const scheduler = new RetryScheduler(table, queue, 500);

    const task = createTask(table, "r-3");
    table.tryClaim(task.id);
    table.markFailedRetryable(task.id);

    scheduler.pollOnce();
    expect(queue.consume()).toBeUndefined();

    const due = table.get(task.id)!;
    due.nextRetryAt = Date.now() - 1;

    scheduler.pollOnce();
    const entry = queue.consume();
    expect(entry?.message.taskId).toBe(task.id);
  });
});

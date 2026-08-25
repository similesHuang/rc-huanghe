import Fastify from "fastify";
import { InMemoryQueue } from "../mq/inMemoryQueue.js";
import { TaskTable } from "./taskTable.js";
import { Consumer } from "./consumer.js";
import { RetryScheduler } from "./retryScheduler.js";
import { adPlatformAdapter } from "./adapters/adPlatformAdapter.js";
import { crmAdapter } from "./adapters/crmAdapter.js";
import type { TaskStatus } from "../types.js";

export function createGateway() {
  const queue = new InMemoryQueue();
  const taskTable = new TaskTable();
  const consumer = new Consumer(queue, taskTable, [adPlatformAdapter, crmAdapter]);
  const retryScheduler = new RetryScheduler(taskTable, queue);

  const app = Fastify({ logger: true });

  app.get("/health", async () => ({ status: "ok" }));

  app.get("/tasks", async (request) => {
    const status = (request.query as { status?: TaskStatus }).status;
    return taskTable.list(status);
  });

  app.get("/tasks/:id", async (request, reply) => {
    const id = Number((request.params as { id: string }).id);
    const task = taskTable.get(id);
    if (!task) return reply.code(404).send({ error: "not found" });
    return task;
  });

  return { app, queue, taskTable, consumer, retryScheduler };
}

const isMain = process.argv[1] && process.argv[1].endsWith("server.ts");
if (isMain) {
  const { app, consumer, retryScheduler } = createGateway();
  consumer.start();
  retryScheduler.start();

  const port = 3000;
  app.listen({ port }, (err) => {
    if (err) {
      app.log.error(err);
      process.exit(1);
    }
    console.log(`notification gateway listening on :${port}`);
  });
}

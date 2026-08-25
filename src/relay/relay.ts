import type { OutboxTable } from "../outbox/outboxTable.js";
import type { InMemoryQueue } from "../mq/inMemoryQueue.js";
import type { TaskTable } from "../gateway/taskTable.js";

export class Relay {
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly outbox: OutboxTable,
    private readonly queue: InMemoryQueue,
    private readonly taskTable: TaskTable,
    private readonly pollIntervalMs = 500
  ) {}

  start(): void {
    this.timer = setInterval(() => this.pollOnce(), this.pollIntervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  pollOnce(): void {
    for (const record of this.outbox.findPending()) {
      const task = this.taskTable.create({
        bizSystem: record.bizSystem,
        vendor: record.vendor,
        eventType: record.eventType,
        payload: record.payload,
        idempotencyKey: record.idempotencyKey
      });
      this.queue.publish({ taskId: task.id });
      this.outbox.markSent(record.id);
    }
  }
}

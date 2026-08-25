import type { InMemoryQueue } from "../mq/inMemoryQueue.js";
import type { TaskTable } from "./taskTable.js";

export class RetryScheduler {
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(
    private readonly taskTable: TaskTable,
    private readonly queue: InMemoryQueue,
    private readonly pollIntervalMs = 500
  ) {}

  start(): void {
    this.timer = setInterval(() => this.pollOnce(), this.pollIntervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  pollOnce(): void {
    for (const task of this.taskTable.findDueForRetry()) {
      this.queue.publish({ taskId: task.id });
    }
  }
}

import type { InMemoryQueue } from "../mq/inMemoryQueue.js";
import type { TaskTable } from "./taskTable.js";
import type { VendorAdapter } from "./adapters/types.js";

export class Consumer {
  private timer: ReturnType<typeof setInterval> | undefined;
  private adapters: Map<string, VendorAdapter>;

  constructor(
    private readonly queue: InMemoryQueue,
    private readonly taskTable: TaskTable,
    adapters: VendorAdapter[],
    private readonly pollIntervalMs = 300
  ) {
    this.adapters = new Map(adapters.map((a) => [a.vendor, a]));
  }

  start(): void {
    this.timer = setInterval(() => this.pollOnce(), this.pollIntervalMs);
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async pollOnce(): Promise<void> {
    const entry = this.queue.consume();
    if (!entry) return;

    const { entryId, message } = entry;
    const claimed = this.taskTable.tryClaim(message.taskId);
    if (!claimed) {
      this.queue.ack(entryId);
      return;
    }

    const task = this.taskTable.get(message.taskId)!;
    const adapter = this.adapters.get(task.vendor);
    if (!adapter) {
      this.taskTable.markFailedPermanent(task.id);
      this.queue.ack(entryId);
      return;
    }

    try {
      const req = adapter.buildRequest(task);
      const res = await fetch(req.url, {
        method: req.method,
        headers: req.headers,
        body: JSON.stringify(req.body)
      });

      if (res.status >= 200 && res.status < 300) {
        this.taskTable.markSuccess(task.id);
      } else if (res.status >= 400 && res.status < 500) {
        this.taskTable.markFailedPermanent(task.id);
      } else {
        this.taskTable.markFailedRetryable(task.id);
      }
    } catch {
      this.taskTable.markFailedRetryable(task.id);
    } finally {
      this.queue.ack(entryId);
    }
  }
}

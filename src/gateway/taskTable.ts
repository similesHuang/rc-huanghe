import type { NotificationTask, TaskStatus } from "../types.js";

const RETRY_BACKOFF_MS = [1000, 5000, 15000, 30000];
const MAX_RETRIES = RETRY_BACKOFF_MS.length;

export class TaskTable {
  private tasks = new Map<number, NotificationTask>();
  private idempotencyIndex = new Map<string, number>();
  private nextId = 1;

  create(input: {
    bizSystem: string;
    vendor: string;
    eventType: string;
    payload: Record<string, unknown>;
    idempotencyKey: string;
  }): NotificationTask {
    const existingId = this.idempotencyIndex.get(input.idempotencyKey);
    if (existingId !== undefined) {
      return this.tasks.get(existingId)!;
    }
    const now = Date.now();
    const task: NotificationTask = {
      id: this.nextId++,
      bizSystem: input.bizSystem,
      vendor: input.vendor,
      eventType: input.eventType,
      payload: input.payload,
      idempotencyKey: input.idempotencyKey,
      status: "PENDING",
      retryCount: 0,
      nextRetryAt: null,
      createdAt: now,
      updatedAt: now
    };
    this.tasks.set(task.id, task);
    this.idempotencyIndex.set(input.idempotencyKey, task.id);
    return task;
  }

  get(id: number): NotificationTask | undefined {
    return this.tasks.get(id);
  }

  list(status?: TaskStatus): NotificationTask[] {
    const all = [...this.tasks.values()];
    return status ? all.filter((t) => t.status === status) : all;
  }

  tryClaim(id: number): boolean {
    const task = this.tasks.get(id);
    if (!task) return false;
    if (task.status !== "PENDING" && task.status !== "FAILED") return false;
    task.status = "PROCESSING";
    task.updatedAt = Date.now();
    return true;
  }

  markSuccess(id: number): void {
    const task = this.tasks.get(id);
    if (!task) return;
    task.status = "SUCCESS";
    task.updatedAt = Date.now();
  }

  markFailedRetryable(id: number): void {
    const task = this.tasks.get(id);
    if (!task) return;
    if (task.retryCount >= MAX_RETRIES) {
      task.status = "DEAD";
      task.nextRetryAt = null;
    } else {
      task.status = "FAILED";
      task.nextRetryAt = Date.now() + RETRY_BACKOFF_MS[task.retryCount];
      task.retryCount += 1;
    }
    task.updatedAt = Date.now();
  }

  markFailedPermanent(id: number): void {
    const task = this.tasks.get(id);
    if (!task) return;
    task.status = "FAILED";
    task.nextRetryAt = null;
    task.updatedAt = Date.now();
  }

  findDueForRetry(): NotificationTask[] {
    const now = Date.now();
    return [...this.tasks.values()].filter(
      (t) => t.status === "FAILED" && t.nextRetryAt !== null && t.nextRetryAt <= now
    );
  }
}

export { MAX_RETRIES, RETRY_BACKOFF_MS };

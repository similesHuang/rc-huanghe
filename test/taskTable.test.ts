import { describe, it, expect } from "vitest";
import { TaskTable } from "../src/gateway/taskTable.js";

function makeInput(idempotencyKey: string) {
  return {
    bizSystem: "order_service",
    vendor: "crm",
    eventType: "contact.activated",
    payload: { contactId: "c-1" },
    idempotencyKey
  };
}

describe("TaskTable", () => {
  it("dedupes tasks with the same idempotencyKey", () => {
    const table = new TaskTable();
    const a = table.create(makeInput("key-1"));
    const b = table.create(makeInput("key-1"));
    expect(a.id).toBe(b.id);
    expect(table.list()).toHaveLength(1);
  });

  it("allows claiming a PENDING task and moves it to PROCESSING", () => {
    const table = new TaskTable();
    const task = table.create(makeInput("key-2"));
    expect(table.tryClaim(task.id)).toBe(true);
    expect(table.get(task.id)!.status).toBe("PROCESSING");
  });

  it("rejects claiming a task that is already PROCESSING", () => {
    const table = new TaskTable();
    const task = table.create(makeInput("key-3"));
    expect(table.tryClaim(task.id)).toBe(true);
    expect(table.tryClaim(task.id)).toBe(false);
  });

  it("allows re-claiming a FAILED task for retry", () => {
    const table = new TaskTable();
    const task = table.create(makeInput("key-4"));
    table.tryClaim(task.id);
    table.markFailedRetryable(task.id);
    expect(table.get(task.id)!.status).toBe("FAILED");
    expect(table.tryClaim(task.id)).toBe(true);
  });

  it("marks permanent failure without scheduling retry", () => {
    const table = new TaskTable();
    const task = table.create(makeInput("key-5"));
    table.tryClaim(task.id);
    table.markFailedPermanent(task.id);
    const result = table.get(task.id)!;
    expect(result.status).toBe("FAILED");
    expect(result.nextRetryAt).toBeNull();
    expect(table.findDueForRetry()).toHaveLength(0);
  });
});

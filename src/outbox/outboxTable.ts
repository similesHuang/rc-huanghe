import type { OutboxRecord } from "../types.js";

export class OutboxTable {
  private records = new Map<number, OutboxRecord>();
  private idempotencyIndex = new Map<string, number>();
  private nextId = 1;

  insert(input: {
    bizSystem: string;
    vendor: string;
    eventType: string;
    payload: Record<string, unknown>;
    idempotencyKey: string;
  }): OutboxRecord {
    const existingId = this.idempotencyIndex.get(input.idempotencyKey);
    if (existingId !== undefined) {
      return this.records.get(existingId)!;
    }
    const record: OutboxRecord = {
      id: this.nextId++,
      bizSystem: input.bizSystem,
      vendor: input.vendor,
      eventType: input.eventType,
      payload: input.payload,
      idempotencyKey: input.idempotencyKey,
      status: "PENDING",
      createdAt: Date.now()
    };
    this.records.set(record.id, record);
    this.idempotencyIndex.set(input.idempotencyKey, record.id);
    return record;
  }

  findPending(): OutboxRecord[] {
    return [...this.records.values()].filter((r) => r.status === "PENDING");
  }

  markSent(id: number): void {
    const record = this.records.get(id);
    if (record) record.status = "SENT";
  }
}

import type { OutboxTable } from "./outboxTable.js";

export class BusinessSystem {
  constructor(
    private readonly name: string,
    private readonly outbox: OutboxTable
  ) {}

  submitNotification(input: {
    vendor: string;
    eventType: string;
    payload: Record<string, unknown>;
    idempotencyKey: string;
  }) {
    return this.outbox.insert({
      bizSystem: this.name,
      vendor: input.vendor,
      eventType: input.eventType,
      payload: input.payload,
      idempotencyKey: input.idempotencyKey
    });
  }
}

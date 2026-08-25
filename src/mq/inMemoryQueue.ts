import type { MQMessage } from "../types.js";

interface QueueEntry {
  id: number;
  message: MQMessage;
  delivered: boolean;
}

export class InMemoryQueue {
  private entries: QueueEntry[] = [];
  private nextEntryId = 1;

  publish(message: MQMessage): void {
    this.entries.push({ id: this.nextEntryId++, message, delivered: false });
  }

  consume(): { entryId: number; message: MQMessage } | undefined {
    const entry = this.entries.find((e) => !e.delivered);
    if (!entry) return undefined;
    entry.delivered = true;
    return { entryId: entry.id, message: entry.message };
  }

  ack(entryId: number): void {
    this.entries = this.entries.filter((e) => e.id !== entryId);
  }
}

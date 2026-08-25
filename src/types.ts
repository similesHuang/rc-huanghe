export type TaskStatus = "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "DEAD";

export interface OutboxRecord {
  id: number;
  bizSystem: string;
  vendor: string;
  eventType: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  status: "PENDING" | "SENT";
  createdAt: number;
}

export interface NotificationTask {
  id: number;
  bizSystem: string;
  vendor: string;
  eventType: string;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  status: TaskStatus;
  retryCount: number;
  nextRetryAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface MQMessage {
  taskId: number;
}

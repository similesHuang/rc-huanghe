import type { NotificationTask } from "../../types.js";

export interface VendorRequest {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export interface VendorAdapter {
  vendor: string;
  buildRequest(task: NotificationTask): VendorRequest;
}

import type { NotificationTask } from "../../types.js";
import type { VendorAdapter, VendorRequest } from "./types.js";

export const crmAdapter: VendorAdapter = {
  vendor: "crm",
  buildRequest(task: NotificationTask): VendorRequest {
    return {
      url: "http://localhost:3001/vendor/crm/contact-status",
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": "mock-crm-api-key"
      },
      body: {
        contact_id: task.payload.contactId,
        status: task.payload.status,
        source_system: task.bizSystem
      }
    };
  }
};

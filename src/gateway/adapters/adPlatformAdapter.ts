import type { NotificationTask } from "../../types.js";
import type { VendorAdapter, VendorRequest } from "./types.js";

export const adPlatformAdapter: VendorAdapter = {
  vendor: "ad_platform",
  buildRequest(task: NotificationTask): VendorRequest {
    return {
      url: "http://localhost:3001/vendor/ad-platform/register-event",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer mock-ad-platform-token"
      },
      body: {
        event: task.eventType,
        user_id: task.payload.userId,
        biz_system: task.bizSystem
      }
    };
  }
};

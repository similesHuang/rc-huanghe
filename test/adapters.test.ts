import { describe, it, expect } from "vitest";
import { adPlatformAdapter } from "../src/gateway/adapters/adPlatformAdapter.js";
import { crmAdapter } from "../src/gateway/adapters/crmAdapter.js";
import type { NotificationTask } from "../src/types.js";

function makeTask(overrides: Partial<NotificationTask>): NotificationTask {
  return {
    id: 1,
    bizSystem: "order_service",
    vendor: "crm",
    eventType: "contact.activated",
    payload: {},
    idempotencyKey: "key",
    status: "PENDING",
    retryCount: 0,
    nextRetryAt: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...overrides
  };
}

describe("adPlatformAdapter", () => {
  it("builds a POST request with bearer auth and mapped payload", () => {
    const task = makeTask({ vendor: "ad_platform", eventType: "user.registered", payload: { userId: "u-1" } });
    const req = adPlatformAdapter.buildRequest(task);
    expect(req.method).toBe("POST");
    expect(req.headers.Authorization).toContain("Bearer");
    expect(req.body.user_id).toBe("u-1");
  });
});

describe("crmAdapter", () => {
  it("builds a PUT request with api key header and mapped payload", () => {
    const task = makeTask({ payload: { contactId: "c-1", status: "active" } });
    const req = crmAdapter.buildRequest(task);
    expect(req.method).toBe("PUT");
    expect(req.headers["X-Api-Key"]).toBeDefined();
    expect(req.body.contact_id).toBe("c-1");
    expect(req.body.status).toBe("active");
  });
});

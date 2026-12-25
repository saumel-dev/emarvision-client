import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/applications/checkout/webhook/route.js";

const envKeys = ["MPGS_CHECKOUT_ENABLED", "MPGS_ENVIRONMENT", "MPGS_API_BASE_URL", "MPGS_API_VERSION", "MPGS_MERCHANT_ID", "MPGS_API_PASSWORD", "MPGS_WEBHOOK_SECRET", "NEXT_PUBLIC_BASE_URL"];
const previousEnv = () => Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
function setTestEnv() {
  Object.assign(process.env, {
    MPGS_CHECKOUT_ENABLED: "true", MPGS_ENVIRONMENT: "test", MPGS_API_BASE_URL: "https://test-gateway.example.test",
    MPGS_API_VERSION: "100", MPGS_MERCHANT_ID: "TEST123", MPGS_API_PASSWORD: "private-password",
    MPGS_WEBHOOK_SECRET: "notification-secret-value", NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
  });
}
function restoreEnv(saved) {
  for (const key of envKeys) {
    if (saved[key] === undefined) delete process.env[key];
    else process.env[key] = saved[key];
  }
}
function notification(id, orderId = "EMV-hook") {
  return { headers: new Headers({ "X-Notification-Secret": "notification-secret-value", "X-Notification-ID": id }), text: async () => JSON.stringify({ order: { id: orderId }, ignored: "not used" }) };
}
function paidOrder() {
  return { result: "SUCCESS", id: "EMV-hook", amount: "80.00", currency: "SAR", status: "CAPTURED", transaction: [{ result: "SUCCESS", id: "TX-hook", transaction: { id: "TX-hook", type: "PAYMENT", amount: "80.00", currency: "SAR" } }] };
}

test("webhook verifies the secret, retrieves the order, and processes a repeated notification ID once", async () => {
  const savedEnv = previousEnv();
  const oldFetch = globalThis.fetch;
  setTestEnv();
  let saved = false;
  let lookups = 0;
  globalThis.__securityCheckoutApplication = {
    payment: { method: "onlineCard", status: "pending", amount: 80, verifiedBy: "", verifiedAt: null, mpgsAttempts: [{ orderId: "EMV-hook", amount: 80, currency: "SAR", state: "initiated", notificationIds: [], processingNotificationId: "", processingNotificationAt: null }] },
    async save() { saved = true; },
  };
  globalThis.fetch = async () => { lookups++; return { ok: true, json: async () => paidOrder() }; };
  try {
    const first = await POST(notification("NOTIFY-1"));
    assert.equal(first.status, 200);
    assert.equal(lookups, 1);
    assert.equal(globalThis.__securityCheckoutApplication.payment.status, "paid");
    assert.equal(globalThis.__mpgsWebhookReceipts.get("NOTIFY-1").state, "processed");
    const duplicate = await POST(notification("NOTIFY-1"));
    assert.equal(duplicate.status, 200);
    assert.equal(lookups, 1);
    assert.equal(saved, true);
  } finally {
    globalThis.fetch = oldFetch;
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__mpgsWebhookReceipts;
    restoreEnv(savedEnv);
  }
});

test("webhook fails closed for missing secret, rejects bad secret, and ignores unknown or missing order IDs", async () => {
  const savedEnv = previousEnv();
  const oldFetch = globalThis.fetch;
  setTestEnv();
  let lookups = 0;
  globalThis.__securityCheckoutApplication = { payment: { method: "onlineCard", status: "pending", mpgsAttempts: [] }, async save() {} };
  globalThis.fetch = async () => { lookups++; return { ok: true, json: async () => paidOrder() }; };
  try {
    delete process.env.MPGS_WEBHOOK_SECRET;
    assert.equal((await POST(notification("NOTIFY-2"))).status, 503);
    process.env.MPGS_WEBHOOK_SECRET = "notification-secret-value";
    const badSecret = await POST({ headers: new Headers({ "X-Notification-Secret": "wrong", "X-Notification-ID": "NOTIFY-3" }), text: async () => JSON.stringify({ order: { id: "EMV-hook" } }) });
    assert.equal(badSecret.status, 401);
    assert.equal((await POST(notification("NOTIFY-4", "UNKNOWN-ORDER"))).status, 200);
    assert.equal((await POST({ headers: new Headers({ "X-Notification-Secret": "notification-secret-value", "X-Notification-ID": "NOTIFY-5" }), text: async () => "{}" })).status, 200);
    assert.equal(lookups, 0);
    assert.equal(globalThis.__securityCheckoutApplication.payment.status, "pending");
  } finally {
    globalThis.fetch = oldFetch;
    delete globalThis.__securityCheckoutApplication;
    restoreEnv(savedEnv);
  }
});

test("temporary Retrieve Order failure returns non-2xx and the same notification ID succeeds on retry", async () => {
  const savedEnv = previousEnv();
  const oldFetch = globalThis.fetch;
  setTestEnv();
  let fail = true;
  let lookups = 0;
  let saves = 0;
  globalThis.__securityCheckoutApplication = {
    payment: { method: "onlineCard", status: "pending", amount: 80, verifiedBy: "", verifiedAt: null, mpgsAttempts: [{ orderId: "EMV-hook", amount: 80, currency: "SAR", state: "initiated", notificationIds: [], processingNotificationId: "", processingNotificationAt: null }] },
    async save() { saves++; },
  };
  globalThis.fetch = async () => {
    lookups++;
    if (fail) throw new Error("temporary gateway problem");
    return { ok: true, json: async () => paidOrder() };
  };
  try {
    const first = await POST(notification("NOTIFY-6"));
    assert.equal(first.status, 503);
    assert.equal(globalThis.__mpgsWebhookReceipts.get("NOTIFY-6").state, "retry");
    assert.equal(lookups, 1);
    assert.equal(saves, 0);
    assert.equal(globalThis.__securityCheckoutApplication.payment.status, "pending");
    fail = false;
    const retry = await POST(notification("NOTIFY-6"));
    assert.equal(retry.status, 200);
    assert.equal(globalThis.__mpgsWebhookReceipts.get("NOTIFY-6").state, "processed");
    assert.equal(globalThis.__securityCheckoutApplication.payment.status, "paid");
    assert.equal(lookups, 2);
    assert.equal(saves, 1);
  } finally {
    globalThis.fetch = oldFetch;
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__mpgsWebhookReceipts;
    restoreEnv(savedEnv);
  }
});

test("webhook ignores payment claims in the body and relies on Retrieve Order", async () => {
  const savedEnv = previousEnv();
  const oldFetch = globalThis.fetch;
  setTestEnv();
  const application = {
    payment: { method: "onlineCard", status: "pending", amount: 80, verifiedBy: "", verifiedAt: null, mpgsAttempts: [{ orderId: "EMV-hook", amount: 80, currency: "SAR", state: "initiated" }] },
    async save() {},
  };
  globalThis.__securityCheckoutApplication = application;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ result: "SUCCESS", id: "EMV-hook", amount: "80.00", currency: "SAR", status: "PENDING", transaction: [] }) });
  try {
    const request = {
      headers: new Headers({ "X-Notification-Secret": "notification-secret-value", "X-Notification-ID": "NOTIFY-7" }),
      text: async () => JSON.stringify({ order: { id: "EMV-hook", result: "SUCCESS", status: "CAPTURED", amount: "80.00", currency: "SAR" }, transaction: [{ result: "SUCCESS", type: "PAYMENT" }] }),
    };
    const response = await POST(request);
    assert.equal(response.status, 200);
    assert.equal(application.payment.status, "pending");
    assert.equal(application.payment.mpgsAttempts[0].state, "pending");
  } finally {
    globalThis.fetch = oldFetch;
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__mpgsWebhookReceipts;
    restoreEnv(savedEnv);
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { applyMpgsReconciliation, classifyMpgsOrder, retrieveMpgsOrder } from "../src/app/lib/mpgsPayment.js";

const env = {
  MPGS_CHECKOUT_ENABLED: "true", MPGS_ENVIRONMENT: "test", MPGS_API_BASE_URL: "https://test-gateway.example.test",
  MPGS_API_VERSION: "100", MPGS_MERCHANT_ID: "TEST123", MPGS_API_PASSWORD: "hidden-password", NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
};

function capturedOrder(overrides = {}) {
  return {
    result: "SUCCESS", id: "EMV-order-1", amount: "25.50", currency: "SAR", status: "CAPTURED",
    transaction: [{ result: "SUCCESS", id: "TX-1", transaction: { id: "TX-1", type: "PAYMENT", amount: "25.50", currency: "SAR" } }],
    ...overrides,
  };
}

test("Retrieve Order classification marks paid only for a captured successful matching SAR payment", () => {
  assert.deepEqual(classifyMpgsOrder(capturedOrder(), { orderId: "EMV-order-1", amount: 25.5 }), { state: "paid", gatewayStatus: "CAPTURED", transactionId: "TX-1" });
  assert.equal(classifyMpgsOrder(capturedOrder({ id: "other" }), { orderId: "EMV-order-1", amount: 25.5 }).state, "unknown");
  assert.equal(classifyMpgsOrder(capturedOrder({ amount: "25.49" }), { orderId: "EMV-order-1", amount: 25.5 }).state, "unknown");
  assert.equal(classifyMpgsOrder(capturedOrder({ currency: "USD" }), { orderId: "EMV-order-1", amount: 25.5 }).state, "unknown");
  assert.equal(classifyMpgsOrder(capturedOrder({ transaction: [{ result: "SUCCESS", transaction: { type: "PAYMENT", amount: "25.50", currency: "USD" } }] }), { orderId: "EMV-order-1", amount: 25.5 }).state, "pending");
  assert.equal(classifyMpgsOrder(capturedOrder({ transaction: [{ result: "FAILURE", transaction: { type: "PAYMENT", amount: "25.50", currency: "SAR" } }] }), { orderId: "EMV-order-1", amount: 25.5 }).state, "pending");
});

test("failed, cancelled and unresolved gateway states stay distinct and never become paid", () => {
  assert.equal(classifyMpgsOrder(capturedOrder({ status: "FAILED" }), { orderId: "EMV-order-1", amount: 25.5 }).state, "failed");
  assert.equal(classifyMpgsOrder(capturedOrder({ status: "CANCELLED" }), { orderId: "EMV-order-1", amount: 25.5 }).state, "cancelled");
  assert.equal(classifyMpgsOrder(capturedOrder({ status: "INITIATED", transaction: [] }), { orderId: "EMV-order-1", amount: 25.5 }).state, "pending");
  assert.equal(classifyMpgsOrder({ result: "UNKNOWN", id: "EMV-order-1", amount: 25.5, currency: "SAR", status: "CAPTURED" }, { orderId: "EMV-order-1", amount: 25.5 }).state, "unknown");
});

test("a second captured order is retained and visibly marked as a possible duplicate charge", () => {
  const first = { orderId: "EMV-first", state: "paid", duplicateCharge: false };
  const second = { orderId: "EMV-second", state: "pending", duplicateCharge: false };
  const application = { payment: { status: "paid", mpgsAttempts: [first, second] } };
  applyMpgsReconciliation(application, second, { state: "paid", gatewayStatus: "CAPTURED", transactionId: "TX-2" });
  assert.equal(second.state, "paid");
  assert.equal(second.duplicateCharge, true);
  assert.equal(application.payment.status, "paid");
});

test("Retrieve Order uses the official REST GET operation and never exposes gateway errors", async () => {
  let call;
  const response = await retrieveMpgsOrder({ orderId: "EMV-order-1", env, fetchImpl: async (url, options) => { call = { url, options }; return { ok: true, json: async () => capturedOrder() }; } });
  assert.equal(call.url, "https://test-gateway.example.test/api/rest/version/100/merchant/TEST123/order/EMV-order-1");
  assert.equal(call.options.method, "GET");
  assert.equal(response.id, "EMV-order-1");
  await assert.rejects(retrieveMpgsOrder({ orderId: "EMV-order-1", env, fetchImpl: async () => { throw new Error("hidden-password in provider error"); } }), (error) => error.message === "Could not verify the MPGS order.");
  await assert.rejects(retrieveMpgsOrder({ orderId: "EMV-order-1", env, fetchImpl: async () => ({ ok: false, status: 404 }) }), (error) => error.code === "MPGS_ORDER_NOT_FOUND");
});

import test from "node:test";
import assert from "node:assert/strict";
import { checkoutReturnStatus } from "../src/app/lib/paymentReturnStatus.js";

test("payment return status comes from the saved application payment state", () => {
  assert.equal(checkoutReturnStatus({ status: "paid", mpgsAttempts: [] }, "EMV-1"), "paid");
  assert.equal(checkoutReturnStatus({ status: "pending", mpgsAttempts: [{ orderId: "EMV-1", state: "failed" }] }, "EMV-1"), "failed");
  assert.equal(checkoutReturnStatus({ status: "pending", mpgsAttempts: [{ orderId: "EMV-1", state: "cancelled" }] }, "EMV-1"), "cancelled");
  assert.equal(checkoutReturnStatus({ status: "pending", mpgsAttempts: [{ orderId: "EMV-1", state: "unknown" }] }, "EMV-1"), "pending");
  assert.equal(checkoutReturnStatus({ status: "pending", mpgsAttempts: [{ orderId: "EMV-2", state: "failed" }] }, "EMV-1"), "pending");
});

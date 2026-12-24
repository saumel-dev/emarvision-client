import test from "node:test";
import assert from "node:assert/strict";
import { canTransitionPaymentStatus, getCustomerPaymentMethods, isPaymentRequired, PAYMENT_STATUSES } from "../src/app/lib/paymentState.js";

test("payment status transitions are centralized and include cancellation", () => {
  assert.deepEqual(PAYMENT_STATUSES, ["pending", "paid", "failed", "refunded", "rejected", "cancelled", "quote_requested"]);
  for (const next of ["paid", "failed", "rejected", "cancelled"]) assert.equal(canTransitionPaymentStatus("pending", next), true);
  assert.equal(canTransitionPaymentStatus("paid", "refunded"), true);
  assert.equal(canTransitionPaymentStatus("paid", "pending"), true);
  assert.equal(canTransitionPaymentStatus("paid", "cancelled"), false);
  assert.equal(canTransitionPaymentStatus("cancelled", "paid"), false);
  assert.equal(canTransitionPaymentStatus("refunded", "paid"), false);
  assert.equal(canTransitionPaymentStatus("quote_requested", "paid"), false);
  assert.equal(canTransitionPaymentStatus("unknown", "cancelled"), false);
  assert.equal(canTransitionPaymentStatus("pending", "pending"), true);
});

test("new customer payment options contain bank transfer only when enabled", () => {
  assert.deepEqual(getCustomerPaymentMethods({ enabled: true, methods: { onlineCard: true, bankTransfer: true, deferred: true } }), ["bankTransfer"]);
  assert.deepEqual(getCustomerPaymentMethods({ enabled: true, methods: { onlineCard: true, bankTransfer: false, deferred: true } }), []);
  assert.deepEqual(getCustomerPaymentMethods({ enabled: false, methods: { bankTransfer: true } }), []);
  assert.equal(isPaymentRequired({ deposit: 10, quoteRequested: false }), true);
  assert.equal(isPaymentRequired({ deposit: 0, quoteRequested: false }), false);
  assert.equal(isPaymentRequired({ deposit: 10, quoteRequested: true }), false);
});

export const PAYMENT_STATUSES = Object.freeze([
  "pending",
  "paid",
  "failed",
  "refunded",
  "rejected",
  "cancelled",
  "quote_requested",
]);

export const MANUAL_PAYMENT_STATUSES = Object.freeze(["paid", "rejected", "cancelled"]);

const PAYMENT_TRANSITIONS = Object.freeze({
  pending: Object.freeze(["paid", "failed", "rejected", "cancelled"]),
  paid: Object.freeze(["refunded"]),
  failed: Object.freeze([]),
  refunded: Object.freeze([]),
  rejected: Object.freeze([]),
  cancelled: Object.freeze([]),
  quote_requested: Object.freeze([]),
});

export function canTransitionPaymentStatus(currentStatus, nextStatus) {
  if (!PAYMENT_STATUSES.includes(currentStatus) || !PAYMENT_STATUSES.includes(nextStatus)) return false;
  return currentStatus === nextStatus || PAYMENT_TRANSITIONS[currentStatus].includes(nextStatus);
}

export function getCustomerPaymentMethods(paymentConfig) {
  if (!paymentConfig?.enabled) return [];
  return paymentConfig.methods?.bankTransfer ? ["bankTransfer"] : [];
}

export function isPaymentRequired(amount) {
  return !amount?.quoteRequested && Number(amount?.deposit || 0) > 0;
}

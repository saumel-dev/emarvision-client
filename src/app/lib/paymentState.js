export const PAYMENT_STATUSES = Object.freeze([
  "pending",
  "paid",
  "failed",
  "refunded",
  "rejected",
  "cancelled",
  "quote_requested",
]);

export const MANUAL_PAYMENT_STATUSES = Object.freeze(["pending", "paid", "rejected", "cancelled"]);

const PAYMENT_TRANSITIONS = Object.freeze({
  pending: Object.freeze(["paid", "failed", "rejected", "cancelled"]),
  paid: Object.freeze(["refunded", "pending"]),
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

export function getCustomerPaymentMethods(paymentConfig, env = process.env) {
  if (!paymentConfig?.enabled) return [];
  const methods = paymentConfig.methods?.bankTransfer ? ["bankTransfer"] : [];
  if (isMpgsCheckoutEnabled(env)) methods.push("onlineCard");
  return methods;
}

export function isMpgsCheckoutEnabled(env = process.env) {
  if (env.MPGS_ENVIRONMENT !== "test") return false;
  if (env.MPGS_CHECKOUT_ENABLED !== "true") return false;
  if (env.MPGS_API_VERSION !== "100" || !env.MPGS_MERCHANT_ID || !env.MPGS_API_PASSWORD || !env.MPGS_API_BASE_URL || !env.NEXT_PUBLIC_BASE_URL) return false;
  try {
    const baseUrl = new URL(env.MPGS_API_BASE_URL);
    const siteUrl = new URL(env.NEXT_PUBLIC_BASE_URL);
    const testGatewayHost = /(^|[.-])(test|sandbox|uat)([.-]|$)/i.test(baseUrl.hostname);
    return baseUrl.protocol === "https:" && baseUrl.pathname === "/" && testGatewayHost && siteUrl.protocol === "https:";
  } catch {
    return false;
  }
}

export function isPaymentRequired(amount) {
  return !amount?.quoteRequested && Number(amount?.deposit || 0) > 0;
}

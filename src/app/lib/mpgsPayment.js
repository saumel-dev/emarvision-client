import { getMpgsCheckoutConfig } from "@/app/lib/mpgsCheckout";

function sameAmount(left, right) {
  const a = Number(left);
  const b = Number(right);
  return Number.isFinite(a) && Number.isFinite(b) && Math.round(a * 100) === Math.round(b * 100);
}

export async function retrieveMpgsOrder({ orderId, env = process.env, fetchImpl = fetch }) {
  const config = getMpgsCheckoutConfig(env);
  if (!config || typeof orderId !== "string" || !orderId || orderId.length > 40) throw new Error("MPGS order lookup is unavailable.");
  const endpoint = `${config.apiBaseUrl}/api/rest/version/${config.apiVersion}/merchant/${encodeURIComponent(config.merchantId)}/order/${encodeURIComponent(orderId)}`;
  const credentials = Buffer.from(`merchant.${config.merchantId}:${config.apiPassword}`).toString("base64");
  try {
    const response = await fetchImpl(endpoint, { method: "GET", headers: { Authorization: `Basic ${credentials}`, Accept: "application/json" }, signal: AbortSignal.timeout(10000) });
    if (response.status === 404) {
      const error = new Error("MPGS order was not found.");
      error.code = "MPGS_ORDER_NOT_FOUND";
      throw error;
    }
    if (!response.ok) throw new Error("Lookup failed.");
    return await response.json();
  } catch (error) {
    if (error?.code === "MPGS_ORDER_NOT_FOUND") throw error;
    throw new Error("Could not verify the MPGS order.");
  }
}

export function classifyMpgsOrder(order, { orderId, amount, currency = "SAR" }) {
  if (!order || order.result !== "SUCCESS" || order.id !== orderId || order.currency !== currency || currency !== "SAR" || !sameAmount(order.amount, amount)) {
    return { state: "unknown", gatewayStatus: typeof order?.status === "string" ? order.status : "", transactionId: "" };
  }
  const transactions = Array.isArray(order.transaction) ? order.transaction : [];
  const paymentTransactions = transactions.filter((entry) => entry?.transaction?.type === "PAYMENT");
  const paidTransaction = paymentTransactions.find((entry) => entry.result === "SUCCESS" && sameAmount(entry.transaction?.amount ?? entry.amount, amount) && (entry.transaction?.currency ?? entry.currency) === "SAR");
  if (order.status === "CAPTURED" && paidTransaction) return { state: "paid", gatewayStatus: order.status, transactionId: String(paidTransaction.id || paidTransaction.transaction?.id || "").slice(0, 80) };
  if (order.status === "FAILED") return { state: "failed", gatewayStatus: order.status, transactionId: "" };
  if (order.status === "CANCELLED") return { state: "cancelled", gatewayStatus: order.status, transactionId: "" };
  return { state: "pending", gatewayStatus: typeof order.status === "string" ? order.status : "", transactionId: "" };
}

export function legacyMpgsAttempt(payment) {
  if (!payment?.mpgsOrderId) return null;
  return {
    orderId: payment.mpgsOrderId,
    sessionId: payment.mpgsSessionId || "",
    successIndicator: payment.mpgsSuccessIndicator || "",
    amount: Number(payment.amount || 0),
    currency: "SAR",
    state: payment.status === "paid" ? "paid" : "unknown",
    gatewayStatus: "",
    transactionId: "",
    createdAt: new Date(0),
    checkedAt: null,
  };
}

export function applyMpgsReconciliation(application, attempt, result, checkedAt = new Date()) {
  attempt.state = result.state;
  attempt.gatewayStatus = result.gatewayStatus;
  attempt.transactionId = result.transactionId;
  attempt.checkedAt = checkedAt;
  if (result.state === "paid") {
    attempt.duplicateCharge = (application.payment.mpgsAttempts || []).some((other) => other !== attempt && other.state === "paid");
    if (application.payment.status !== "paid") {
      application.payment.status = "paid";
      application.payment.verifiedBy = "mpgs";
      application.payment.verifiedAt = checkedAt;
    }
  }
}

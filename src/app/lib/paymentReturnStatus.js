export function checkoutReturnStatus(payment, orderId) {
  if (payment?.status === "paid") return "paid";
  const attempt = Array.isArray(payment?.mpgsAttempts) ? payment.mpgsAttempts.find((entry) => entry.orderId === orderId) : null;
  return attempt?.state === "failed" || attempt?.state === "cancelled" ? attempt.state : "pending";
}

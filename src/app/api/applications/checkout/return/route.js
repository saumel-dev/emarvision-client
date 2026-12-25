import { timingSafeEqual } from "node:crypto";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import { getMpgsCheckoutConfig } from "@/app/lib/mpgsCheckout";
import { applyMpgsReconciliation, classifyMpgsOrder, legacyMpgsAttempt, retrieveMpgsOrder } from "@/app/lib/mpgsPayment";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

function indicatorsMatch(received, expected) {
  if (typeof received !== "string" || typeof expected !== "string" || !received || !expected) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function redirectToResult(request, locale, trackingCode = "", orderId = "") {
  const site = getMpgsCheckoutConfig()?.siteUrl || new URL(request.url).origin;
  const target = new URL(`/${locale}/track`, site);
  target.searchParams.set("checkout", "return");
  if (/^EMV-\d{4}-[A-F0-9]{12}$/.test(trackingCode)) target.searchParams.set("trackingCode", trackingCode);
  if (/^[A-Za-z0-9_-]{1,40}$/.test(orderId)) target.searchParams.set("mpgsOrderId", orderId);
  return new Response(null, { status: 303, headers: { Location: target.toString(), "Cache-Control": "no-store, max-age=0" } });
}

export async function GET(request) {
  const url = new URL(request.url);
  const orderId = url.searchParams.get("mpgsOrderId") || "";
  const resultIndicator = url.searchParams.get("resultIndicator") || "";
  if (!orderId || orderId.length > 40 || !getMpgsCheckoutConfig()) return redirectToResult(request, "en");
  let trackingCode = "";
  try {
    if (!(await rateLimit(`mpgs-return:${requestAddress(request)}`, 10, 60_000))) return redirectToResult(request, "en");
    await connectDB();
    const application = await Application.findOne({ $or: [{ "payment.mpgsAttempts.orderId": orderId }, { "payment.mpgsOrderId": orderId }] });
    if (!application || application.payment?.method !== "onlineCard") return redirectToResult(request, "en");
    trackingCode = application.trackingCode || "";
    if (!Array.isArray(application.payment.mpgsAttempts)) application.payment.mpgsAttempts = [];
    let attempt = application.payment.mpgsAttempts.find((entry) => entry.orderId === orderId);
    if (!attempt && application.payment.mpgsOrderId === orderId) {
      attempt = legacyMpgsAttempt(application.payment);
      application.payment.mpgsAttempts.push(attempt);
    }
    const locale = ["en", "ar", "bn", "hi", "id"].includes(application.applicant?.locale) ? application.applicant.locale : "en";
    if (!attempt || !indicatorsMatch(resultIndicator, attempt.successIndicator)) return redirectToResult(request, locale, trackingCode, orderId);
    let result;
    try {
      const order = await retrieveMpgsOrder({ orderId });
      result = classifyMpgsOrder(order, { orderId, amount: attempt.amount, currency: attempt.currency || "SAR" });
    } catch (error) {
      if (error?.code !== "MPGS_ORDER_NOT_FOUND") throw error;
      result = { state: "failed", gatewayStatus: "NOT_FOUND", transactionId: "" };
    }
    applyMpgsReconciliation(application, attempt, result);
    await application.save();
    return redirectToResult(request, locale, trackingCode, orderId);
  } catch {
    return redirectToResult(request, "en", trackingCode, orderId);
  }
}

import { NextResponse as FrameworkResponse } from "next/server";
import { noStoreJson } from "@/app/lib/httpCache";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import { initiateMpgsCheckout, getMpgsCheckoutConfig, makeMpgsOrderId } from "@/app/lib/mpgsCheckout";
import { applyMpgsReconciliation, classifyMpgsOrder, legacyMpgsAttempt, retrieveMpgsOrder } from "@/app/lib/mpgsPayment";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

const NextResponse = { json: (body, init) => noStoreJson(FrameworkResponse, body, init) };

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const trackingCode = typeof body?.trackingCode === "string" ? body.trackingCode.trim().slice(0, 40) : "";
  const contact = typeof body?.contact === "string" ? body.contact.trim().slice(0, 200).toLowerCase() : "";
  const locale = ["en", "ar", "bn", "hi", "id"].includes(body?.locale) ? body.locale : "en";
  if (!trackingCode || !contact || !getMpgsCheckoutConfig()) return NextResponse.json({ error: "Card checkout is unavailable." }, { status: 503 });
  try {
    if (!(await rateLimit(`mpgs-checkout:${requestAddress(request)}`, 5, 60_000))) return NextResponse.json({ error: "Please wait before starting another card checkout." }, { status: 429 });
    await connectDB();
    const application = await Application.findOne({ trackingCode, $or: [{ "applicant.email": contact }, { "applicant.phone": contact }] });
    if (!application || application.payment?.method !== "onlineCard" || application.payment?.status !== "pending" || application.payment?.amount <= 0 || application.service?.pricing?.currency !== "SAR") return NextResponse.json({ error: "Card checkout is unavailable for this application." }, { status: 404 });
    if (!Array.isArray(application.payment.mpgsAttempts)) application.payment.mpgsAttempts = [];
    if (!application.payment.mpgsAttempts.length) {
      const oldAttempt = legacyMpgsAttempt(application.payment);
      if (oldAttempt) application.payment.mpgsAttempts.push(oldAttempt);
    }
    for (const attempt of application.payment.mpgsAttempts) {
      if (["failed", "cancelled"].includes(attempt.state)) continue;
      try {
        const order = await retrieveMpgsOrder({ orderId: attempt.orderId });
        const reconciled = classifyMpgsOrder(order, { orderId: attempt.orderId, amount: attempt.amount, currency: attempt.currency || "SAR" });
        applyMpgsReconciliation(application, attempt, reconciled);
      } catch (error) {
        if (error?.code !== "MPGS_ORDER_NOT_FOUND") throw error;
        applyMpgsReconciliation(application, attempt, { state: "failed", gatewayStatus: "NOT_FOUND", transactionId: "" });
      }
    }
    if (application.payment.status === "paid") {
      await application.save();
      return NextResponse.json({ error: "This application already has a verified card payment." }, { status: 409 });
    }
    const orderId = makeMpgsOrderId();
    const attempt = { orderId, sessionId: "", successIndicator: "", amount: application.payment.amount, currency: "SAR", state: "initiating", gatewayStatus: "", transactionId: "", createdAt: new Date(), checkedAt: null };
    application.payment.mpgsAttempts.push(attempt);
    application.payment.mpgsOrderId = orderId;
    await application.save();
    try {
      const checkout = await initiateMpgsCheckout({ amount: attempt.amount, locale, orderId });
      attempt.sessionId = checkout.sessionId;
      attempt.successIndicator = checkout.successIndicator;
      attempt.state = "initiated";
      application.payment.mpgsSessionId = checkout.sessionId;
      application.payment.mpgsSuccessIndicator = checkout.successIndicator;
      await application.save();
      return NextResponse.json({ sessionId: checkout.sessionId, scriptUrl: checkout.scriptUrl });
    } catch {
      attempt.state = "failed";
      attempt.checkedAt = new Date();
      await application.save().catch(() => {});
      return NextResponse.json({ error: "Could not start card checkout. Please try again." }, { status: 502 });
    }
  } catch {
    return NextResponse.json({ error: "Could not start card checkout. Please try again." }, { status: 503 });
  }
}

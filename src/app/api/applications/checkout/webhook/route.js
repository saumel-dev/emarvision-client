import { timingSafeEqual } from "node:crypto";
import { NextResponse as FrameworkResponse } from "next/server";
import { noStoreJson } from "@/app/lib/httpCache";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import MpgsWebhookReceipt from "@/app/lib/models/MpgsWebhookReceipt";
import { getMpgsCheckoutConfig } from "@/app/lib/mpgsCheckout";
import { applyMpgsReconciliation, classifyMpgsOrder, retrieveMpgsOrder } from "@/app/lib/mpgsPayment";

const NextResponse = { json: (body, init) => noStoreJson(FrameworkResponse, body, init) };
const MAX_BODY_BYTES = 64 * 1024;
const PROCESSING_LEASE_MS = 30_000;

function matchesSecret(received, expected) {
  if (typeof received !== "string" || typeof expected !== "string" || !received || !expected) return false;
  const left = Buffer.from(received);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

function noOp() {
  return NextResponse.json({ received: true });
}

async function claimReceipt(notificationId, orderId, applicationId) {
  const existing = await MpgsWebhookReceipt.findOne({ notificationId });
  if (existing?.state === "processed" || (existing && existing.orderId !== orderId)) return { done: true };
  const now = new Date();
  const staleAt = new Date(now.getTime() - PROCESSING_LEASE_MS);
  if (existing) {
    if (existing.state === "processing" && existing.processingAt > staleAt) return { busy: true };
    const claimed = await MpgsWebhookReceipt.findOneAndUpdate(
      { _id: existing._id, orderId, $or: [{ state: "retry" }, { state: "processing", processingAt: { $lte: staleAt } }] },
      { $set: { state: "processing", processingAt: now, applicationId } },
      { new: true },
    );
    return claimed ? { receipt: claimed } : { busy: true };
  }
  try {
    const receipt = await MpgsWebhookReceipt.create({ notificationId, orderId, applicationId, state: "processing", processingAt: now });
    return { receipt };
  } catch (error) {
    if (error?.code !== 11000) throw error;
    const raced = await MpgsWebhookReceipt.findOne({ notificationId });
    return raced?.state === "processed" ? { done: true } : { busy: true };
  }
}

export async function POST(request) {
  const config = getMpgsCheckoutConfig();
  const secret = process.env.MPGS_WEBHOOK_SECRET;
  if (!config || !secret) return NextResponse.json({ error: "Webhook is unavailable." }, { status: 503 });
  if (!matchesSecret(request.headers.get("x-notification-secret"), secret)) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const notificationId = request.headers.get("x-notification-id") || "";
  if (!notificationId || notificationId.length > 200) return noOp();
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return noOp();
  let body;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) return noOp();
    body = JSON.parse(raw);
  } catch {
    return noOp();
  }
  const orderId = typeof body?.order?.id === "string" ? body.order.id : "";
  if (!/^[A-Za-z0-9_-]{1,40}$/.test(orderId)) return noOp();
  try {
    await connectDB();
    const application = await Application.findOne({ $or: [{ "payment.mpgsAttempts.orderId": orderId }, { "payment.mpgsOrderId": orderId }] });
    if (!application || application.payment?.method !== "onlineCard") return noOp();
    if (!Array.isArray(application.payment.mpgsAttempts)) application.payment.mpgsAttempts = [];
    let attempt = application.payment.mpgsAttempts.find((entry) => entry.orderId === orderId);
    if (!attempt && application.payment.mpgsOrderId === orderId) {
      attempt = { orderId, sessionId: application.payment.mpgsSessionId || "", successIndicator: application.payment.mpgsSuccessIndicator || "", amount: Number(application.payment.amount || 0), currency: "SAR", state: "unknown", gatewayStatus: "", transactionId: "", duplicateCharge: false, createdAt: new Date(0), checkedAt: null };
      application.payment.mpgsAttempts.push(attempt);
    }
    if (!attempt) return noOp();
    const claim = await claimReceipt(notificationId, orderId, String(application._id));
    if (claim.done) return noOp();
    if (claim.busy || !claim.receipt) return NextResponse.json({ error: "Notification is being processed." }, { status: 503 });
    try {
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
      claim.receipt.state = "processed";
      claim.receipt.processingAt = null;
      await claim.receipt.save();
      return noOp();
    } catch {
      claim.receipt.state = "retry";
      claim.receipt.processingAt = null;
      await claim.receipt.save().catch(() => {});
      return NextResponse.json({ error: "Could not verify the notification." }, { status: 503 });
    }
  } catch {
    return NextResponse.json({ error: "Could not process the notification." }, { status: 503 });
  }
}

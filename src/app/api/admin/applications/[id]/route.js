import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { after } from "next/server";
import { sendStageEmail } from "@/app/lib/applicationEmail";
import { scheduleAuditLog } from "@/app/lib/auditLog";
import { canTransitionPaymentStatus, MANUAL_PAYMENT_STATUSES } from "@/app/lib/paymentState";

export async function GET(_request, { params }) {
  const { error } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid application ID." }, { status: 400 });
  try {
  await connectDB();
  const application = await Application.findById(id).lean();
  if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  if (application.payment) {
    delete application.payment.mpgsSuccessIndicator;
    for (const attempt of application.payment.mpgsAttempts || []) delete attempt.successIndicator;
  }
  const config = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.stages payment.bankDetails").lean();
  return NextResponse.json({ application, stages: (config?.tracking?.stages || []).map(({ key, name }) => ({ key, name: name?.en || key })) });
  } catch {
    return NextResponse.json({ error: "Could not load application." }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { error, session } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid application ID." }, { status: 400 });
  let body; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const allowed = {};
  for (const field of ["stage", "customerNote", "internalNote", "paymentStatus"]) if (Object.hasOwn(body, field)) allowed[field] = body[field];
  if (allowed.stage !== undefined && (typeof allowed.stage !== "string" || allowed.stage.length > 80)) return NextResponse.json({ error: "Choose a valid service stage." }, { status: 400 });
  for (const [field, max] of [["customerNote", 1000], ["internalNote", 3000]]) {
    if (allowed[field] !== undefined && (typeof allowed[field] !== "string" || allowed[field].length > max)) return NextResponse.json({ error: "Application notes are invalid." }, { status: 400 });
  }
  if (allowed.paymentStatus !== undefined && (typeof allowed.paymentStatus !== "string" || !MANUAL_PAYMENT_STATUSES.includes(allowed.paymentStatus))) return NextResponse.json({ error: "Choose a valid payment status." }, { status: 400 });
  try {
  await connectDB();
  const application = await Application.findById(id);
  if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const config = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.stages").lean();
  const stageKeys = new Set((config?.tracking?.stages || []).map((item) => item.key));
  const actor = String(session.user.email || session.user.id || "admin").slice(0, 200);
  const stage = allowed.stage === undefined ? application.stage : allowed.stage;
  if (!stageKeys.has(stage)) return NextResponse.json({ error: "Choose a valid service stage." }, { status: 400 });
  const customerNote = allowed.customerNote === undefined ? "" : allowed.customerNote.trim();
  const internalNote = allowed.internalNote === undefined ? "" : allowed.internalNote.trim();
  const previousStage = application.stage;
  const previousPaymentStatus = application.payment.status;
  let customerNoteHistoryId = null;
  if (allowed.stage !== undefined || allowed.customerNote !== undefined || allowed.internalNote !== undefined) {
    application.stage = stage;
    application.history.push({ stage, changedBy: actor, customerNote, internalNote, changedAt: new Date() });
    customerNoteHistoryId = application.history.at(-1)._id;
  }
  if (allowed.paymentStatus !== undefined) {
    const status = allowed.paymentStatus;
    if (application.payment.method === "none" || application.payment.status === "quote_requested") return NextResponse.json({ error: "This application has no payment to verify." }, { status: 409 });
    if (application.payment.method !== "bankTransfer") return NextResponse.json({ error: "Only bank-transfer payments can be changed manually." }, { status: 409 });
    if (application.payment.status === "paid" && status === "pending" && body.confirmPaymentReset !== true) return NextResponse.json({ error: "Confirm resetting this bank-transfer payment to pending." }, { status: 409 });
    if (!canTransitionPaymentStatus(application.payment.status, status)) return NextResponse.json({ error: "This payment status transition is not allowed." }, { status: 409 });
    if (application.payment.status === status) return NextResponse.json({ success: true, application });
    application.payment.status = status;
    if (status === "pending") {
      application.payment.verifiedBy = "";
      application.payment.verifiedAt = null;
    }
    if (status === "paid" || status === "rejected") {
      application.payment.verifiedBy = actor;
      application.payment.verifiedAt = new Date();
    }
  }
  await application.save();
  if (previousStage !== application.stage) scheduleAuditLog({ actorId: String(session.user.id), action: "application_stage_changed", resourceType: "application", recordId: String(application._id), before: previousStage, after: application.stage });
  if (previousPaymentStatus !== application.payment.status) scheduleAuditLog({ actorId: String(session.user.id), action: "application_payment_status_changed", resourceType: "application", recordId: String(application._id), before: previousPaymentStatus, after: application.payment.status });
  if (customerNoteHistoryId && customerNote && process.env.EMAIL_NOTIFY_CUSTOMER_STAGE === "true") after(() => sendStageEmail(application._id.toString(), customerNoteHistoryId.toString()));
  return NextResponse.json({ success: true, application });
  } catch {
    return NextResponse.json({ error: "Could not update application." }, { status: 500 });
  }
}

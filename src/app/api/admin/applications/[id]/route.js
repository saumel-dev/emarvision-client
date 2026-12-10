import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { after } from "next/server";
import { sendStageEmail } from "@/app/lib/applicationEmail";

export async function GET(_request, { params }) {
  const { error } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  await connectDB();
  const application = await Application.findById(id).lean();
  if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const config = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.stages payment.bankDetails").lean();
  return NextResponse.json({ application, stages: (config?.tracking?.stages || []).map(({ key, name }) => ({ key, name: name?.en || key })) });
}

export async function PATCH(request, { params }) {
  const { error, session } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  let body; try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  await connectDB();
  const application = await Application.findById(id);
  if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  const config = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.stages").lean();
  const stageKeys = new Set((config?.tracking?.stages || []).map((item) => item.key));
  const actor = String(session.user.email || session.user.id || "admin").slice(0, 200);
  const stage = body.stage === undefined ? application.stage : String(body.stage).slice(0, 80);
  if (!stageKeys.has(stage)) return NextResponse.json({ error: "Choose a valid service stage." }, { status: 400 });
  const customerNote = typeof body.customerNote === "string" ? body.customerNote.trim().slice(0, 1000) : "";
  const internalNote = typeof body.internalNote === "string" ? body.internalNote.trim().slice(0, 3000) : "";
  let customerNoteHistoryId = null;
  if (body.stage !== undefined || body.customerNote !== undefined || body.internalNote !== undefined) {
    application.stage = stage;
    application.history.push({ stage, changedBy: actor, customerNote, internalNote, changedAt: new Date() });
    customerNoteHistoryId = application.history.at(-1)._id;
  }
  if (body.paymentStatus !== undefined) {
    const status = String(body.paymentStatus);
    if (!["paid", "rejected"].includes(status)) return NextResponse.json({ error: "Payment can only be marked paid or rejected here." }, { status: 400 });
    if (application.payment.method === "none" || application.payment.status === "quote_requested") return NextResponse.json({ error: "This application has no payment to verify." }, { status: 409 });
    if (application.payment.status === "paid" && status !== "paid") return NextResponse.json({ error: "A paid application cannot be marked again." }, { status: 409 });
    if (status === "paid" && application.payment.status === "paid") return NextResponse.json({ success: true, application });
    application.payment.status = status;
    application.payment.verifiedBy = actor;
    application.payment.verifiedAt = new Date();
  }
  await application.save();
  if (customerNoteHistoryId && customerNote && process.env.EMAIL_NOTIFY_CUSTOMER_STAGE === "true") after(() => sendStageEmail(application._id.toString(), customerNoteHistoryId.toString()));
  return NextResponse.json({ success: true, application });
}

import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import { sendApplicationEmails } from "@/app/lib/applicationEmail";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function POST(_request, { params }) {
  try {
  const { error } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Application not found." }, { status: 404 });
  await connectDB();
  const application = await Application.findOneAndUpdate({ _id: id, emailStatus: { $in: ["failed", "skipped"] } }, { $set: { emailStatus: "pending", emailStatusReason: "" } }, { new: true }).select("_id").lean();
  if (!application) return NextResponse.json({ error: "This email is already sent or currently being processed." }, { status: 409 });
  const result = await sendApplicationEmails(id);
  return NextResponse.json({ success: result.status === "sent", status: result.status, reason: result.reason || "" }, { status: result.status === "sent" ? 200 : 502 });
  } catch {
    return NextResponse.json({ success: false, status: "failed", reason: "Application email failed." }, { status: 502 });
  }
}

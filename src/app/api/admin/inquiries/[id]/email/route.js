import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { requestAddress } from "@/app/lib/rateLimit";
import { sendInquiryAutoReply } from "@/app/lib/applicationEmail";
import Inquiry from "@/app/lib/models/Inquiry";

export const runtime = "nodejs";
export const maxDuration = 20;

export async function POST(request, { params }) {
  try {
    const { error } = await requireAdmin(); if (error) return error;
    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Inquiry not found." }, { status: 404 });
    await connectDB();
    const inquiry = await Inquiry.findOneAndUpdate({ _id: id, autoReplyStatus: { $in: ["failed", "skipped"] } }, { $set: { autoReplyStatus: "pending", autoReplyReason: "" } }, { new: true }).select("_id").lean();
    if (!inquiry) return NextResponse.json({ error: "This auto-reply is already sent or currently being processed." }, { status: 409 });
    const result = await sendInquiryAutoReply(id, requestAddress(request));
    return NextResponse.json({ success: result.status === "sent", status: result.status, reason: result.reason || "" }, { status: result.status === "sent" ? 200 : 502 });
  } catch {
    return NextResponse.json({ success: false, status: "failed", reason: "Inquiry auto-reply failed." }, { status: 502 });
  }
}

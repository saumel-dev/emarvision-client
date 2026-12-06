import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const inquiry = await Inquiry.findById(id).lean();
  if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(inquiry);
}

export async function PATCH(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const { status } = await request.json();

  const allowed = ["new", "in_progress", "closed"];
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  await connectDB();
  const inquiry = await Inquiry.findByIdAndUpdate(
    id,
    { status },
    { returnDocument: "after" },
  ).lean();
  if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(inquiry);
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const inquiry = await Inquiry.findByIdAndDelete(id);
  if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

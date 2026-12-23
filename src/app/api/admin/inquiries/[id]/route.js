import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { isValidAdminObjectId } from "@/app/lib/adminCrmValidation";
import { scheduleAuditLog } from "@/app/lib/auditLog";

export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid inquiry ID." }, { status: 400 });
  try {
  await connectDB();
  const inquiry = await Inquiry.findById(id).lean();
  if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(inquiry);
  } catch {
    return NextResponse.json({ error: "Could not load inquiry." }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid inquiry ID." }, { status: 400 });
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const status = body && typeof body === "object" && !Array.isArray(body) ? body.status : undefined;

  const allowed = ["new", "in_progress", "closed"];
  if (!allowed.includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  try {
    await connectDB();
    const inquiry = await Inquiry.findByIdAndUpdate(
      id,
      { status },
      { returnDocument: "after", runValidators: true },
    ).lean();
    if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(inquiry);
  } catch {
    return NextResponse.json({ error: "Could not update inquiry." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid inquiry ID." }, { status: 400 });
  try {
    await connectDB();
    const inquiry = await Inquiry.findByIdAndDelete(id);
    if (!inquiry) return NextResponse.json({ error: "Not found" }, { status: 404 });
    scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "record_deleted", resourceType: "inquiry", recordId: String(inquiry._id) });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete inquiry." }, { status: 500 });
  }
}

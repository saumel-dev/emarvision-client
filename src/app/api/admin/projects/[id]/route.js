import { connectDB } from "@/app/lib/db";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { isValidAdminObjectId, validateProjectInput } from "@/app/lib/adminCrmValidation";
import { scheduleAuditLog } from "@/app/lib/auditLog";

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const validation = validateProjectInput(body);
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const project = await Project.findByIdAndUpdate(id, validation.value, {
      returnDocument: "after", runValidators: true,
    }).lean();
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(project);
  } catch {
    return NextResponse.json({ error: "Could not save project." }, { status: 500 });
  }
}

export async function DELETE(_, { params }) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid project ID." }, { status: 400 });
  try {
    await connectDB();
    const project = await Project.findByIdAndDelete(id);
    if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
    scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "record_deleted", resourceType: "project", recordId: String(project._id) });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete project." }, { status: 500 });
  }
}

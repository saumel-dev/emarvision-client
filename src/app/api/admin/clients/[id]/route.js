import { connectDB } from "@/app/lib/db";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { isValidAdminObjectId, validateClientInput } from "@/app/lib/adminCrmValidation";
import { scheduleAuditLog } from "@/app/lib/auditLog";

export async function GET(_, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid client ID." }, { status: 400 });
  try {
  await connectDB();
  const [client, projects] = await Promise.all([
    Client.findById(id).lean(),
    Project.find({ clientId: id }).sort({ createdAt: -1 }).lean(),
  ]);
  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...client, projects });
  } catch {
    return NextResponse.json({ error: "Could not load client." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid client ID." }, { status: 400 });
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const validation = validateClientInput(body);
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const client = await Client.findByIdAndUpdate(id, validation.value, {
      returnDocument: "after", runValidators: true,
    }).lean();
    if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(client);
  } catch {
    return NextResponse.json({ error: "Could not save client." }, { status: 500 });
  }
}

export async function DELETE(_, { params }) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid client ID." }, { status: 400 });
  try {
    await connectDB();
    await Project.deleteMany({ clientId: id });
    const client = await Client.findByIdAndDelete(id);
    if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
    scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "record_deleted", resourceType: "client", recordId: String(client._id) });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete client." }, { status: 500 });
  }
}

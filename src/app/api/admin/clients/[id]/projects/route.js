import { connectDB } from "@/app/lib/db";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { isValidAdminObjectId, validateProjectInput } from "@/app/lib/adminCrmValidation";

export async function POST(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidAdminObjectId(id)) return NextResponse.json({ error: "Invalid client ID." }, { status: 400 });
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const validation = validateProjectInput(body, { create: true });
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const project = await Project.create({ clientId: id, ...validation.value });
    return NextResponse.json(project, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save project." }, { status: 500 });
  }
}

import { connectDB } from "@/app/lib/db";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const body = await request.json();

  const update = {};
  const fields = ["title", "serviceType", "status", "startDate", "dueDate", "value", "description"];
  for (const f of fields) {
    if (body[f] !== undefined) update[f] = body[f];
  }
  if (update.value) update.value = Number(update.value);
  if (update.startDate) update.startDate = new Date(update.startDate);
  if (update.dueDate) update.dueDate = new Date(update.dueDate);

  await connectDB();
  const project = await Project.findByIdAndUpdate(id, update, {
    returnDocument: "after",
  }).lean();
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(project);
}

export async function DELETE(_, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const project = await Project.findByIdAndDelete(id);
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

import { connectDB } from "@/app/lib/db";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function POST(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const body = await request.json();

  if (!body.title?.trim()) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 });
  }

  await connectDB();
  const project = await Project.create({
    clientId: id,
    title: body.title.trim(),
    serviceType: body.serviceType?.trim() ?? "",
    status: body.status ?? "pending",
    startDate: body.startDate ? new Date(body.startDate) : null,
    dueDate: body.dueDate ? new Date(body.dueDate) : null,
    value: body.value ? Number(body.value) : 0,
    description: body.description?.trim() ?? "",
  });

  return NextResponse.json(project, { status: 201 });
}

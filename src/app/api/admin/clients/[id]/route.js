import { connectDB } from "@/app/lib/db";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET(_, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const [client, projects] = await Promise.all([
    Client.findById(id).lean(),
    Project.find({ clientId: id }).sort({ createdAt: -1 }).lean(),
  ]);
  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ ...client, projects });
}

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const body = await request.json();

  const update = {};
  const fields = ["name", "company", "email", "phone", "region", "status", "notes"];
  for (const f of fields) {
    if (body[f] !== undefined) update[f] = body[f];
  }

  await connectDB();
  const client = await Client.findByIdAndUpdate(id, update, {
    returnDocument: "after",
  }).lean();
  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(client);
}

export async function DELETE(_, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  await Project.deleteMany({ clientId: id });
  const client = await Client.findByIdAndDelete(id);
  if (!client) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

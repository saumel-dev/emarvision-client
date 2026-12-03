import { connectDB } from "@/app/lib/db";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  await connectDB();
  const clients = await Client.find({}).sort({ createdAt: -1 }).lean();

  // attach project counts
  const ids = clients.map((c) => c._id);
  const counts = await Project.aggregate([
    { $match: { clientId: { $in: ids } } },
    { $group: { _id: "$clientId", total: { $sum: 1 }, ongoing: { $sum: { $cond: [{ $eq: ["$status", "ongoing"] }, 1, 0] } } } },
  ]);
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c]));

  const result = clients.map((c) => ({
    ...c,
    _id: String(c._id),
    projectCount: countMap[String(c._id)]?.total ?? 0,
    ongoingCount: countMap[String(c._id)]?.ongoing ?? 0,
  }));

  return NextResponse.json(result);
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await request.json();
  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  await connectDB();
  const client = await Client.create({
    name: body.name.trim(),
    company: body.company?.trim() ?? "",
    email: body.email?.trim() ?? "",
    phone: body.phone?.trim() ?? "",
    region: body.region?.trim() ?? "",
    status: body.status ?? "active",
    notes: body.notes?.trim() ?? "",
  });

  return NextResponse.json(client, { status: 201 });
}

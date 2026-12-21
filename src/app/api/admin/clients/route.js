import { connectDB } from "@/app/lib/db";
import Client from "@/app/lib/models/Client";
import Project from "@/app/lib/models/Project";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { validateClientInput } from "@/app/lib/adminCrmValidation";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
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
  } catch {
    return NextResponse.json({ error: "Could not load clients." }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const validation = validateClientInput(body, { create: true });
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const client = await Client.create(validation.value);
    return NextResponse.json(client, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save client." }, { status: 500 });
  }
}

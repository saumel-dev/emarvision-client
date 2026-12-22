import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const requestedStatus = searchParams.get("status");
  if (requestedStatus && !["new", "in_progress", "closed"].includes(requestedStatus)) {
    return NextResponse.json({ error: "Invalid inquiry status." }, { status: 400 });
  }
  const requestedPage = Number(searchParams.get("page") ?? 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const status = requestedStatus;
  const limit = 20;

  try {
  await connectDB();
  const filter = status ? { status } : {};
  const [inquiries, total] = await Promise.all([
    Inquiry.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    Inquiry.countDocuments(filter),
  ]);

  return NextResponse.json({ inquiries, total, page, pages: Math.ceil(total / limit) });
  } catch {
    return NextResponse.json({ error: "Could not load inquiries." }, { status: 500 });
  }
}

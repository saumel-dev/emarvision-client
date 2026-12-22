import { connectDB } from "@/app/lib/db";
import { ensurePolicies, serializePolicy } from "@/app/lib/policies";
import Policy from "@/app/lib/models/Policy";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    const policies = await ensurePolicies();
    const uniquePolicies = [...new Map(policies.map((policy) => [policy.slug, policy])).values()];
    return NextResponse.json(uniquePolicies.map(serializePolicy), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load policies." }, { status: 500 });
  }
}

export async function PUT(request) {
  const { error } = await requireAdmin();
  if (error) return error;
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !["terms", "refund", "rights", "privacy"].includes(body.slug) || typeof body.title !== "string" || !body.title.trim() || body.title.length > 2000 || !Array.isArray(body.sections) || body.sections.length > 100) {
    return NextResponse.json({ error: "Invalid policy data." }, { status: 400 });
  }
  const sections = [];
  for (const section of body.sections) {
    if (!section || typeof section !== "object" || Array.isArray(section) || typeof section.title !== "string" || !section.title.trim() || section.title.length > 1000 || !Array.isArray(section.clauses) || section.clauses.some((clause) => typeof clause !== "string" || clause.length > 12000)) {
      return NextResponse.json({ error: "Each policy section needs a title and valid clauses." }, { status: 400 });
    }
    sections.push({ title: section.title.trim(), clauses: [...section.clauses] });
  }
  try {
    await connectDB();
    const policy = await Policy.findOneAndUpdate({ slug: body.slug }, { $set: { title: body.title.trim(), sections, lastUpdated: new Date() }, $inc: { version: 1 } }, { new: true, runValidators: true });
    if (!policy) return NextResponse.json({ error: "Policy not found" }, { status: 404 });
    return NextResponse.json(serializePolicy(policy.toObject()));
  } catch {
    return NextResponse.json({ error: "Could not save policy." }, { status: 500 });
  }
}

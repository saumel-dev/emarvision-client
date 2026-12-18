import { connectDB } from "@/app/lib/db";
import { ensurePolicies, serializePolicy } from "@/app/lib/policies";
import Policy from "@/app/lib/models/Policy";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const policies = await ensurePolicies();
  const uniquePolicies = [...new Map(policies.map((policy) => [policy.slug, policy])).values()];
  return NextResponse.json(uniquePolicies.map(serializePolicy), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const body = await request.json();
  if (!['terms', 'refund', 'rights', 'privacy'].includes(body.slug) || !Array.isArray(body.sections)) return NextResponse.json({ error: "Invalid policy data" }, { status: 400 });
  const sections = body.sections.map((section) => ({ title: String(section.title ?? "").trim(), clauses: Array.isArray(section.clauses) ? section.clauses.map((clause) => String(clause)) : [] }));
  if (sections.some((section) => !section.title || section.clauses.some((clause) => clause.length > 12000))) return NextResponse.json({ error: "Each section needs a title; clauses must be under 12,000 characters." }, { status: 400 });
  await connectDB();
  const policy = await Policy.findOneAndUpdate({ slug: body.slug }, { $set: { title: String(body.title ?? "").trim(), sections, lastUpdated: new Date() }, $inc: { version: 1 } }, { new: true, runValidators: true });
  if (!policy) return NextResponse.json({ error: "Policy not found" }, { status: 404 });
  return NextResponse.json(serializePolicy(policy.toObject()));
}

import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { connectDB } from "@/app/lib/db";
import Company from "@/app/lib/models/Company";

const fields = ["legalName", "crNumber", "vatNumber", "nationalAddress", "supportEmail", "phone", "complaintsEmail", "privacyEmail", "whatsapp", "xUrl", "facebookUrl"];
const emails = ["supportEmail", "complaintsEmail", "privacyEmail"];
const urls = ["xUrl", "facebookUrl"];
const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const validPhone = /^[+\d()\s.-]{7,40}$/;

function validate(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return "Invalid company data.";
  for (const field of fields) {
    if (typeof body[field] !== "string" || body[field].length > (field === "nationalAddress" ? 500 : field.endsWith("Url") ? 500 : field.includes("Email") ? 254 : 200)) return `Invalid ${field}.`;
    const value = body[field].trim();
    if (emails.includes(field) && value && !validEmail.test(value)) return `Enter a valid ${field}.`;
    if (["phone", "whatsapp"].includes(field) && value && !validPhone.test(value)) return `Enter a valid ${field}.`;
    if (urls.includes(field) && value && (!/^https:\/\//i.test(value) || !/^https:\/\/(www\.)?(x\.com|twitter\.com|facebook\.com)\//i.test(value))) return `Enter a valid https ${field}.`;
  }
  return null;
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    await connectDB();
    const company = await Company.findOne({ key: "default" }).lean();
    return NextResponse.json(Object.fromEntries(fields.map((field) => [field, company?.[field] || ""])), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load company details." }, { status: 500 });
  }
}

export async function PUT(request) {
  const { error } = await requireAdmin();
  if (error) return error;
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const problem = validate(body);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  try {
    await connectDB();
    const update = Object.fromEntries(fields.map((field) => [field, body[field].trim()]));
    const company = await Company.findOneAndUpdate({ key: "default" }, { $set: update, $setOnInsert: { key: "default" } }, { upsert: true, new: true, runValidators: true }).lean();
    return NextResponse.json(Object.fromEntries(fields.map((field) => [field, company[field] || ""])));
  } catch {
    return NextResponse.json({ error: "Could not save company details." }, { status: 500 });
  }
}

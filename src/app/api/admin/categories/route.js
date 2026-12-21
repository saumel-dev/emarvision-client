import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Category from "@/app/lib/models/Category";

export async function GET(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const itemType = new URL(request.url).searchParams.get("type");
  if (!["product", "service"].includes(itemType)) {
    return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
  }

  try {
    await connectDB();
    const categories = await Category.find({ itemType }).sort({ name: 1 }).lean();
    return NextResponse.json(categories);
  } catch {
    return NextResponse.json({ error: "Could not load categories." }, { status: 500 });
  }
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const { name, itemType } = body && typeof body === "object" && !Array.isArray(body) ? body : {};
  const cleanName = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  if (!cleanName || cleanName.length > 60 || !["product", "service"].includes(itemType)) {
    return NextResponse.json({ error: "Enter a category name (up to 60 characters)." }, { status: 400 });
  }

  const slug = cleanName.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) return NextResponse.json({ error: "Category name must contain letters or numbers." }, { status: 400 });

  try {
    await connectDB();
    const existing = await Category.findOne({ itemType, slug }).lean();
    if (existing) return NextResponse.json({ error: "This category already exists." }, { status: 409 });
    const category = await Category.create({ name: cleanName, slug, itemType });
    return NextResponse.json(category, { status: 201 });
  } catch (error) {
    if (error?.code === 11000) return NextResponse.json({ error: "This category already exists." }, { status: 409 });
    return NextResponse.json({ error: "Could not save category." }, { status: 500 });
  }
}


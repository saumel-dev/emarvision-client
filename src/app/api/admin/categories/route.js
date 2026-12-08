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

  await connectDB();
  const categories = await Category.find({ itemType }).sort({ name: 1 }).lean();
  return NextResponse.json(categories);
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { name, itemType } = await request.json();
  const cleanName = typeof name === "string" ? name.trim().replace(/\s+/g, " ") : "";
  if (!cleanName || cleanName.length > 60 || !["product", "service"].includes(itemType)) {
    return NextResponse.json({ error: "Enter a category name (up to 60 characters)." }, { status: 400 });
  }

  const slug = cleanName.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!slug) return NextResponse.json({ error: "Category name must contain letters or numbers." }, { status: 400 });

  await connectDB();
  const existing = await Category.findOne({ itemType, slug }).lean();
  if (existing) return NextResponse.json({ error: "This category already exists." }, { status: 409 });
  const category = await Category.create({ name: cleanName, slug, itemType });
  return NextResponse.json(category, { status: 201 });
}


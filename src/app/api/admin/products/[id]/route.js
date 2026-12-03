import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const product = await Product.findById(id).lean();
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const body = await request.json();

  const update = {};
  if (body.category !== undefined) update.category = body.category;
  if (body.price !== undefined) update.price = Number(body.price);
  if (body.oldPrice !== undefined)
    update.oldPrice = body.oldPrice ? Number(body.oldPrice) : null;
  if (body.visible !== undefined) update.visible = Boolean(body.visible);
  if (body.titleEn !== undefined) update.titleEn = body.titleEn;
  if (body.descriptionEn !== undefined) update.descriptionEn = body.descriptionEn;

  await connectDB();
  const product = await Product.findByIdAndUpdate(id, update, { new: true }).lean();
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(product);
}

export async function DELETE(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const product = await Product.findByIdAndDelete(id);
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ success: true });
}

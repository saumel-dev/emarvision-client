import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { validateProductInput } from "@/app/lib/productInputValidation";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  try {
    await connectDB();
    const products = await Product.find({}).sort({ productId: 1 }).lean();
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "Could not load products." }, { status: 500 });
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
  const validation = validateProductInput(body, { create: true });
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const product = await Product.create(validation.value);
    return NextResponse.json(product, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not save product." }, { status: 500 });
  }
}

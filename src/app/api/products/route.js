import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export async function GET() {
  await connectDB();
  const products = await Product.find({ visible: true })
    .sort({ productId: 1 })
    .lean();
  return NextResponse.json(products);
}

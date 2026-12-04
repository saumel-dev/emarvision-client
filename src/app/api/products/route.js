import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  await connectDB();
  const products = await Product.find({ visible: true })
    .sort({ productId: 1 })
    .lean();
  return NextResponse.json(products);
}

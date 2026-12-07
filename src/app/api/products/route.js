import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const itemType = searchParams.get("itemType");
  if (itemType && !["product", "service"].includes(itemType)) {
    return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
  }
  const filter = { visible: true };
  if (itemType) filter.itemType = itemType;
  const category = searchParams.get("category");
  if (category) filter.category = category;
  const query = searchParams.get("q")?.trim();
  if (query) {
    const safeQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      "productId",
      "category",
      ...["En", "Ar", "Bn", "Hi", "Id"].flatMap((language) => [
        `title${language}`,
        `description${language}`,
      ]),
    ].map((field) => ({ [field]: { $regex: safeQuery, $options: "i" } }));
  }
  await connectDB();
  const products = await Product.find(filter)
    .sort({ productId: 1 })
    .lean();
  return NextResponse.json(products);
}

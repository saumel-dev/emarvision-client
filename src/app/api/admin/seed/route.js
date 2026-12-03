import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { products } from "@/data/products";
import enMessages from "../../../../../messages/en.json";
import { NextResponse } from "next/server";

export async function POST() {
  const { error } = await requireAdmin();
  if (error) return error;

  await connectDB();

  const existing = await Product.countDocuments();
  if (existing > 0) {
    return NextResponse.json(
      { error: "Products already seeded. Delete all products first to re-seed." },
      { status: 409 }
    );
  }

  const docs = products.map((p) => ({
    productId: p.id,
    category: p.category,
    price: p.price,
    oldPrice: p.oldPrice ?? null,
    visible: true,
    titleEn: enMessages.Products.items[p.id]?.title ?? `Product ${p.id}`,
    descriptionEn: enMessages.Products.items[p.id]?.description ?? "",
  }));

  await Product.insertMany(docs);
  return NextResponse.json({ success: true, seeded: docs.length });
}

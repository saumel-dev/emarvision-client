import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { products } from "@/data/products";
import enMessages from "../../../../../messages/en.json";
import arMessages from "../../../../../messages/ar.json";
import bnMessages from "../../../../../messages/bn.json";
import hiMessages from "../../../../../messages/hi.json";
import idMessages from "../../../../../messages/id.json";
import { getItemType } from "@/data/productTypes";
import { NextResponse } from "next/server";

export async function POST() {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Not found" }, { status: 404 });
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
    itemType: getItemType(p.id),
    category: p.category,
    price: p.price,
    oldPrice: p.oldPrice ?? null,
    visible: true,
    coverImage: "",
    titleEn: enMessages.Products.items[p.id]?.title ?? `Product ${p.id}`,
    titleAr: arMessages.Products.items[p.id]?.title ?? "",
    titleBn: bnMessages.Products.items[p.id]?.title ?? "",
    titleHi: hiMessages.Products.items[p.id]?.title ?? "",
    titleId: idMessages.Products.items[p.id]?.title ?? "",
    descriptionEn: enMessages.Products.items[p.id]?.description ?? "",
    descriptionAr: arMessages.Products.items[p.id]?.description ?? "",
    descriptionBn: bnMessages.Products.items[p.id]?.description ?? "",
    descriptionHi: hiMessages.Products.items[p.id]?.description ?? "",
    descriptionId: idMessages.Products.items[p.id]?.description ?? "",
  }));

  await Product.insertMany(docs);
  return NextResponse.json({ success: true, seeded: docs.length });
}

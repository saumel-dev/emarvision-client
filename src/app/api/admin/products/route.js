import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;

  await connectDB();
  const products = await Product.find({}).sort({ productId: 1 }).lean();
  return NextResponse.json(products);
}

export async function POST(request) {
  const { error } = await requireAdmin();
  if (error) return error;

  const body = await request.json();
  const { productId, category, price, titleEn } = body;
  const itemType = body.itemType;
  if (!["product", "service"].includes(itemType)) return NextResponse.json({ error: "Invalid item type" }, { status: 400 });

  if (!productId || !category || price == null || !titleEn) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  await connectDB();
  const product = await Product.create({
    productId,
    itemType,
    category,
    price: Number(price),
    oldPrice: body.oldPrice ? Number(body.oldPrice) : null,
    visible: body.visible !== false,
    coverImage: body.coverImage ?? "",
    discountType: body.discountType ?? "none",
    discountValue: body.discountValue ? Number(body.discountValue) : 0,
    titleEn,
    titleAr: body.titleAr ?? "",
    titleBn: body.titleBn ?? "",
    titleHi: body.titleHi ?? "",
    titleId: body.titleId ?? "",
    descriptionEn: body.descriptionEn ?? "",
    descriptionAr: body.descriptionAr ?? "",
    descriptionBn: body.descriptionBn ?? "",
    descriptionHi: body.descriptionHi ?? "",
    descriptionId: body.descriptionId ?? "",
  });

  return NextResponse.json(product, { status: 201 });
}

import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";

export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  await connectDB();
  const product = await Product.findById(id).lean();
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (product.itemType !== "service") return NextResponse.json(product);
  const config = await ServiceConfig.findOne({ productId: product.productId }).select("pricing").lean();
  return NextResponse.json({ ...product, price: getServiceCatalogPrice(config?.pricing, product.price) });
}

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  const body = await request.json();

  const stringFields = [
    "category", "coverImage", "discountType",
    "titleEn", "titleAr", "titleBn", "titleHi", "titleId",
    "descriptionEn", "descriptionAr", "descriptionBn", "descriptionHi", "descriptionId",
  ];

  const update = {};
  if (body.itemType !== undefined) {
    if (!["product", "service"].includes(body.itemType)) return NextResponse.json({ error: "Invalid item type" }, { status: 400 });
    update.itemType = body.itemType;
  }
  for (const f of stringFields) {
    if (body[f] !== undefined) update[f] = body[f];
  }
  if (body.price !== undefined) update.price = Number(body.price);
  if (body.oldPrice !== undefined) update.oldPrice = body.oldPrice ? Number(body.oldPrice) : null;
  if (body.discountValue !== undefined) update.discountValue = Number(body.discountValue) || 0;
  if (body.visible !== undefined) update.visible = Boolean(body.visible);

  await connectDB();
  const product = await Product.findByIdAndUpdate(id, update, {
    returnDocument: "after",
  }).lean();
  if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (product.itemType !== "service") return NextResponse.json(product);
  const config = await ServiceConfig.findOne({ productId: product.productId }).select("pricing").lean();
  return NextResponse.json({ ...product, price: getServiceCatalogPrice(config?.pricing, product.price) });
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

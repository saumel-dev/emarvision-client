import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { isValidProductObjectId, validateProductInput } from "@/app/lib/productInputValidation";
import { scheduleAuditLog } from "@/app/lib/auditLog";

async function productResponse(product) {
  if (product.itemType !== "service") return NextResponse.json(product);
  const config = await ServiceConfig.findOne({ productId: product.productId }).select("pricing").lean();
  return NextResponse.json({ ...product, price: getServiceCatalogPrice(config?.pricing, product.price) });
}

export async function GET(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidProductObjectId(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  try {
    await connectDB();
    const product = await Product.findById(id).lean();
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return await productResponse(product);
  } catch {
    return NextResponse.json({ error: "Could not load product." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  const { error } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidProductObjectId(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const validation = validateProductInput(body);
  if (validation.error) return NextResponse.json({ error: validation.error }, { status: 400 });

  try {
    await connectDB();
    const product = await Product.findByIdAndUpdate(id, validation.value, {
      returnDocument: "after",
      runValidators: true,
    }).lean();
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return await productResponse(product);
  } catch {
    return NextResponse.json({ error: "Could not save product." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { error, session } = await requireAdmin();
  if (error) return error;

  const { id } = await params;
  if (!isValidProductObjectId(id)) return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  try {
    await connectDB();
    const product = await Product.findByIdAndDelete(id);
    if (!product) return NextResponse.json({ error: "Not found" }, { status: 404 });
    scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "record_deleted", resourceType: "product", recordId: String(product._id) });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete product." }, { status: 500 });
  }
}

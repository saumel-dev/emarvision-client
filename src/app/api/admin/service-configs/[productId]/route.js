import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { createDefaultServiceConfig } from "@/app/lib/serviceConfigDefaults";
import { cleanSection } from "@/app/lib/serviceConfigValidation";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { safeLog } from "@/app/lib/safeLog";

async function getService(productId) {
  const product = await Product.findOne({ productId, itemType: "service" }).select("productId titleEn category price").lean();
  if (!product) return null;
  return product;
}

export async function GET(request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { productId } = await params;
    if (typeof productId !== "string" || !productId.trim() || productId.length > 200) {
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 });
    }
    await connectDB();
    const product = await getService(productId);
    if (!product) return NextResponse.json({ error: "Service not found" }, { status: 404 });

    const config = await ServiceConfig.findOneAndUpdate(
      { productId },
      { $setOnInsert: createDefaultServiceConfig(productId, product.price) },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    ).lean();

    return NextResponse.json({
      product: { ...product, price: getServiceCatalogPrice(config.pricing, product.price) },
      config,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    safeLog(console.error, "Service config GET failed:", error);
    return NextResponse.json({ error: "Could not load service settings." }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

    const { productId } = await params;
    if (typeof productId !== "string" || !productId.trim() || productId.length > 200) {
      return NextResponse.json({ error: "Invalid service ID." }, { status: 400 });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    if (!body || typeof body.section !== "string") return NextResponse.json({ error: "Section is required" }, { status: 400 });

    await connectDB();
    const product = await getService(productId);
    if (!product) return NextResponse.json({ error: "Service not found" }, { status: 404 });

    let value;
    try {
      value = cleanSection(body.section, body.data);
    } catch (validationError) {
      return NextResponse.json({ error: validationError.message }, { status: 400 });
    }

    // Initialize a missing config separately, so defaults never conflict with the section update.
    await ServiceConfig.findOneAndUpdate(
      { productId },
      { $setOnInsert: createDefaultServiceConfig(productId, product.price) },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );

    const result = await ServiceConfig.updateOne(
      { productId },
      { $set: { [body.section]: value } },
      { runValidators: true }
    );
    if (result.matchedCount !== 1) {
      throw new Error(`Service config update did not match productId ${productId}.`);
    }

    // Read back from MongoDB so the success response reflects persisted data, not the update result.
    const config = await ServiceConfig.findOne({ productId }).lean();
    if (!config || JSON.stringify(cleanSection(body.section, config[body.section])) !== JSON.stringify(value)) {
      throw new Error(`Persisted ${body.section} data could not be verified for productId ${productId}.`);
    }

    if (body.section === "pricing") {
      await Product.updateOne(
        { productId, itemType: "service" },
        { $set: { price: getServiceCatalogPrice(config.pricing, product.price) } }
      );
    }

    return NextResponse.json(config, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    safeLog(console.error, "Service config PUT failed:", error);
    const status = error?.name === "ValidationError" ? 400 : 500;
    return NextResponse.json({ error: status === 400 ? "Service settings failed validation." : "Could not save service settings." }, { status });
  }
}

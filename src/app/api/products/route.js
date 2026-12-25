import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import { NextResponse } from "next/server";
import { noStoreJson, PUBLIC_CATALOG_CACHE_CONTROL } from "@/app/lib/httpCache";
import { paginateCatalogItems, parseCatalogPagination } from "@/app/lib/catalogPagination";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const { page, limit } = parseCatalogPagination(searchParams);
  const itemType = searchParams.get("itemType");
  if (itemType && !["product", "service"].includes(itemType)) {
    return noStoreJson(NextResponse, { error: "Invalid item type" }, { status: 400 });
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
  try {
  await connectDB();
  const products = await Product.find(filter)
    .sort({ productId: 1 })
    .lean();
  const services = products.filter((item) => item.itemType === "service");
  const configs = services.length ? await ServiceConfig.find({ productId: { $in: services.map((item) => item.productId) } }).select("productId description.enabled description.status description.short pricing.enabled pricing.mode pricing.basePrice pricing.oldPrice pricing.currency pricing.vat pricing.extraFee pricing.packages").lean() : [];
  const configById = new Map(configs.map((config) => [config.productId, config]));
  const publicItems = products.filter((item) => {
    if (item.itemType !== "service") return true;
    const config = configById.get(item.productId);
    return !config || config.description?.status === "active";
  }).map((item) => {
    if (item.itemType !== "service") return item;
    const config = configById.get(item.productId);
    return {
      ...item,
      price: getServiceCatalogPrice(config?.pricing, item.price),
      service: publicServiceSummary(config),
    };
  });
  return NextResponse.json(paginateCatalogItems(publicItems, page, limit), { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE_CONTROL } });
  } catch (error) {
    console.error("Public product catalogue load failed:", error);
    return noStoreJson(NextResponse, { error: "Could not load products." }, { status: 500 });
  }
}


function publicServiceSummary(config) {
  if (!config) return null;
  return {
    description: config.description?.enabled ? { short: config.description.short } : null,
    pricing: config.pricing?.enabled ? {
      mode: config.pricing.mode,
      basePrice: config.pricing.basePrice,
      oldPrice: config.pricing.oldPrice,
      currency: config.pricing.currency,
      vat: config.pricing.vat,
      extraFee: config.pricing.extraFee,
      packages: config.pricing.packages,
    } : null,
  };
}

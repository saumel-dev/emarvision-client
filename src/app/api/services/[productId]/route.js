import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { NextResponse } from "next/server";
import { getServiceCatalogPrice } from "@/app/lib/servicePricing";
import { noStoreJson, PUBLIC_CATALOG_CACHE_CONTROL } from "@/app/lib/httpCache";

export const dynamic = "force-dynamic";

export async function GET(_request, { params }) {
  const { productId } = await params;
  try {
  await connectDB();
  const product = await Product.findOne({ productId, itemType: "service", visible: true }).lean();
  if (!product) return noStoreJson(NextResponse, { error: "Service not found" }, { status: 404 });
  const config = await ServiceConfig.findOne({ productId }).lean();
  if (config && config.description?.status !== "active") return noStoreJson(NextResponse, { error: "Service not found" }, { status: 404 });

  const localized = (value) => value && typeof value === "object" ? value : {};
  const description = config?.description?.enabled ? {
    short: localized(config.description.short),
    long: localized(config.description.long),
    gallery: (config.description.gallery ?? []).map(({ url, alt }) => ({ url, alt: localized(alt) })),
    faqs: (config.description.faqs ?? []).map(({ question, answer }) => ({ question: localized(question), answer: localized(answer) })),
  } : null;
  const documents = config?.documents?.enabled ? (config.documents.items ?? []).map(({ _id, name, description: detail, required, allowedTypes, maxFileSizeMb }) => ({ id: String(_id), name: localized(name), description: localized(detail), required, allowedTypes, maxFileSizeMb: Math.min(4, maxFileSizeMb || 4) })) : [];
  const pricing = config?.pricing?.enabled ? {
    mode: config.pricing.mode,
    basePrice: config.pricing.basePrice,
    oldPrice: config.pricing.oldPrice,
    currency: config.pricing.currency,
    vat: config.pricing.vat,
    extraFee: config.pricing.extraFee,
    packages: (config.pricing.packages ?? []).map(({ _id, name, description: detail, price }) => ({ id: String(_id), name: localized(name), description: localized(detail), price })),
  } : null;
  const applicationForm = config?.applicationForm?.enabled ? { enabled: true, fields: (config.applicationForm.fields ?? []).map((field) => ({ id: String(field._id), type: field.type, label: localized(field.label), placeholder: localized(field.placeholder), required: field.required, options: (field.options ?? []).map((option) => ({ value: option.value, label: localized(option.label) })) })) } : { enabled: false, fields: [] };
  const payment = config?.payment?.enabled ? { enabled: true, methods: { bankTransfer: Boolean(config.payment.methods?.bankTransfer), deferred: Boolean(config.payment.methods?.deferred) } } : { enabled: false, methods: { bankTransfer: false, deferred: false } };
  return NextResponse.json({
    product: {
      productId: product.productId,
      title: { en: product.titleEn, ar: product.titleAr, bn: product.titleBn, hi: product.titleHi, id: product.titleId },
      description: { en: product.descriptionEn, ar: product.descriptionAr, bn: product.descriptionBn, hi: product.descriptionHi, id: product.descriptionId },
      category: product.category,
      coverImage: product.coverImage,
      price: getServiceCatalogPrice(config?.pricing, product.price),
    },
    description,
    documents,
    pricing,
    applicationForm,
    payment,
    applyAvailable: Boolean(applicationForm.enabled || documents.length),
  }, { headers: { "Cache-Control": PUBLIC_CATALOG_CACHE_CONTROL } });
  } catch (error) {
    console.error("Public service catalogue load failed:", error);
    return noStoreJson(NextResponse, { error: "Could not load service." }, { status: 500 });
  }
}

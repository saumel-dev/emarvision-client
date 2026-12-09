import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import Application from "@/app/lib/models/Application";
import { calculateApplicationPrice } from "@/app/lib/applicationPricing";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

function validAnswer(field, value) {
  if (field.required && (value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length))) throw new Error(`${field.label?.en || "A required field"} is required.`);
  if (value === undefined || value === null || value === "") return "";
  if (["short_text", "long_text", "email", "phone", "number", "date"].includes(field.type)) {
    if (typeof value !== "string" && typeof value !== "number") throw new Error("Invalid answer.");
    const result = String(value).trim();
    if (result.length > (field.type === "long_text" ? 5000 : 500)) throw new Error("Answer is too long.");
    if (field.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new Error("Enter a valid email address.");
    if (field.type === "number" && !Number.isFinite(Number(result))) throw new Error("Enter a valid number.");
    return result;
  }
  if (["select", "radio", "checkbox"].includes(field.type)) {
    const values = Array.isArray(value) ? value : [value];
    if (values.some((answer) => !field.options.some((option) => option.value === answer))) throw new Error("Choose a valid option.");
    return field.type === "checkbox" ? values : values[0];
  }
  if (field.type === "file") return "";
  throw new Error("Unsupported form field.");
}

export async function POST(request) {
  if (!rateLimit(`application:${requestAddress(request)}`, 5, 60_000)) return NextResponse.json({ error: "Please wait before submitting another application." }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (body?.website) return NextResponse.json({ success: true }, { status: 201 });
  const productId = String(body?.productId || "").slice(0, 80);
  const applicant = body?.applicant;
  const locale = ["en", "ar", "bn", "hi", "id"].includes(body?.locale) ? body.locale : "en";
  if (!productId || !applicant || typeof applicant.name !== "string" || applicant.name.trim().length < 2 || applicant.name.length > 200 || (applicant.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicant.email)) || String(applicant.phone || "").length > 40 || (!applicant.email && !applicant.phone)) return NextResponse.json({ error: "Valid name and phone or email are required." }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ error: "Consent is required." }, { status: 400 });
  try {
    await connectDB();
    const [product, config] = await Promise.all([Product.findOne({ productId, itemType: "service", visible: true }).select("productId titleEn titleAr titleBn titleHi titleId").lean(), ServiceConfig.findOne({ productId }).lean()]);
    if (!product || !config || config.description?.status !== "active" || (!config.applicationForm?.enabled && !config.documents?.enabled)) return NextResponse.json({ error: "This service is not accepting applications." }, { status: 404 });
    const price = calculateApplicationPrice(config, String(body.packageId || ""));
    const method = price.quoteRequested ? "none" : String(body.paymentMethod || "");
    // Online card is deliberately unavailable until the hosted-checkout adapter is configured.
    const methods = config.payment?.enabled ? { ...config.payment.methods, onlineCard: false } : {};
    if (price.quoteRequested ? method !== "none" : !["bankTransfer", "deferred", "onlineCard"].includes(method) || !methods[method]) return NextResponse.json({ error: "Choose an available payment method." }, { status: 400 });
    const fields = config.applicationForm?.enabled ? config.applicationForm.fields : [];
    if (!Array.isArray(body.answers) || body.answers.length !== fields.length) return NextResponse.json({ error: "Application answers are incomplete." }, { status: 400 });
    const answers = fields.map((field, index) => ({ fieldId: String(field._id), label: field.label?.[locale] || field.label?.en || "", type: field.type, value: validAnswer(field, body.answers[index]?.value) }));
    const attached = Array.isArray(body.uploads) ? body.uploads : [];
    if (attached.length > 30) return NextResponse.json({ error: "Too many uploaded documents." }, { status: 400 });
    // Upload claims are verified against server-issued short-lived upload records in the upload route.
    if (attached.length) return NextResponse.json({ error: "Document uploads are not configured yet." }, { status: 503 });
    if (config.documents?.enabled && config.documents.items.some((item) => item.required)) return NextResponse.json({ error: "Required documents must be uploaded before submission." }, { status: 400 });
    const trackingCode = `EMV-${new Date().getFullYear()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const stage = config.tracking?.stages?.[0]?.key || "received";
    const serviceName = product[`title${locale === "en" ? "En" : locale.toUpperCase()}`] || product.titleEn;
    const application = await Application.create({ productId, service: { name: serviceName, packageId: String(body.packageId || ""), packageName: config.pricing?.packages?.find((item) => String(item._id) === String(body.packageId))?.name?.[locale] || "", pricing: price }, answers, documents: [], applicant: { name: applicant.name.trim(), email: String(applicant.email || "").trim().toLowerCase(), phone: String(applicant.phone || "").trim(), locale }, trackingCode, stage, history: [{ stage, changedBy: "system", customerNote: "Application received.", internalNote: "" }], payment: { method, status: price.quoteRequested ? "quote_requested" : "pending", amount: price.deposit } });
    return NextResponse.json({ success: true, trackingCode: application.trackingCode, payment: { method, status: application.payment.status, amount: price.deposit, currency: price.currency }, bankDetails: method === "bankTransfer" ? config.payment.bankDetails : undefined }, { status: 201 });
  } catch { return NextResponse.json({ error: "Application could not be submitted. Check the entered details and try again." }, { status: 400 }); }
}

import { NextResponse as FrameworkResponse } from "next/server";
import { noStoreJson } from "@/app/lib/httpCache";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { calculateApplicationPrice } from "@/app/lib/applicationPricing";
import { getQuoteCalculationError } from "@/app/lib/quoteErrors";

const NextResponse = { json: (body, init) => noStoreJson(FrameworkResponse, body, init) };

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const productId = String(body?.productId || "").slice(0, 80);
  await connectDB();
  const [product, config] = await Promise.all([Product.findOne({ productId, itemType: "service", visible: true }).select("productId").lean(), ServiceConfig.findOne({ productId }).select("description.status pricing payment").lean()]);
  if (!product || !config || config.description?.status !== "active") return NextResponse.json({ error: "Service not found." }, { status: 404 });
  try {
    const amount = calculateApplicationPrice(config, String(body.packageId || ""));
    const paymentMethods = amount.quoteRequested ? [] : [ ...(config.payment?.enabled && config.payment.methods?.bankTransfer ? ["bankTransfer"] : []), ...(config.payment?.enabled && config.payment.methods?.deferred ? ["deferred"] : []) ];
    const paymentUnavailable = !amount.quoteRequested && amount.deposit > 0 && paymentMethods.length === 0;
    const bankDetails = body.paymentMethod === "bankTransfer" && paymentMethods.includes("bankTransfer") ? { bankName: config.payment.bankDetails?.bankName || "", accountName: config.payment.bankDetails?.accountName || "", accountNumber: config.payment.bankDetails?.accountNumber || "", iban: config.payment.bankDetails?.iban || "", instructions: config.payment.bankDetails?.instructions || {} } : undefined;
    return NextResponse.json({ amount, paymentMethods, paymentUnavailable, bankDetails });
  } catch (error) {
    const { status, body: payload } = getQuoteCalculationError(error);
    return NextResponse.json(payload, { status });
  }
}

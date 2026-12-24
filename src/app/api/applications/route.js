import { randomBytes, createHash } from "node:crypto";
import { NextResponse as FrameworkResponse } from "next/server";
import { noStoreJson } from "@/app/lib/httpCache";
import { safeLog } from "@/app/lib/safeLog";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import Application from "@/app/lib/models/Application";
import ApplicationUpload from "@/app/lib/models/ApplicationUpload";
import { calculateApplicationPrice } from "@/app/lib/applicationPricing";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";
import { cookies } from "next/headers";
import { after } from "next/server";
import { sendApplicationEmails } from "@/app/lib/applicationEmail";
import { getCustomerPaymentMethods, isPaymentRequired } from "@/app/lib/paymentState";

const NextResponse = { json: (body, init) => noStoreJson(FrameworkResponse, body, init) };

export const runtime = "nodejs";
export const maxDuration = 20;

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
  return value;
}

function submittedInformationHash(body, productId, locale) {
  const info = {
    productId,
    locale,
    applicant: {
      name: String(body.applicant?.name || "").trim(),
      email: String(body.applicant?.email || "").trim().toLowerCase(),
      phone: String(body.applicant?.phone || "").trim(),
    },
    packageId: String(body.packageId || ""),
    paymentMethod: String(body.paymentMethod || ""),
    answers: Array.isArray(body.answers) ? body.answers : null,
    uploads: Array.isArray(body.uploads) ? body.uploads : [],
    bankSlipUploadId: String(body.bankSlipUploadId || ""),
    consent: body.consent === true,
  };
  return createHash("sha256").update(JSON.stringify(stableValue(info))).digest("hex");
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function existingResult(idempotencyKey, informationHash) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = await Application.findOne({ idempotencyKey }).lean();
    if (existing) {
      if (existing.idempotencyHash !== informationHash) return { conflict: true };
      return { response: NextResponse.json(existing.idempotencyResponse, { status: 201 }) };
    }
    if (attempt < 3) await wait(20);
  }
  return null;
}

function inProgressResponse() {
  return NextResponse.json({ error: "This application is still being processed. Please try again." }, { status: 409 });
}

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
  if (!(await rateLimit(`application:${requestAddress(request)}`, 5, 60_000))) return NextResponse.json({ error: "Please wait before submitting another application." }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  if (body?.website) return NextResponse.json({ success: true }, { status: 201 });
  const productId = String(body?.productId || "").slice(0, 80);
  const applicant = body?.applicant;
  const locale = ["en", "ar", "bn", "hi", "id"].includes(body?.locale) ? body.locale : "en";
  const idempotencyKey = typeof body?.idempotencyKey === "string" && body.idempotencyKey.length ? body.idempotencyKey : undefined;
  if (idempotencyKey && !/^[A-Za-z0-9_-]{20,128}$/.test(idempotencyKey)) return NextResponse.json({ error: "Invalid idempotency key." }, { status: 400 });
  if (!productId || !applicant || typeof applicant.name !== "string" || applicant.name.trim().length < 2 || applicant.name.length > 200 || (applicant.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicant.email)) || String(applicant.phone || "").length > 40 || (!applicant.email && !applicant.phone)) return NextResponse.json({ error: "Valid name and phone or email are required." }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ error: "Consent is required." }, { status: 400 });
  try {
    await connectDB();
    const informationHash = idempotencyKey ? submittedInformationHash(body, productId, locale) : undefined;
    if (idempotencyKey) {
      const previous = await existingResult(idempotencyKey, informationHash);
      if (previous?.conflict) return NextResponse.json({ error: "This submission key was already used for different information." }, { status: 409 });
      if (previous?.response) return previous.response;
    }
    const [product, config] = await Promise.all([Product.findOne({ productId, itemType: "service", visible: true }).select("productId titleEn titleAr titleBn titleHi titleId").lean(), ServiceConfig.findOne({ productId }).lean()]);
    if (!product || !config || config.description?.status !== "active" || (!config.applicationForm?.enabled && !config.documents?.enabled)) return NextResponse.json({ error: "This service is not accepting applications." }, { status: 404 });
    const price = calculateApplicationPrice(config, String(body.packageId || ""));
    const method = price.quoteRequested ? "none" : String(body.paymentMethod || "");
    const paymentMethods = price.quoteRequested ? [] : getCustomerPaymentMethods(config.payment);
    const paymentRequired = isPaymentRequired(price);
    if (!price.quoteRequested && body.paymentMethod === "deferred") return NextResponse.json({ error: "Choose an available payment method." }, { status: 400 });
    const selectedMethod = price.quoteRequested ? "none" : config.payment?.enabled ? method : "none";
    if (paymentRequired && paymentMethods.length === 0) return NextResponse.json({ error: "Payment is required, but no customer payment method is available." }, { status: 400 });
    if (price.quoteRequested ? method !== "none" : paymentRequired && !paymentMethods.includes(method)) return NextResponse.json({ error: "Choose an available payment method." }, { status: 400 });
    const fields = config.applicationForm?.enabled ? config.applicationForm.fields : [];
    if (!Array.isArray(body.answers) || body.answers.length !== fields.length) return NextResponse.json({ error: "Application answers are incomplete." }, { status: 400 });
    const ownerToken = (await cookies()).get("emv_upload_owner")?.value;
    const uploadIds = [...new Set([...(Array.isArray(body.uploads) ? body.uploads.map((upload) => String(upload.uploadId)) : []), ...(body.bankSlipUploadId ? [String(body.bankSlipUploadId)] : [])])];
    if (uploadIds.length > 40) return NextResponse.json({ error: "Too many uploaded documents." }, { status: 400 });
    let uploads = [];
    if (uploadIds.length) {
      if (!ownerToken) return NextResponse.json({ error: "Uploaded documents have expired. Please upload them again." }, { status: 400 });
      const ownerHash = createHash("sha256").update(ownerToken).digest("hex");
      uploads = await ApplicationUpload.find({ _id: { $in: uploadIds }, ownerHash, serviceId: productId, consumedBy: null, expiresAt: { $gt: new Date() } }).lean();
      if (uploads.length !== uploadIds.length) {
        if (idempotencyKey) {
          const previous = await existingResult(idempotencyKey, informationHash);
          if (previous?.response) return previous.response;
          if (previous?.conflict) return NextResponse.json({ error: "This submission key was already used for different information." }, { status: 409 });
          return inProgressResponse();
        }
        return NextResponse.json({ error: "One or more uploaded documents are unavailable. Please upload them again." }, { status: 400 });
      }
    }
    const docs = uploads.filter((upload) => upload.kind === "document");
    const answers = fields.map((field, index) => {
      const value = body.answers[index]?.value;
      if (field.type !== "file") return { fieldId: String(field._id), label: field.label?.[locale] || field.label?.en || "", type: field.type, value: validAnswer(field, value) };
      const upload = docs.find((entry) => entry.requirementId === String(field._id) && entry._id.toString() === String(value));
      if (field.required && !upload) throw new Error("A required file is missing.");
      return { fieldId: String(field._id), label: field.label?.[locale] || field.label?.en || "", type: "file", value: upload?.name || "" };
    });
    const requestedDocs = Array.isArray(body.uploads) ? body.uploads : [];
    if (requestedDocs.some((entry) => !docs.some((doc) => doc._id.toString() === String(entry.uploadId) && doc.requirementId === String(entry.requirementId)))) return NextResponse.json({ error: "Uploaded document does not match its requirement." }, { status: 400 });
    if (docs.some((doc) => !requestedDocs.some((entry) => String(entry.uploadId) === doc._id.toString()))) return NextResponse.json({ error: "Unexpected uploaded document." }, { status: 400 });
    if (config.documents?.enabled) for (const requirement of config.documents.items.filter((item) => item.required)) if (!docs.some((doc) => doc.requirementId === String(requirement._id))) return NextResponse.json({ error: "A required document is missing." }, { status: 400 });
    const bankSlip = body.bankSlipUploadId ? uploads.find((upload) => upload.kind === "bankSlip" && upload._id.toString() === String(body.bankSlipUploadId)) : null;
    if (body.bankSlipUploadId && (!bankSlip || selectedMethod !== "bankTransfer")) return NextResponse.json({ error: "Bank slip does not match the selected payment method." }, { status: 400 });
    const trackingCode = `EMV-${new Date().getFullYear()}-${randomBytes(6).toString("hex").toUpperCase()}`;
    const stage = config.tracking?.stages?.[0]?.key || "received";
    const serviceName = product[`title${locale === "en" ? "En" : locale.toUpperCase()}`] || product.titleEn;
    const claimFilter = { _id: { $in: uploadIds }, ownerHash: createHash("sha256").update(ownerToken || "").digest("hex"), consumedBy: null, expiresAt: { $gt: new Date() } };
    const claimed = uploadIds.length ? await ApplicationUpload.updateMany(claimFilter, { $set: { consumedBy: trackingCode } }) : { modifiedCount: 0 };
    if (uploadIds.length && claimed.modifiedCount !== uploadIds.length) {
      await ApplicationUpload.updateMany({ _id: { $in: uploadIds }, consumedBy: trackingCode }, { $set: { consumedBy: null } });
      if (idempotencyKey) {
        const previous = await existingResult(idempotencyKey, informationHash);
        if (previous?.response) return previous.response;
        if (previous?.conflict) return NextResponse.json({ error: "This submission key was already used for different information." }, { status: 409 });
        return inProgressResponse();
      }
      return NextResponse.json({ error: "An uploaded file was already submitted. Please upload it again." }, { status: 409 });
    }
    const responseBody = { success: true, trackingCode: config.tracking?.enabled ? trackingCode : undefined, payment: { method: selectedMethod, status: price.quoteRequested ? "quote_requested" : "pending", amount: price.deposit, currency: price.currency }, bankDetails: selectedMethod === "bankTransfer" ? config.payment.bankDetails : undefined };
    let application;
    try {
      application = await Application.create({ productId, service: { name: serviceName, packageId: String(body.packageId || ""), packageName: config.pricing?.packages?.find((item) => String(item._id) === String(body.packageId))?.name?.[locale] || "", pricing: price }, answers, documents: docs.map((upload) => ({ requirementId: upload.requirementId, name: upload.name, publicId: upload.publicId, resourceType: upload.resourceType, format: upload.format, version: upload.version, bytes: upload.bytes })), applicant: { name: applicant.name.trim(), email: String(applicant.email || "").trim().toLowerCase(), phone: String(applicant.phone || "").trim(), locale }, trackingCode, ...(idempotencyKey ? { idempotencyKey, idempotencyHash: informationHash, idempotencyResponse: responseBody } : {}), emailStatus: "pending", stage, history: [{ stage, changedBy: "system", customerNote: "Application received.", internalNote: "" }], payment: { method: selectedMethod, status: price.quoteRequested ? "quote_requested" : "pending", amount: price.deposit, bankSlip: bankSlip ? { name: bankSlip.name, publicId: bankSlip.publicId, resourceType: bankSlip.resourceType, format: bankSlip.format, version: bankSlip.version, bytes: bankSlip.bytes } : null } });
    } catch (error) {
      if (uploadIds.length) await ApplicationUpload.updateMany({ _id: { $in: uploadIds }, consumedBy: trackingCode }, { $set: { consumedBy: null } });
      if (idempotencyKey && error?.code === 11000) {
        const previous = await existingResult(idempotencyKey, informationHash);
        if (previous?.response) return previous.response;
        if (previous?.conflict) return NextResponse.json({ error: "This submission key was already used for different information." }, { status: 409 });
        return inProgressResponse();
      }
      throw error;
    }
    after(() => sendApplicationEmails(application._id.toString()).catch((error) => safeLog(console.error, "Application email task failed", error)));
    return NextResponse.json(responseBody, { status: 201 });
  } catch { return NextResponse.json({ error: "Application could not be submitted. Check the entered details and try again." }, { status: 400 }); }
}

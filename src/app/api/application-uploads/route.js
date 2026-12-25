import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import ApplicationUpload from "@/app/lib/models/ApplicationUpload";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";
import { readLimitedFormData } from "@/app/lib/readLimitedFormData";

export const runtime = "nodejs";
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_BYTES + 256 * 1024;
const cloud = () => ({ name: process.env.CLOUDINARY_CLOUD_NAME, key: process.env.CLOUDINARY_API_KEY, secret: process.env.CLOUDINARY_API_SECRET });
const hash = (value) => createHash("sha256").update(value).digest("hex");

function sniff(bytes) {
  if (bytes.length >= 5 && bytes.subarray(0, 5).toString("ascii") === "%PDF-") return { format: "pdf", mime: "application/pdf", resourceType: "raw" };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { format: "jpg", mime: "image/jpeg", resourceType: "image" };
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return { format: "png", mime: "image/png", resourceType: "image" };
  return null;
}

function uploadSignature(params, secret) {
  const body = Object.keys(params).sort().map((key) => `${key}=${params[key]}`).join("&");
  return createHash("sha1").update(`${body}${secret}`).digest("hex");
}

export async function POST(request) {
  if (!(await rateLimit(`app-upload:${requestAddress(request)}`, 12, 60_000))) return NextResponse.json({ error: "Please wait before uploading more files." }, { status: 429 });
  const bounded = await readLimitedFormData(request, MAX_REQUEST_BYTES);
  if (bounded.error === "BODY_TOO_LARGE") return NextResponse.json({ error: "Upload must be no larger than 4 MB." }, { status: 413 });
  if (bounded.error) return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  const { name, key, secret } = cloud();
  if (!name || !key || !secret) return NextResponse.json({ error: "Secure document storage is not configured." }, { status: 503 });
  const form = bounded.formData;
  const file = form.get("file");
  const serviceId = String(form.get("serviceId") || "").slice(0, 80);
  const kind = String(form.get("kind") || "document");
  const requirementId = String(form.get("requirementId") || "").slice(0, 80);
  if (!file || typeof file === "string" || !serviceId || !["document", "bankSlip"].includes(kind)) return NextResponse.json({ error: "File and service are required." }, { status: 400 });
  if (file.size < 1 || file.size > MAX_BYTES) return NextResponse.json({ error: "Files must be no larger than 4 MB." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = sniff(bytes);
  if (!detected || (file.type && file.type !== detected.mime)) return NextResponse.json({ error: "Only valid PDF, JPG, or PNG files are accepted." }, { status: 400 });
  const cookieToken = request.cookies.get("emv_upload_owner")?.value || randomBytes(32).toString("base64url");
  await connectDB();
  const [product, config] = await Promise.all([Product.findOne({ productId: serviceId, itemType: "service", visible: true }).select("productId").lean(), ServiceConfig.findOne({ productId: serviceId }).select("description.status documents payment applicationForm").lean()]);
  if (!product || !config || config.description?.status !== "active") return NextResponse.json({ error: "Service is unavailable." }, { status: 404 });
  if (kind === "document") {
    const item = config.documents?.enabled ? config.documents.items.find((entry) => String(entry._id) === requirementId) : null;
    const formField = config.applicationForm?.enabled ? config.applicationForm.fields.find((entry) => String(entry._id) === requirementId && entry.type === "file") : null;
    if (!item && !formField) return NextResponse.json({ error: "This service does not accept that document." }, { status: 400 });
    if (item && (!item.allowedTypes.includes(detected.format) || file.size > Math.min(4, item.maxFileSizeMb) * 1024 * 1024)) return NextResponse.json({ error: "File type or size does not match this document requirement." }, { status: 400 });
  } else if (!config.payment?.enabled || !config.payment.methods?.bankTransfer) return NextResponse.json({ error: "Bank transfer is unavailable for this service." }, { status: 400 });

  const timestamp = String(Math.floor(Date.now() / 1000));
  const publicId = `applications/${randomBytes(24).toString("hex")}`;
  const params = { public_id: publicId, timestamp, type: "authenticated", unique_filename: "false", use_filename: "false" };
  const payload = new FormData();
  payload.append("file", new Blob([bytes], { type: detected.mime }), `${publicId.split("/").pop()}.${detected.format}`);
  payload.append("api_key", key);
  for (const [field, value] of Object.entries(params)) payload.append(field, value);
  payload.append("signature", uploadSignature(params, secret));
  let cloudResponse;
  try {
    cloudResponse = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(name)}/${detected.resourceType}/upload`, { method: "POST", body: payload, signal: AbortSignal.timeout(30_000) });
  } catch { return NextResponse.json({ error: "Secure file storage could not be reached." }, { status: 502 }); }
  const result = await cloudResponse.json().catch(() => ({}));
  if (!cloudResponse.ok || result.type !== "authenticated" || result.public_id !== publicId) return NextResponse.json({ error: "File upload failed." }, { status: 502 });
  const stored = await ApplicationUpload.create({ ownerHash: hash(cookieToken), serviceId, kind, requirementId, name: String(file.name || "document").replace(/[\r\n]/g, "").slice(0, 180), publicId, resourceType: detected.resourceType, format: detected.format, version: Number(result.version), bytes: file.size });
  const response = NextResponse.json({ uploadId: String(stored._id), name: stored.name, bytes: stored.bytes });
  if (!request.cookies.get("emv_upload_owner")) response.cookies.set("emv_upload_owner", cookieToken, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 86400 });
  return response;
}

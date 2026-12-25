import { NextResponse } from "next/server";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { connectDB } from "@/app/lib/db";
import Branding from "@/app/lib/models/Branding";
import { DEFAULT_BRANDING } from "@/app/lib/branding";
import { scheduleAuditLog } from "@/app/lib/auditLog";
import { revalidateTag } from "next/cache";
import { readLimitedFormData } from "@/app/lib/readLimitedFormData";

export const runtime = "nodejs";
const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_BYTES + 256 * 1024;
const PNG = Buffer.from([137,80,78,71,13,10,26,10]);

async function validate(file) {
  if (!file || typeof file === "string" || file.size > MAX_BYTES) return false;
  const bytes = Buffer.from(await file.arrayBuffer());
  return (file.type === "image/png" && bytes.subarray(0,8).equals(PNG)) ||
    (file.type === "image/webp" && bytes.length >= 12 && bytes.toString("ascii",0,4)==="RIFF" && bytes.toString("ascii",8,12)==="WEBP");
}

async function upload(file) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new Error("UPLOAD_UNAVAILABLE");
  const timestamp = Math.round(Date.now()/1000);
  const folder = "emarvision/branding";
  const { createHash } = await import("node:crypto");
  const signature = createHash("sha1").update(`folder=${folder}&timestamp=${timestamp}${apiSecret}`).digest("hex");
  const data = new FormData();
  data.append("file", file); data.append("api_key", apiKey); data.append("timestamp", String(timestamp)); data.append("signature", signature); data.append("folder", folder);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body: data });
  if (!response.ok) throw new Error("UPLOAD_FAILED");
  const result = await response.json();
  if (typeof result.secure_url !== "string" || !result.secure_url.startsWith(`https://res.cloudinary.com/${cloudName}/`)) throw new Error("UPLOAD_FAILED");
  return result.secure_url;
}

export async function GET() {
  const { error } = await requireAdmin(); if (error) return error;
  try { await connectDB(); const record = await Branding.findOne({key:"default"}).lean(); return NextResponse.json({lightLogo:record?.lightLogo||DEFAULT_BRANDING.lightLogo,darkLogo:record?.darkLogo||DEFAULT_BRANDING.darkLogo}); }
  catch { return NextResponse.json(DEFAULT_BRANDING); }
}

export async function PUT(request) {
  const { error, session } = await requireAdmin(); if (error) return error;
  const bounded = await readLimitedFormData(request, MAX_REQUEST_BYTES);
  if (bounded.error === "BODY_TOO_LARGE") return NextResponse.json({error:"Upload request is too large."},{status:413});
  if (bounded.error) return NextResponse.json({error:"Invalid form data."},{status:400});
  const form = bounded.formData;
  const theme = form.get("theme"); const file = form.get("file");
  if (!["light","dark"].includes(theme) || !(await validate(file))) return NextResponse.json({error:"Upload a PNG or WebP image up to 2 MB."},{status:400});
  try {
    const url = await upload(file); await connectDB();
    await Branding.findOneAndUpdate({key:"default"},{$set:{[theme+"Logo"]:url},$setOnInsert:{key:"default"}},{upsert:true,new:true});
    revalidateTag("site-branding", "max");
    scheduleAuditLog({actorId:String(session.user.id),action:"branding_logo_updated",resourceType:"branding",recordId:theme});
    return NextResponse.json({url});
  } catch { return NextResponse.json({error:"Could not save logo."},{status:500}); }
}

export async function DELETE(request) {
  const { error, session } = await requireAdmin(); if (error) return error;
  const theme = new URL(request.url).searchParams.get("theme");
  if (!["light","dark"].includes(theme)) return NextResponse.json({error:"Invalid theme."},{status:400});
  try { await connectDB(); await Branding.findOneAndUpdate({key:"default"},{$set:{[theme+"Logo"]:""},$setOnInsert:{key:"default"}},{upsert:true}); revalidateTag("site-branding", "max"); scheduleAuditLog({actorId:String(session.user.id),action:"branding_logo_reset",resourceType:"branding",recordId:theme}); return NextResponse.json({url:DEFAULT_BRANDING[theme+"Logo"]}); }
  catch { return NextResponse.json({error:"Could not reset logo."},{status:500}); }
}

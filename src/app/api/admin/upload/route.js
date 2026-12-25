import { requireAdmin } from "@/app/lib/requireAdmin";
import { NextResponse } from "next/server";
import { createHash } from "crypto";
import { logAdminImageProviderFailure, validateAdminImageFile } from "@/app/lib/adminImageValidation";
import { readLimitedFormData } from "@/app/lib/readLimitedFormData";

export async function POST(request) {
  try {
    const { error } = await requireAdmin();
    if (error) return error;

  const bounded = await readLimitedFormData(request, 4 * 1024 * 1024 + 256 * 1024);
  if (bounded.error === "BODY_TOO_LARGE") return NextResponse.json({ error: "Image upload request is too large." }, { status: 413 });
  if (bounded.error) return NextResponse.json({ error: "Request must contain valid form data." }, { status: 400 });
  const formData = bounded.formData;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ error: "Image upload is unavailable." }, { status: 500 });
  }
  const file = formData.get("file");

  if (!file || typeof file === "string") {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  const validationError = await validateAdminImageFile(file);
  if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "emarvision/products";

  // Generate Cloudinary signature
  const signStr = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signStr).digest("hex");

  const uploadForm = new FormData();
  uploadForm.append("file", file);
  uploadForm.append("api_key", apiKey);
  uploadForm.append("timestamp", String(timestamp));
  uploadForm.append("signature", signature);
  uploadForm.append("folder", folder);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
      { method: "POST", body: uploadForm }
    );
    if (!res.ok) {
      return NextResponse.json(logAdminImageProviderFailure(res.status), { status: 500 });
    }
    const data = await res.json();
    return NextResponse.json({ url: data.secure_url });
  } catch {
    console.error("Admin image upload provider failed.");
    return NextResponse.json({ error: "Image upload failed." }, { status: 500 });
  }
}

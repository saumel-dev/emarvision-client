import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import { signedAuthenticatedUrl } from "@/app/lib/cloudinarySignedUrl";

export async function GET(request, { params }) {
  const { error } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid application ID." }, { status: 400 });
  const key = new URL(request.url).searchParams.get("key") || "";
  try {
  await connectDB();
  const application = await Application.findById(id).select("documents payment.bankSlip").lean();
  if (!application) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const asset = key === "bankSlip" ? application.payment?.bankSlip : /^\d+$/.test(key) ? application.documents[Number(key)] : null;
  if (!asset?.publicId || !asset.version || !asset.format || !["raw", "image"].includes(asset.resourceType)) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  try { return NextResponse.json({ url: signedAuthenticatedUrl(asset), name: asset.name }); }
  catch { return NextResponse.json({ error: "Private document storage is unavailable." }, { status: 503 }); }
  } catch {
    return NextResponse.json({ error: "Could not load private document." }, { status: 500 });
  }
}

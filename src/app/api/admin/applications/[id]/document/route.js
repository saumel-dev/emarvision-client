import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import { deleteAuthenticatedAsset, signedAuthenticatedDownloadUrl } from "@/app/lib/cloudinarySignedUrl";
import { scheduleAuditLog } from "@/app/lib/auditLog";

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
  if (asset?.deletedAt) return NextResponse.json({ error: "This document has been deleted." }, { status: 410 });
  if (!asset?.publicId || !asset.version || !asset.format || !["raw", "image"].includes(asset.resourceType)) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  try { return NextResponse.json({ url: signedAuthenticatedDownloadUrl(asset), name: asset.name }); }
  catch { return NextResponse.json({ error: "Private document storage is unavailable." }, { status: 503 }); }
  } catch {
    return NextResponse.json({ error: "Could not load private document." }, { status: 500 });
  }
}

export async function DELETE(_request, { params }) {
  const { error, session } = await requireAdmin(); if (error) return error;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) return NextResponse.json({ error: "Invalid application ID." }, { status: 400 });
  try {
    await connectDB();
    const application = await Application.findById(id);
    if (!application) return NextResponse.json({ error: "Application not found." }, { status: 404 });
    const targets = [
      ...(application.documents || []).map((asset, index) => ({ key: String(index), asset, mark: () => { asset.deletedAt = new Date(); } })),
      ...(application.payment?.bankSlip ? [{ key: "bankSlip", asset: application.payment.bankSlip, mark: () => { application.payment.bankSlip.deletedAt = new Date(); } }] : []),
    ].filter(({ asset }) => !asset.deletedAt && asset.publicId);
    const deleted = [];
    const failed = [];
    for (const target of targets) {
      try {
        const removed = await deleteAuthenticatedAsset(target.asset);
        if (removed) { target.mark(); await application.save(); deleted.push(target.key); }
        else failed.push({ key: target.key, error: "Cloudinary asset was not found." });
      } catch {
        failed.push({ key: target.key, error: "Could not delete this Cloudinary document or save its deletion status." });
      }
    }
    if (!deleted.length && failed.length) return NextResponse.json({ error: "Could not delete any application documents.", deleted, failed }, { status: 502 });
    for (const key of deleted) scheduleAuditLog({ actorId: String(session?.user?.id || ""), action: "application_document_deleted", resourceType: "document", recordId: String(application._id) });
    return NextResponse.json({ success: true, deleted, failed });
  } catch {
    return NextResponse.json({ error: "Could not delete application documents." }, { status: 500 });
  }
}

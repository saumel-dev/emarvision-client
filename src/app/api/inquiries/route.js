import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const { name, email } = body;

  if (!name?.trim() || !email?.trim()) {
    return NextResponse.json(
      { error: "Name and email are required" },
      { status: 400 }
    );
  }

  await connectDB();
  let serviceReference = null;
  if (body.serviceReference?.id) {
    const service = await Product.findOne({ productId: String(body.serviceReference.id).slice(0, 80), itemType: "service" }).select("productId titleEn visible").lean();
    if (!service || !service.visible) return NextResponse.json({ error: "Selected service is unavailable" }, { status: 400 });
    serviceReference = { productId: service.productId, title: service.titleEn };
  }
  const inquiry = await Inquiry.create({
    name: name.trim(),
    company: body.company?.trim() ?? "",
    email: email.trim(),
    phone: body.phone?.trim() ?? "",
    interest: body.interest ?? "",
    message: body.message?.trim() ?? "",
    serviceReference,
  });

  return NextResponse.json({ success: true, id: inquiry._id }, { status: 201 });
}

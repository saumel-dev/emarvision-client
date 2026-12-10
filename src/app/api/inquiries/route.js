import { connectDB } from "@/app/lib/db";
import Inquiry from "@/app/lib/models/Inquiry";
import Product from "@/app/lib/models/Product";
import { NextResponse } from "next/server";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

export async function POST(request) {
  if (!(await rateLimit(`inquiry:${requestAddress(request)}`, 5, 60_000))) return NextResponse.json({ error: "Please wait before sending another message." }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  if (body?.website) return NextResponse.json({ success: true }, { status: 201 });
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const company = typeof body?.company === "string" ? body.company.trim() : "";
  const message = typeof body?.message === "string" ? body.message.trim() : "";

  if (!name || name.length > 120 || !email || email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length > 40 || (phone && !/^[+\d()\s.-]{7,40}$/.test(phone)) || company.length > 160 || message.length > 5000) {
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
    name,
    company,
    email,
    phone,
    interest: body.interest ?? "",
    message,
    serviceReference,
  });

  return NextResponse.json({ success: true, id: inquiry._id }, { status: 201 });
}

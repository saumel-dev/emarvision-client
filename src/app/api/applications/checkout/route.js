import { NextResponse as FrameworkResponse } from "next/server";
import { noStoreJson } from "@/app/lib/httpCache";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import { initiateMpgsCheckout, getMpgsCheckoutConfig } from "@/app/lib/mpgsCheckout";

const NextResponse = { json: (body, init) => noStoreJson(FrameworkResponse, body, init) };

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }
  const trackingCode = typeof body?.trackingCode === "string" ? body.trackingCode.trim().slice(0, 40) : "";
  const contact = typeof body?.contact === "string" ? body.contact.trim().slice(0, 200).toLowerCase() : "";
  const locale = ["en", "ar", "bn", "hi", "id"].includes(body?.locale) ? body.locale : "en";
  if (!trackingCode || !contact || !getMpgsCheckoutConfig()) return NextResponse.json({ error: "Card checkout is unavailable." }, { status: 503 });
  try {
    await connectDB();
    const application = await Application.findOne({ trackingCode, $or: [{ "applicant.email": contact }, { "applicant.phone": contact }] });
    if (!application || application.payment?.method !== "onlineCard" || application.payment?.status !== "pending" || application.payment?.amount <= 0 || application.service?.pricing?.currency !== "SAR") return NextResponse.json({ error: "Card checkout is unavailable for this application." }, { status: 404 });
    const checkout = await initiateMpgsCheckout({ amount: application.payment.amount, locale });
    application.payment.mpgsOrderId = checkout.orderId;
    application.payment.mpgsSessionId = checkout.sessionId;
    application.payment.mpgsSuccessIndicator = checkout.successIndicator;
    await application.save();
    return NextResponse.json({ sessionId: checkout.sessionId, scriptUrl: checkout.scriptUrl });
  } catch {
    return NextResponse.json({ error: "Could not start card checkout. Please try again." }, { status: 502 });
  }
}

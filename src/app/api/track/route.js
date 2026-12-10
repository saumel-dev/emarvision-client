import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import Application from "@/app/lib/models/Application";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

const notFound = () => NextResponse.json({ error: "Application could not be found." }, { status: 404 });

export async function POST(request) {
  if (!(await rateLimit(`track:${requestAddress(request)}`, 10, 60_000))) return NextResponse.json({ error: "Please wait before trying again." }, { status: 429 });
  let body;
  try { body = await request.json(); } catch { return notFound(); }
  const code = String(body?.trackingCode || "").trim().toUpperCase();
  const contact = String(body?.contact || "").trim().toLowerCase();
  if (!/^EMV-\d{4}-[A-F0-9]{12}$/.test(code) || !contact || contact.length > 200) return notFound();
  await connectDB();
  const application = await Application.findOne({ trackingCode: code, $or: [{ "applicant.phone": contact }, { "applicant.email": contact }] }).select("productId service.name trackingCode stage history createdAt").lean();
  if (!application) return notFound();
  const config = await ServiceConfig.findOne({ productId: application.productId }).select("tracking.enabled tracking.stages").lean();
  if (!config?.tracking?.enabled) return notFound();
  const locale = ["en", "ar", "bn", "hi", "id"].includes(body?.locale) ? body.locale : "en";
  const visibleStages = new Map((config?.tracking?.stages || []).filter((stage) => stage.visibleToCustomer).map((stage) => [stage.key, stage.name?.[locale] || stage.name?.en || stage.key]));
  const timeline = (application.history || []).filter((item) => visibleStages.has(item.stage)).map(({ stage, changedAt, customerNote }) => ({ stage: visibleStages.get(stage), changedAt, note: customerNote }));
  return NextResponse.json({ application: { service: application.service.name, trackingCode: application.trackingCode, currentStage: visibleStages.get(application.stage) || timeline.at(-1)?.stage || "", createdAt: application.createdAt, timeline } });
}

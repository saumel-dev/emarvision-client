import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";

function escapeRegex(value) { return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

export async function GET(request) {
  const { error } = await requireAdmin(); if (error) return error;
  const params = new URL(request.url).searchParams;
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(100000, requestedPage) : 1;
  const limit = 25;
  const service = String(params.get("service") || "").slice(0, 80);
  const stage = String(params.get("stage") || "").slice(0, 80);
  const payment = String(params.get("payment") || "").slice(0, 30);
  const search = String(params.get("q") || "").trim().slice(0, 200);
  const query = {};
  if (service) query.productId = service;
  if (stage) query.stage = stage;
  if (payment) query["payment.status"] = payment;
  if (search) {
    const expression = new RegExp(escapeRegex(search), "i");
    query.$or = [{ trackingCode: expression }, { "applicant.name": expression }, { "applicant.phone": expression }, { "applicant.email": expression }];
  }
  try {
  await connectDB();
  const [applications, total, services, stages] = await Promise.all([
    Application.find(query).select("trackingCode productId service.name applicant.name applicant.email applicant.phone stage payment.method payment.status payment.amount service.pricing.currency createdAt").sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Application.countDocuments(query),
    Product.find({ itemType: "service" }).select("productId titleEn").sort({ titleEn: 1 }).lean(),
    ServiceConfig.find({}).select("productId tracking.stages").lean(),
  ]);
  const stageOptions = stages.flatMap((item) => (item.tracking?.stages || []).map(({ key, name }) => ({ key, name: name?.en || key })));
  return NextResponse.json({ applications, total, page, pages: Math.max(1, Math.ceil(total / limit)), services, stages: [...new Map(stageOptions.map((stage) => [stage.key, stage])).values()] });
  } catch {
    return NextResponse.json({ error: "Could not load applications." }, { status: 500 });
  }
}

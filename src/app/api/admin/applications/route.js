import { NextResponse } from "next/server";
import { connectDB } from "@/app/lib/db";
import { requireAdmin } from "@/app/lib/requireAdmin";
import Application from "@/app/lib/models/Application";
import Product from "@/app/lib/models/Product";
import ServiceConfig from "@/app/lib/models/ServiceConfig";
import { buildApplicationFilter } from "@/app/lib/applicationFilters";

export async function GET(request) {
  const { error } = await requireAdmin(); if (error) return error;
  const params = new URL(request.url).searchParams;
  const requestedPage = Number(params.get("page") || 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(100000, requestedPage) : 1;
  const limit = 25;
  const query = buildApplicationFilter(params);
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

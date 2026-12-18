import { NextResponse } from "next/server";
import { getCompany } from "@/app/lib/company";

export async function GET() {
  const company = await getCompany();
  return NextResponse.json({ phone: company.phone || "", supportEmail: company.supportEmail || "", whatsapp: company.whatsapp || "", xUrl: company.xUrl || "", facebookUrl: company.facebookUrl || "", crNumber: company.crNumber || "", vatNumber: company.vatNumber || "" }, { headers: { "Cache-Control": "no-store" } });
}

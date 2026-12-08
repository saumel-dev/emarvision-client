import { ensurePolicies, serializePolicy } from "@/app/lib/policies";
import { NextResponse } from "next/server";

export async function GET() {
  const policies = await ensurePolicies();
  return NextResponse.json(policies.map(serializePolicy), { headers: { "Cache-Control": "no-store" } });
}

import { headers } from "next/headers";
import { auth, connectAuthDB } from "@/app/lib/auth";
import { NextResponse } from "next/server";

export async function requireAdmin() {
  await connectAuthDB();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== "admin" || session.user.banned === true) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

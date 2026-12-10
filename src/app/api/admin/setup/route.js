import { auth } from "@/app/lib/auth";
import { NextResponse } from "next/server";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

// One-time endpoint to create the first admin account.
// Protected by ADMIN_SETUP_SECRET env variable.
// Call: POST /api/admin/setup  { email, password, name, secret }
export async function POST(request) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await rateLimit(`admin-setup:${requestAddress(request)}`, 3, 60_000))) return NextResponse.json({ error: "Please wait before trying setup again." }, { status: 429 });
  const { email, password, name, secret } = await request.json();

  if (!process.env.ADMIN_SETUP_SECRET || secret !== process.env.ADMIN_SETUP_SECRET) {
    return NextResponse.json({ error: "Invalid setup secret" }, { status: 403 });
  }

  if (!email || !password || !name) {
    return NextResponse.json({ error: "email, password, and name are required" }, { status: 400 });
  }

  try {
    const result = await auth.api.createUser({
      body: { email, password, name, role: "admin" },
    });

    if (result?.error) {
      return NextResponse.json({ error: result.error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    const msg = err?.message ?? String(err);
    if (msg.toLowerCase().includes("exist") || msg.toLowerCase().includes("duplicate") || msg.toLowerCase().includes("unique")) {
      return NextResponse.json({ error: "User already exists" }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

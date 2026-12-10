import { connectDB } from "@/app/lib/db";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

// Temporary: deletes the admin user so setup can be called again with a new password.
// Protected by ADMIN_SETUP_SECRET.
export async function POST(request) {
  if (process.env.NODE_ENV === "production") return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!(await rateLimit(`admin-reset:${requestAddress(request)}`, 3, 60_000))) return NextResponse.json({ error: "Please wait before trying reset again." }, { status: 429 });
  const { secret } = await request.json();

  if (!process.env.ADMIN_SETUP_SECRET || secret !== process.env.ADMIN_SETUP_SECRET) {
    return NextResponse.json({ error: "Invalid secret" }, { status: 403 });
  }

  await connectDB();
  const db = mongoose.connection.db;

  // better-auth stores users in the "user" collection
  const result = await db.collection("user").deleteOne({ email: "admin@emarvision.com" });
  // Also remove sessions for this user
  await db.collection("session").deleteMany({});

  return NextResponse.json({ deleted: result.deletedCount });
}

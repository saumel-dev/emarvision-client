import { headers } from "next/headers";
import { auth, authDB, connectAuthDB } from "@/app/lib/auth";
import { NextResponse } from "next/server";

export async function requireOwner() {
  await connectAuthDB();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const user = await authDB.collection("user").findOne({ _id: session.user.id }, { projection: { isOwner: 1, banned: 1 } });
  if (user?.isOwner !== true || user.banned === true) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

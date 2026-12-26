import { headers } from "next/headers";
import { auth, authDB, connectAuthDB } from "@/app/lib/auth";
import { NextResponse } from "next/server";
import { findStoredUser } from "@/app/lib/ownerUserLookup";

export async function requireAdmin() {
  await connectAuthDB();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  if (session.user.role !== "admin" || session.user.banned === true) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  const storedUser = await findStoredUser(authDB.collection("user"), session.user.id);
  if (storedUser?.mustChangePassword === true && storedUser.isOwner !== true) {
    return {
      error: NextResponse.json({ error: "Password change required.", code: "PASSWORD_CHANGE_REQUIRED" }, { status: 403 }),
      passwordChangeRequired: true,
    };
  }
  return { session };
}

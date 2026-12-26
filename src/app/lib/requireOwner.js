import { headers } from "next/headers";
import { auth, authDB, connectAuthDB } from "@/app/lib/auth";
import { NextResponse } from "next/server";
import { findOwnerUser } from "@/app/lib/ownerUserLookup";

export async function isStoredOwner(userId) {
  const user = await findOwnerUser(authDB.collection("user"), userId);
  return user?.isOwner === true;
}

export async function requireOwner() {
  await connectAuthDB();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  const user = await findOwnerUser(authDB.collection("user"), session.user.id);
  if (user?.isOwner !== true || user.banned === true) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }
  return { session };
}

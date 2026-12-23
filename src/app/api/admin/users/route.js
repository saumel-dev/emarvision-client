import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, authDB } from "@/app/lib/auth";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { createAdminUserManagement } from "@/app/lib/adminUserManagement";
import { scheduleAuditLog } from "@/app/lib/auditLog";

export const maxDuration = 20;

function manager() {
  return createAdminUserManagement({
    collection: authDB.collection("user"),
    lockCollection: authDB.collection("admin-control-lock"),
    banUser: (input) => auth.api.banUser(input),
    unbanUser: (input) => auth.api.unbanUser(input),
  });
}

export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  try {
    return NextResponse.json(await manager().list());
  } catch {
    return NextResponse.json({ error: "Could not load admin users." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { error, session } = await requireAdmin();
  if (error) return error;
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body.userId !== "string" || !body.userId.trim() || !["activate", "deactivate"].includes(body.action)) {
    return NextResponse.json({ error: "A valid userId and action are required." }, { status: 400 });
  }

  try {
    const requestHeaders = new Headers(await headers());
    const users = manager();
    if (body.action === "deactivate") {
      await users.deactivate({ userId: body.userId, actorId: session.user.id, headers: requestHeaders });
    } else {
      await users.activate({ userId: body.userId, headers: requestHeaders });
    }
    scheduleAuditLog({ actorId: String(session.user.id), action: body.action === "deactivate" ? "admin_deactivated" : "admin_activated", resourceType: "admin_user", recordId: body.userId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const statusByCode = {
      CANNOT_DISABLE_SELF: 400,
      LAST_ACTIVE_ADMIN: 409,
      ADMIN_NOT_FOUND: 404,
      ADMIN_LOCK_TIMEOUT: 503,
    };
    const status = statusByCode[error?.message] ?? 500;
    const messages = {
      CANNOT_DISABLE_SELF: "You cannot disable your own admin account.",
      LAST_ACTIVE_ADMIN: "The last active admin cannot be disabled.",
      ADMIN_NOT_FOUND: "Admin user not found.",
      ADMIN_LOCK_TIMEOUT: "Another admin update is in progress. Please try again.",
    };
    return NextResponse.json({ error: messages[error?.message] ?? "Could not update admin user." }, { status });
  }
}

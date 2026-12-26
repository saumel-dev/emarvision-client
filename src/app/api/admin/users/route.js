import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth, authDB } from "@/app/lib/auth";
import { requireAdmin } from "@/app/lib/requireAdmin";
import { requireOwner, isStoredOwner } from "@/app/lib/requireOwner";
import { createAdminUserManagement } from "@/app/lib/adminUserManagement";
import { scheduleAuditLog } from "@/app/lib/auditLog";
import { parseMongoUserId } from "@/app/lib/ownerUserLookup";

export const maxDuration = 20;

function manager() {
  return createAdminUserManagement({
    collection: authDB.collection("user"),
    lockCollection: authDB.collection("admin-control-lock"),
    sessionCollection: authDB.collection("session"),
    accountCollection: authDB.collection("account"),
    banUser: (input) => auth.api.banUser(input),
    unbanUser: (input) => auth.api.unbanUser(input),
  });
}

export async function GET() {
  const { error, session } = await requireAdmin();
  if (error) return error;
  try {
    return NextResponse.json({ users: await manager().list(), isOwner: await isStoredOwner(session.user.id) });
  } catch {
    return NextResponse.json({ error: "Could not load admin users." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { error, session } = await requireOwner();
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
      CANNOT_DISABLE_OWNER: 403,
      LAST_ACTIVE_ADMIN: 409,
      ADMIN_NOT_FOUND: 404,
      ADMIN_LOCK_TIMEOUT: 503,
    };
    const status = statusByCode[error?.message] ?? 500;
    const messages = {
      CANNOT_DISABLE_SELF: "You cannot disable your own admin account.",
      CANNOT_DISABLE_OWNER: "The owner account cannot be deactivated.",
      LAST_ACTIVE_ADMIN: "The last active admin cannot be disabled.",
      ADMIN_NOT_FOUND: "Admin user not found.",
      ADMIN_LOCK_TIMEOUT: "Another admin update is in progress. Please try again.",
    };
    return NextResponse.json({ error: messages[error?.message] ?? "Could not update admin user." }, { status });
  }
}

export async function DELETE(request) {
  const { error, session } = await requireOwner();
  if (error) return error;
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  if (typeof body?.userId !== "string" || !body.userId.trim()) return NextResponse.json({ error: "A valid userId is required." }, { status: 400 });
  try {
    await manager().remove({ userId: body.userId, actorId: session.user.id, headers: new Headers(await headers()) });
    scheduleAuditLog({ actorId: String(session.user.id), action: "admin_removed", resourceType: "admin_user", recordId: body.userId });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("admin_remove_failed", "remove", String(error?.code || error?.message || "UNKNOWN").replace(/[^A-Z0-9_]/gi, "").slice(0, 64));
    const status = { CANNOT_REMOVE_SELF: 400, CANNOT_REMOVE_OWNER: 403, LAST_ACTIVE_ADMIN: 409, ADMIN_NOT_FOUND: 404, ADMIN_LOCK_TIMEOUT: 503 }[error?.message] ?? 500;
    return NextResponse.json({ error: error?.message || "Could not remove admin user." }, { status });
  }
}

export async function POST(request) {
  const { error, session } = await requireOwner();
  if (error) return error;
  let body;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
    return NextResponse.json({ error: "Enter a name, valid email, and temporary password of at least 8 characters." }, { status: 400 });
  }
  try {
    // requireOwner has already authorized this request from the stored user row.
    // Keep this Better Auth call server-internal: forwarding the session headers
    // applies Better Auth role permissions, which do not know our isOwner field.
    const created = await auth.api.createUser({ body: { name, email, password, role: "admin", data: { isOwner: false, mustChangePassword: true } } });
    const userId = String(created.user.id);
    const objectId = parseMongoUserId(userId);
    if (!objectId) throw new Error("Could not create admin user.");
    await authDB.collection("user").updateOne(
      { _id: objectId, role: "admin", isOwner: { $ne: true } },
      { $set: { mustChangePassword: true } },
    );
    scheduleAuditLog({ actorId: String(session.user.id), action: "admin_created", resourceType: "admin_user", recordId: userId });
    return NextResponse.json({ id: userId, name, email }, { status: 201 });
  } catch (error) {
    const duplicate = error?.code === "USER_ALREADY_EXISTS" || /already exists|duplicate/i.test(error?.message ?? "");
    return NextResponse.json({ error: duplicate ? "An account with this email already exists." : "Could not create admin user." }, { status: duplicate ? 409 : 500 });
  }
}

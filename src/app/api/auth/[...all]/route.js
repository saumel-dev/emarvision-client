import { auth, authDB, connectAuthDB } from "@/app/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";
import { findStoredUser, parseMongoUserId } from "@/app/lib/ownerUserLookup";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

function isAdminPluginRequest(request) {
  try {
    const pathname = new URL(request.url).pathname;
    let decoded = pathname;
    for (let i = 0; i < 3; i += 1) {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
    return /^\/api\/auth\/admin(?:\/|$)/i.test(decoded.replace(/\/+$/, "/"));
  } catch {
    return true;
  }
}

function blockedAdminPluginResponse() {
  return Response.json({ error: "Admin auth endpoints are not available over HTTP." }, { status: 403 });
}

function normalizedAuthPath(request) {
  let pathname = new URL(request.url).pathname;
  for (let i = 0; i < 3; i += 1) {
    const decoded = decodeURIComponent(pathname);
    if (decoded === pathname) break;
    pathname = decoded;
  }
  return pathname.replace(/\/+$/, "").replace(/\/{2,}/g, "/").toLowerCase();
}

async function currentAuthUser(request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) return null;
  const storedUser = await findStoredUser(authDB.collection("user"), session.user.id);
  return { session, storedUser };
}

function passwordChangeRequired(current) {
  return current?.storedUser?.role === "admin" && current.storedUser.isOwner !== true && current.storedUser.mustChangePassword === true;
}

function passwordChangeBlockedResponse() {
  return Response.json({ error: "Password change required.", code: "PASSWORD_CHANGE_REQUIRED" }, { status: 403 });
}

async function clearPasswordChangeFlag(current) {
  const objectId = parseMongoUserId(current?.session?.user?.id);
  if (!objectId) return;
  await authDB.collection("user").updateOne(
    { _id: objectId, role: "admin", isOwner: { $ne: true }, mustChangePassword: true },
    { $set: { mustChangePassword: false } },
  );
}

async function handlePost(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  const path = normalizedAuthPath(request);
  if (path === "/api/auth/sign-out") {
    await connectAuthDB();
    return handlers.POST(request);
  }
  if (path === "/api/auth/change-password") {
    let body;
    try { body = await request.json(); } catch {
      return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
    }
    if (typeof body?.currentPassword !== "string" || typeof body?.newPassword !== "string") {
      return Response.json({ error: "Current and new passwords are required." }, { status: 400 });
    }
    if (body.newPassword === body.currentPassword) {
      return Response.json({ error: "New password must be different from the current password." }, { status: 400 });
    }
    const securedHeaders = new Headers(request.headers);
    securedHeaders.delete("content-length");
    securedHeaders.delete("transfer-encoding");
    securedHeaders.set("content-type", "application/json");
    const securedUrl = new URL(request.url);
    securedUrl.pathname = "/api/auth/change-password";
    const securedRequest = new Request(securedUrl, {
      method: "POST",
      headers: securedHeaders,
      body: JSON.stringify({ ...body, revokeOtherSessions: true }),
    });
    await connectAuthDB();
    const current = await currentAuthUser(securedRequest);
    const response = await handlers.POST(securedRequest);
    if (response.ok) await clearPasswordChangeFlag(current);
    return response;
  }
  await connectAuthDB();
  if (path === "/api/auth/sign-in/email" && !(await rateLimit(`login:${requestAddress(request)}`, 8, 60_000))) {
    return new Response(JSON.stringify({ error: "Too many login attempts. Please wait before trying again." }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  const current = await currentAuthUser(request);
  if (passwordChangeRequired(current)) return passwordChangeBlockedResponse();
  return handlers.POST(request);
}

export async function POST(request) {
  return handlePost(request);
}

export async function GET(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  await connectAuthDB();
  if (passwordChangeRequired(await currentAuthUser(request))) return passwordChangeBlockedResponse();
  return handlers.GET(request);
}

async function handleOtherMethod(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  await connectAuthDB();
  if (passwordChangeRequired(await currentAuthUser(request))) return passwordChangeBlockedResponse();
  return new Response(null, { status: 405 });
}

export function PUT(request) { return handleOtherMethod(request); }
export function PATCH(request) { return handleOtherMethod(request); }
export function DELETE(request) { return handleOtherMethod(request); }
export function OPTIONS(request) { return handleOtherMethod(request); }

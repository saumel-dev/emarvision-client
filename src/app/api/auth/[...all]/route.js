import { auth, connectAuthDB } from "@/app/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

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

async function handlePost(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  const path = normalizedAuthPath(request);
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
    return handlers.POST(securedRequest);
  }
  await connectAuthDB();
  if (path === "/api/auth/sign-in/email" && !(await rateLimit(`login:${requestAddress(request)}`, 8, 60_000))) {
    return new Response(JSON.stringify({ error: "Too many login attempts. Please wait before trying again." }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  return handlers.POST(request);
}

export async function POST(request) {
  return handlePost(request);
}

export async function GET(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  await connectAuthDB();
  return handlers.GET(request);
}

export function PUT(request) { return isAdminPluginRequest(request) ? blockedAdminPluginResponse() : new Response(null, { status: 405 }); }
export function PATCH(request) { return isAdminPluginRequest(request) ? blockedAdminPluginResponse() : new Response(null, { status: 405 }); }
export function DELETE(request) { return isAdminPluginRequest(request) ? blockedAdminPluginResponse() : new Response(null, { status: 405 }); }
export function OPTIONS(request) { return isAdminPluginRequest(request) ? blockedAdminPluginResponse() : new Response(null, { status: 405 }); }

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

export async function POST(request) {
  if (isAdminPluginRequest(request)) return blockedAdminPluginResponse();
  await connectAuthDB();
  if (new URL(request.url).pathname.endsWith("/sign-in/email") && !(await rateLimit(`login:${requestAddress(request)}`, 8, 60_000))) {
    return new Response(JSON.stringify({ error: "Too many login attempts. Please wait before trying again." }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  return handlers.POST(request);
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

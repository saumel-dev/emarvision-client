import { auth, connectAuthDB } from "@/app/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { rateLimit, requestAddress } from "@/app/lib/rateLimit";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

export async function POST(request) {
  await connectAuthDB();
  if (new URL(request.url).pathname.endsWith("/sign-in/email") && !(await rateLimit(`login:${requestAddress(request)}`, 8, 60_000))) {
    return new Response(JSON.stringify({ error: "Too many login attempts. Please wait before trying again." }), { status: 429, headers: { "Content-Type": "application/json" } });
  }
  return handlers.POST(request);
}

export async function GET(request) {
  await connectAuthDB();
  return handlers.GET(request);
}

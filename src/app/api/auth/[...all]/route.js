import { auth, connectAuthDB } from "@/app/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const dynamic = "force-dynamic";

const handlers = toNextJsHandler(auth);

export async function POST(request) {
  await connectAuthDB();
  return handlers.POST(request);
}

export async function GET(request) {
  await connectAuthDB();
  return handlers.GET(request);
}

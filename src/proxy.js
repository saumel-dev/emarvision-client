import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import { routing } from "./i18n/routing";

const intlMiddleware = createIntlMiddleware(routing);

export function proxy(request) {
  const { pathname } = request.nextUrl;

  // Admin routes: bypass intl middleware entirely.
  // Auth protection is handled server-side in the protected layout.
  if (pathname.startsWith("/admin")) {
    return NextResponse.next();
  }

  // All public routes go through the i18n middleware
  return intlMiddleware(request);
}

export const config = {
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};

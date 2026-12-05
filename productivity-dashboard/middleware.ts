import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, authEnabled, expectedToken, safeEqual } from "@/lib/auth";

export async function middleware(req: NextRequest) {
  if (!authEnabled()) return NextResponse.next();
  const token = req.cookies.get(SESSION_COOKIE)?.value ?? "";
  if (token && safeEqual(token, await expectedToken())) return NextResponse.next();

  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except the login page and static assets.
  matcher: ["/((?!login|api/cron|_next/static|_next/image|favicon.ico).*)"],
};

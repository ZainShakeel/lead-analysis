import { NextRequest, NextResponse } from "next/server";
import { getUserForToken, SESSION_COOKIE } from "@/lib/auth";

// Prisma needs the Node.js runtime, not the default Edge runtime.
export const runtime = "nodejs";

export const config = {
  matcher: [
    // Protect everything except the login page, auth API routes, and
    // Next.js internals/static assets.
    "/((?!login|api/auth|_next/static|_next/image|favicon.ico).*)",
  ],
};

export async function middleware(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const user = await getUserForToken(token);

  if (!user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", req.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

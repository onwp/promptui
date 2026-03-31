import { NextResponse, type NextRequest } from "next/server";

const protectedRoutes = ["/account", "/saved"];
const authRoutes = ["/auth/login", "/auth/signup"];

// API routes that require authentication (cookie-presence check for early rejection)
const protectedApiPrefixes = ["/api/checkout", "/api/billing-portal", "/api/prompts"];
// Webhook routes are excluded — they use signature verification, not session auth
// /api/auth is excluded — it handles its own auth flow via better-auth

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Cookie-presence check only — middleware runs on the edge and cannot call the DB
  // to verify session validity. Real auth is enforced by getUser() in server components
  // and server actions. This is a UX optimization to redirect early, not a security gate.
  const sessionToken = request.cookies.get("better-auth.session_token")?.value;
  const isAuthenticated = !!sessionToken;

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && authRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  // Redirect unauthenticated users to login (page routes)
  if (!isAuthenticated && protectedRoutes.some((route) => pathname.startsWith(route))) {
    const loginUrl = new URL("/auth/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Reject unauthenticated requests to protected API routes (401 instead of redirect)
  if (!isAuthenticated && protectedApiPrefixes.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Authentication required" } },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all routes except static files, but INCLUDE /api routes for auth checks
    "/((?!_next/static|_next/image|favicon.ico|images|.*\\..*$).*)",
  ],
};

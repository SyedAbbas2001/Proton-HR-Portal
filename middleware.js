import { NextResponse } from "next/server";
import { verifyToken, COOKIE_NAME } from "@/lib/auth";

// Open without logging in
const PUBLIC_PATHS = ["/login", "/api/login"];

// The only places a user who still MUST change their password may visit
const ALLOWED_WHILE_MUST_CHANGE = ["/change-password", "/api/account/password", "/api/account/me", "/api/logout"];

// Runs before every request. Without a valid login cookie, nobody gets in.
// (This is the first gate. API routes also re-check the user in the database, see lib/session.js.)
export async function middleware(req) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const token = req.cookies.get(COOKIE_NAME)?.value;
  const session = token ? await verifyToken(token) : null;

  if (!session) {
    // APIs get a JSON error, pages get redirected to /login
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Logged in, but still using the temporary password: keep them on the change-password page
  if (session.mcp && !ALLOWED_WHILE_MUST_CHANGE.includes(pathname)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "You must change your password first", code: "PASSWORD_CHANGE_REQUIRED" },
        { status: 403 }
      );
    }
    const url = req.nextUrl.clone();
    url.pathname = "/change-password";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};

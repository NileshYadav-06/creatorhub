import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

// Redirects based on the session cookie. The real login check happens in the backend.
export function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const hasCookie = request.cookies.has(SESSION_COOKIE);

  if (pathname === "/") {
    return hasCookie ? NextResponse.redirect(new URL("/home", request.url)) : NextResponse.next();
  }

  if (!hasCookie) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname + search);
    return NextResponse.redirect(loginUrl);
  }
  return NextResponse.next();
}

// The landing page, and every page in the folder app/(app)/(private)
export const config = {
  matcher: ["/", "/home/:path*", "/following/:path*", "/messages/:path*", "/notifications/:path*", "/bookmarks/:path*", "/settings/:path*", "/create", "/post/:postId/edit", "/communities/new", "/communities/:slug/requests", "/communities/:slug/settings"],
};

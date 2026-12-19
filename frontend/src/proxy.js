import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

// Next.js runs this before the pages in "matcher" below.
//
// It only makes things comfortable: visitors go straight to the login page, and
// people who are logged in skip the landing page. It sees that there is a cookie,
// but not whether it is valid. The real check always happens in Express.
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

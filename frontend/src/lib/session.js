// Same name as in backend/src/lib/sessionCookie.js
export const SESSION_COOKIE = "creatorhub_session";

// Where to go after the login. "next" comes from the address bar, so anybody
// could write https://evil.example in it. Only pages of our own app are allowed.
export function getSafeNextPath(next) {
  const ownOrigin = "http://our-app";
  if (typeof next !== "string" || !next.startsWith("/") || !URL.canParse(next, ownOrigin)) {
    return "/home";
  }
  const url = new URL(next, ownOrigin);
  return url.origin === ownOrigin ? url.pathname + url.search : "/home";
}

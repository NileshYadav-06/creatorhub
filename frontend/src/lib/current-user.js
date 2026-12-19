import { cookies } from "next/headers";
import { cache } from "react";
import { fetchFromApi } from "./server-api";
import { SESSION_COOKIE } from "./session";

// Returns the logged-in user or null. cache() avoids a second request on the same page.
export const getCurrentUser = cache(async () => {
  const hasCookie = (await cookies()).has(SESSION_COOKIE);
  return hasCookie ? fetchFromApi("/auth/me") : null;
});

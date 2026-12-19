import { cookies } from "next/headers";
import { cache } from "react";
import { fetchFromApi } from "./server-api";
import { SESSION_COOKIE } from "./session";

// For server components: who is logged in? Returns null for visitors.
// cache() remembers the answer while one page is created, so several components
// can call this without several requests. It is never shared between people.
export const getCurrentUser = cache(async () => {
  const hasCookie = (await cookies()).has(SESSION_COOKIE);
  return hasCookie ? fetchFromApi("/auth/me") : null;
});

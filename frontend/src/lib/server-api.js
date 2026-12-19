import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./session";

const backendUrl = process.env.BACKEND_URL || "http://localhost:4100";

// For server components: loads something from Express for the person who opened
// the page. Returns null when it doesn't exist or this person may not see it.
// Nothing is cached, or one person could get the answer of another one.
export async function fetchFromApi(path) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  const response = await fetch(`${backendUrl}/api/v1${path}`, {
    headers: token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {},
    cache: "no-store",
  });
  if (response.status === 401 || response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} for ${path}`);
  }
  return response.json();
}

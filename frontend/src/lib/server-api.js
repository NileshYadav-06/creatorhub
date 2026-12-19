import { cookies } from "next/headers";
import { SESSION_COOKIE } from "./session";

const backendUrl = process.env.BACKEND_URL || "http://localhost:4100";

// Loads data in server components. Returns null if it is not found or not allowed.
export async function fetchFromApi(path) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;

  const response = await fetch(`${backendUrl}/api/v1${path}`, {
    headers: token ? { Cookie: `${SESSION_COOKIE}=${token}` } : {},
    cache: "no-store",
  });
  if ([401, 403, 404].includes(response.status)) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`The API answered ${response.status} for ${path}`);
  }
  return response.json();
}

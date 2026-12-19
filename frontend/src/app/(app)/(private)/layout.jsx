import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";

// For pages that need a login. proxy.js already stopped visitors without a
// cookie, so whoever gets here without a user has an old or invalid one.
export default async function PrivateLayout({ children }) {
  if (!(await getCurrentUser())) {
    redirect("/login?expired=1");
  }
  return children;
}

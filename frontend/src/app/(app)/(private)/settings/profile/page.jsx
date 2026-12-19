import { redirect } from "next/navigation";
import ProfileForm from "@/components/settings/ProfileForm";
import { getCurrentUser } from "@/lib/current-user";

export const metadata = { title: "Profile settings" };

export default async function ProfileSettingsPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?expired=1");
  }
  return <ProfileForm user={user} />;
}

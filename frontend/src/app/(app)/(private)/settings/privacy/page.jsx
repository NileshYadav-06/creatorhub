import { redirect } from "next/navigation";
import PeopleList from "@/components/profile/PeopleList";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Privacy settings" };

export default async function PrivacySettingsPage() {
  const firstPage = await fetchFromApi("/users/me/blocks");
  if (!firstPage) {
    redirect("/login?expired=1");
  }

  return (
    <section aria-labelledby="blocked">
      <h2 id="blocked" className="text-[1.375rem] font-semibold">
        Blocked people
      </h2>
      <p className="mt-2 text-muted">You don&apos;t see each other&apos;s profiles and posts. They aren&apos;t told about it.</p>
      <PeopleList
        apiPath="/users/me/blocks"
        firstPage={firstPage}
        isBlockList
        emptyTitle="You haven't blocked anyone"
        emptyText="To block someone, open their profile and choose the button with three dots."
      />
    </section>
  );
}

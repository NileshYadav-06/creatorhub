import { notFound } from "next/navigation";
import CommunityDangerZone from "@/components/communities/CommunityDangerZone";
import CommunityForm from "@/components/communities/CommunityForm";
import CommunityHeader from "@/components/communities/CommunityHeader";
import { getCommunity, isOwner } from "@/lib/community-data";

export const metadata = { title: "Community settings" };

export default async function CommunitySettingsPage({ params }) {
  const community = await getCommunity((await params).slug);
  if (!isOwner(community)) {
    notFound();
  }

  return (
    <>
      <CommunityHeader community={community} isLoggedIn />
      <section aria-labelledby="settings">
        <h2 id="settings" className="mb-6 text-[1.375rem] font-semibold">
          Settings
        </h2>
        {community.status === "archived" ? (
          <p className="text-muted">This community is archived. Reopen it to change its settings.</p>
        ) : (
          <CommunityForm community={community} />
        )}
      </section>
      <CommunityDangerZone slug={community.slug} name={community.name} isArchived={community.status === "archived"} />
    </>
  );
}

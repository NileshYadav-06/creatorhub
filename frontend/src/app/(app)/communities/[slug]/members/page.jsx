import MemberList from "@/components/communities/MemberList";
import EmptyState from "@/components/ui/EmptyState";
import { getCommunity, getCommunityPath, isOwner } from "@/lib/community-data";
import { fetchFromApi } from "@/lib/server-api";

export async function generateMetadata({ params }) {
  return { title: `Members of ${(await getCommunity((await params).slug)).name}` };
}

export default async function MembersPage({ params }) {
  const { slug } = await params;
  const community = await getCommunity(slug);
  if (!community.canSeeInside) {
    return <EmptyState title="The members are private" text="Only members can see who is in this community." />;
  }

  const firstPage = await fetchFromApi(`${getCommunityPath(slug)}/members`);
  return (
    <section aria-labelledby="members">
      <h2 id="members" className="text-[1.375rem] font-semibold">
        Members
      </h2>
      <MemberList
        slug={community.slug}
        firstPage={firstPage}
        canChooseModerators={isOwner(community) && community.status === "active"}
      />
    </section>
  );
}

import { notFound } from "next/navigation";
import CommunityHeader from "@/components/communities/CommunityHeader";
import RequestList from "@/components/communities/RequestList";
import { canModerate, getCommunity, getCommunityPath } from "@/lib/community-data";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Requests to join" };

export default async function RequestsPage({ params }) {
  const { slug } = await params;
  const community = await getCommunity(slug);
  if (!canModerate(community)) {
    notFound();
  }

  const firstPage = await fetchFromApi(`${getCommunityPath(slug)}/requests`);
  return (
    <>
      <CommunityHeader community={community} isLoggedIn />
      <section aria-labelledby="requests">
        <h2 id="requests" className="text-[1.375rem] font-semibold">
          Requests to join
        </h2>
        <RequestList slug={community.slug} firstPage={firstPage} />
      </section>
    </>
  );
}

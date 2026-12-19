import { notFound } from "next/navigation";
import { cache } from "react";
import CommunityList from "@/components/communities/CommunityList";
import ProfileHeader from "@/components/profile/ProfileHeader";
import UnblockButton from "@/components/profile/UnblockButton";
import EmptyState from "@/components/ui/EmptyState";
import { fetchFromApi } from "@/lib/server-api";

// The page and its title both need the profile, but one request is enough
const getProfile = cache((username) => fetchFromApi(`/users/${encodeURIComponent(username)}`));

export async function generateMetadata({ params }) {
  const profile = await getProfile((await params).username);
  if (!profile) {
    return { title: "Profile not available" };
  }
  return { title: `${profile.displayName} (@${profile.username})`, description: profile.bio || undefined };
}

export default async function ProfilePage({ params }) {
  const profile = await getProfile((await params).username);
  if (!profile) {
    notFound();
  }

  if (profile.isBlocked) {
    return (
      <EmptyState
        headingLevel="h1"
        title={`You blocked ${profile.displayName}`}
        text="You don't see each other's profiles and posts."
        action={<UnblockButton username={profile.username} displayName={profile.displayName} />}
      />
    );
  }

  const communitiesPath = `/users/${profile.username}/communities?limit=5`;
  const communities = await fetchFromApi(communitiesPath);

  return (
    <>
      <ProfileHeader profile={profile} />
      {communities?.items.length > 0 && (
        <section aria-labelledby="communities" className="mt-8 border-t border-line pt-8">
          <h2 id="communities" className="mb-5 text-[1.375rem] font-semibold">
            Communities
          </h2>
          <CommunityList apiPath={communitiesPath} firstPage={communities} />
        </section>
      )}
      <section aria-labelledby="posts" className="mt-8 border-t border-line pt-8">
        <h2 id="posts" className="text-[1.375rem] font-semibold">
          Posts
        </h2>
        <p className="mt-2 text-muted">Posting isn&apos;t built yet. Posts will appear here.</p>
      </section>
    </>
  );
}

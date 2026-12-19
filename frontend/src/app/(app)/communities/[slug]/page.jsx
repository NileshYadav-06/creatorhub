import EmptyState from "@/components/ui/EmptyState";
import { getCommunity } from "@/lib/community-data";

export async function generateMetadata({ params }) {
  const { name, description } = await getCommunity((await params).slug);
  return { title: name, description };
}

export default async function CommunityPage({ params }) {
  const community = await getCommunity((await params).slug);

  if (!community.canSeeInside) {
    if (community.membership?.status === "banned") {
      return <EmptyState title="You are banned from this community" text="You can't see its posts or members." />;
    }
    const text =
      community.membership?.status === "pending"
        ? "Only members see its posts. You have asked to join, and a moderator will decide."
        : "Only members see its posts. Ask to join, and a moderator will decide.";
    return <EmptyState title="This community is private" text={text} />;
  }
  return <EmptyState title="No posts yet" text="Posting isn't built yet. Posts will appear here." />;
}

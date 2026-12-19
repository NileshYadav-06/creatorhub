import SortTabs, { readSort } from "@/components/feed/SortTabs";
import PostList from "@/components/posts/PostList";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { getCommunity, getCommunityPath } from "@/lib/community-data";
import { fetchFromApi } from "@/lib/server-api";

export async function generateMetadata({ params }) {
  const { name, description } = await getCommunity((await params).slug);
  return { title: name, description };
}

export default async function CommunityPage({ params, searchParams }) {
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

  const { slug, status, membership } = community;
  const sort = readSort(await searchParams, "latest");
  const apiPath = `${getCommunityPath(slug)}/posts?sort=${sort}`;
  const firstPage = await fetchFromApi(apiPath);
  const canWrite = membership?.status === "active" && status === "active";

  return (
    <section aria-labelledby="posts">
      <div className="mb-5 flex min-h-11 items-center justify-between gap-3">
        <h2 id="posts" className="text-[1.375rem] font-semibold">
          Posts
        </h2>
        {canWrite && <Button href={`/create?community=${slug}`}>New post</Button>}
      </div>
      {community.postCount > 1 && (
        <div className="-mt-2 mb-5">
          <SortTabs path={`/communities/${slug}`} sort={sort} />
        </div>
      )}
      <PostList key={apiPath} apiPath={apiPath} firstPage={firstPage} hideCommunity isAutomatic>
        <EmptyState
          headingLevel="h3"
          title="No posts yet"
          text={canWrite ? "Write the first one." : "When members publish something, it appears here."}
        />
      </PostList>
    </section>
  );
}

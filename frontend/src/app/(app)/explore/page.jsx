import Feed from "@/components/feed/Feed";
import SortTabs, { readSort } from "@/components/feed/SortTabs";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = { title: "Explore" };

export default async function ExplorePage({ searchParams }) {
  const sort = readSort(await searchParams, "popular");

  return (
    <>
      <h1 className="text-[1.75rem] font-bold">Explore</h1>
      <p className="mt-1 text-muted">Public posts from all communities and profiles.</p>
      <div className="mb-6 mt-2 border-b border-line">
        <SortTabs path="/explore" sort={sort} />
      </div>
      <Feed name="explore" sort={sort}>
        <EmptyState
          title="There are no public posts yet"
          text="Write the first one."
          action={<Button href="/create">New post</Button>}
        />
      </Feed>
    </>
  );
}

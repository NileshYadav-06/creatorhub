import DiscoverHeader from "@/components/feed/DiscoverHeader";
import Feed from "@/components/feed/Feed";
import SortTabs, { readSort } from "@/components/feed/SortTabs";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = { title: "Explore" };

export default async function ExplorePage({ searchParams }) {
  const sort = readSort(await searchParams, "popular");

  return (
    <>
      <DiscoverHeader active="explore">
        <SortTabs path="/explore" sort={sort} />
      </DiscoverHeader>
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

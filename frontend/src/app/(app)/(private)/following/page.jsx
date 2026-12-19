import HomePage from "@/components/feed/HomePage";
import { readSort } from "@/components/feed/SortTabs";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = { title: "Following" };

export default async function Page({ searchParams }) {
  return (
    <HomePage name="following" sort={readSort(await searchParams, "latest")}>
      <EmptyState
        title="No posts from people you follow"
        text="Open the profile of someone whose posts you like, and choose Follow."
        action={<Button href="/explore">Explore posts</Button>}
      />
    </HomePage>
  );
}

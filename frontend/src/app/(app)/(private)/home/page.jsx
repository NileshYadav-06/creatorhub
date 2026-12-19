import HomePage from "@/components/feed/HomePage";
import { readSort } from "@/components/feed/SortTabs";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";

export const metadata = { title: "Home" };

export default async function Page({ searchParams }) {
  return (
    <HomePage name="home" sort={readSort(await searchParams, "latest")}>
      <EmptyState
        title="Your home is still empty"
        text="Join a community or follow someone. Their posts appear here, together with your own."
        action={
          <div className="flex flex-wrap gap-3">
            <Button href="/communities">Find a community</Button>
            <Button href="/explore" variant="secondary">
              Explore posts
            </Button>
          </div>
        }
      />
    </HomePage>
  );
}

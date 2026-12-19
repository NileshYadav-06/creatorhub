import PostList from "@/components/posts/PostList";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Saved" };

export default async function BookmarksPage() {
  const firstPage = await fetchFromApi("/bookmarks");

  return (
    <>
      <h1 className="text-[1.75rem] font-bold">Saved</h1>
      <p className="mb-6 mt-1 text-muted">Only you can see this list. Posts that were deleted disappear from it.</p>
      <PostList apiPath="/bookmarks" firstPage={firstPage ?? { items: [], nextCursor: null }} isAutomatic>
        <EmptyState
          title="You haven't saved any posts yet"
          text="Use the bookmark below a post to keep it here."
          action={<Button href="/explore">Explore posts</Button>}
        />
      </PostList>
    </>
  );
}

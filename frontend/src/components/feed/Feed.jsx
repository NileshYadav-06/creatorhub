import PostList from "@/components/posts/PostList";
import { fetchFromApi } from "@/lib/server-api";

// One feed: "home", "following" or "explore". "children" is shown when it is empty.
export default async function Feed({ name, sort, children }) {
  const apiPath = `/posts/feed/${name}?sort=${sort}`;
  const firstPage = await fetchFromApi(apiPath);
  return (
    // "key": another sorting starts with a new list
    <PostList key={apiPath} apiPath={apiPath} firstPage={firstPage ?? { items: [], nextCursor: null }} isAutomatic>
      {children}
    </PostList>
  );
}

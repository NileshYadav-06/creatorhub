import Link from "next/link";
import CommunityList from "@/components/communities/CommunityList";
import PostList from "@/components/posts/PostList";
import PeopleList from "@/components/profile/PeopleList";
import { fetchFromApi } from "@/lib/server-api";

const titles = { users: "People", communities: "Communities", posts: "Posts" };
const PREVIEW_SIZE = 3;

// Results of one type. A preview shows only the first ones and a link to all.
export default async function SearchResults({ q, type, sort = "popular", isPreview = false }) {
  const query = new URLSearchParams({ q, type, sort });
  if (isPreview) {
    query.set("limit", PREVIEW_SIZE);
  }
  const apiPath = `/search?${query}`;
  const result = (await fetchFromApi(apiPath)) ?? { items: [], nextCursor: null };
  const firstPage = isPreview ? { ...result, nextCursor: null } : result;
  const isEmpty = result.items.length === 0;

  return (
    <section aria-labelledby={`results-${type}`}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 id={`results-${type}`} className="text-[1.375rem] font-semibold">
          {titles[type]}
        </h2>
        {isPreview && result.nextCursor && (
          <Link href={`/search?${new URLSearchParams({ q, type })}`} className="text-primary underline">
            Show all
          </Link>
        )}
      </div>
      {isEmpty && <p className="text-muted">Nothing found.</p>}
      {!isEmpty && type === "users" && <PeopleList key={apiPath} apiPath={apiPath} firstPage={firstPage} />}
      {!isEmpty && type === "communities" && <CommunityList key={apiPath} apiPath={apiPath} firstPage={firstPage} />}
      {!isEmpty && type === "posts" && <PostList key={apiPath} apiPath={apiPath} firstPage={firstPage} isAutomatic />}
    </section>
  );
}

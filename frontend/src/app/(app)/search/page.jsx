import SortTabs, { readSort } from "@/components/feed/SortTabs";
import SearchBox from "@/components/search/SearchBox";
import SearchResults from "@/components/search/SearchResults";
import LinkTabs from "@/components/ui/LinkTabs";

export const metadata = { title: "Search" };

const types = { all: "All", users: "People", communities: "Communities", posts: "Posts" };

export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const type = Object.hasOwn(types, params.type) ? params.type : "all";
  const sort = readSort(params, "popular");

  const tabs = Object.entries(types).map(([value, label]) => ({
    href: `/search?${new URLSearchParams({ q, type: value })}`,
    label,
    isActive: value === type,
  }));

  return (
    <>
      <h1 className="mb-4 text-[1.75rem] font-bold">Search</h1>
      <SearchBox key={q} initialText={q} />

      {q.length < 2 ? (
        <p className="mt-6 text-muted">Enter at least 2 characters.</p>
      ) : (
        <>
          <div className="mb-8 mt-4 border-b border-line">
            <LinkTabs label="Type of results" items={tabs} />
          </div>
          {type === "all" ? (
            <div className="space-y-10">
              <SearchResults q={q} type="users" isPreview />
              <SearchResults q={q} type="communities" isPreview />
              <SearchResults q={q} type="posts" isPreview />
            </div>
          ) : (
            <>
              {type === "posts" && (
                <div className="mb-4">
                  <SortTabs path="/search" params={{ q, type }} sort={sort} />
                </div>
              )}
              <SearchResults q={q} type={type} sort={sort} />
            </>
          )}
        </>
      )}
    </>
  );
}

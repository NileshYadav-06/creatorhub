import CommunityList from "@/components/communities/CommunityList";
import DiscoverHeader from "@/components/feed/DiscoverHeader";
import PostList from "@/components/posts/PostList";
import EmptyState from "@/components/ui/EmptyState";
import LinkTabs from "@/components/ui/LinkTabs";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Trending" };

export default async function TrendingPage({ searchParams }) {
  const params = await searchParams;
  const period = params.window === "week" ? "week" : "day";
  const type = params.type === "communities" ? "communities" : "posts";
  const apiPath = `/trending?type=${type}&window=${period}`;
  const result = await fetchFromApi(apiPath);

  return (
    <>
      <DiscoverHeader active="trending">
        <LinkTabs
          label="Time"
          items={[
            { href: `/trending?type=${type}&window=day`, label: "Today", isActive: period === "day" },
            { href: `/trending?type=${type}&window=week`, label: "This week", isActive: period === "week" },
          ]}
        />
      </DiscoverHeader>
      <div className="mb-6">
        <LinkTabs
          label="Type"
          items={[
            { href: `/trending?type=posts&window=${period}`, label: "Posts", isActive: type === "posts" },
            { href: `/trending?type=communities&window=${period}`, label: "Communities", isActive: type === "communities" },
          ]}
        />
        <p className="mt-2 text-sm text-muted">
          {type === "posts" ? "Posts with the most new likes and comments." : "Communities with the most new members."}
        </p>
      </div>

      {result.items.length === 0 && (
        <EmptyState title="Nothing is trending yet" text="Try a longer time, or look at all posts." />
      )}
      {result.items.length > 0 && type === "posts" && <PostList key={apiPath} apiPath={apiPath} firstPage={result} />}
      {result.items.length > 0 && type === "communities" && (
        <CommunityList key={apiPath} apiPath={apiPath} firstPage={result} />
      )}
    </>
  );
}

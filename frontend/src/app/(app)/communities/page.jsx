import Link from "next/link";
import CommunityList from "@/components/communities/CommunityList";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";
import { categories } from "@/lib/communities";
import { getCurrentUser } from "@/lib/current-user";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Communities" };

const sortOptions = { members: "Most members", newest: "Newest" };

// Anybody can write anything in the address bar, so only known values are used
function readFilters({ q, category, sort }) {
  return {
    q: typeof q === "string" ? q.trim().slice(0, 50) : "",
    category: Object.hasOwn(categories, category) ? category : "",
    sort: Object.hasOwn(sortOptions, sort) ? sort : "members",
  };
}

function createApiPath(filters) {
  const used = Object.entries(filters).filter(([, value]) => value !== "");
  return `/communities?${new URLSearchParams(used)}`;
}

export default async function CommunitiesPage({ searchParams }) {
  const filters = readFilters(await searchParams);
  const apiPath = createApiPath(filters);
  const isFiltered = filters.q !== "" || filters.category !== "";

  const user = await getCurrentUser();
  const ownPath = user && `/users/${user.username}/communities?limit=5`;
  const [directory, own] = await Promise.all([
    fetchFromApi(apiPath),
    ownPath && !isFiltered ? fetchFromApi(ownPath) : null,
  ]);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[1.75rem] font-bold">Communities</h1>
        <Button href="/communities/new" variant="secondary">
          Start a community
        </Button>
      </div>

      {own?.items.length > 0 && (
        <section aria-labelledby="own" className="mt-8 border-b border-line pb-10">
          <h2 id="own" className="mb-5 text-[1.375rem] font-semibold">
            Your communities
          </h2>
          <CommunityList apiPath={ownPath} firstPage={own} />
        </section>
      )}

      <section aria-labelledby="directory" className="mt-8">
        <h2 id="directory" className="text-[1.375rem] font-semibold">
          Find a community
        </h2>
        {/* A normal form: the filters are in the address, so a search can be shared */}
        <form action="/communities" role="search" className="mb-8 mt-4 grid items-end gap-4 sm:grid-cols-2">
          <TextField
            name="q"
            type="search"
            label="Name or topic"
            defaultValue={filters.q}
            maxLength={50}
            className="sm:col-span-2"
          />
          <SelectField
            name="category"
            label="Category"
            options={categories}
            placeholder="All categories"
            defaultValue={filters.category}
          />
          <SelectField name="sort" label="Sort by" options={sortOptions} defaultValue={filters.sort} />
          <div className="flex items-center gap-4 sm:col-span-2">
            <Button type="submit">Search</Button>
            {isFiltered && (
              <Link href="/communities" className="text-primary underline">
                Show all
              </Link>
            )}
          </div>
        </form>

        {directory.items.length === 0 ? (
          <EmptyState
            headingLevel="h3"
            title={isFiltered ? "No community matches" : "There are no communities yet"}
            text={isFiltered ? "Try a shorter word or another category, or start this community yourself." : "Be the first to start one."}
          />
        ) : (
          // "key": a new search starts with a new list
          <CommunityList key={apiPath} apiPath={apiPath} firstPage={directory} />
        )}
      </section>
    </>
  );
}

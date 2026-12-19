import SearchBox from "@/components/search/SearchBox";
import LinkTabs from "@/components/ui/LinkTabs";

// The top of /explore and /trending
export default function DiscoverHeader({ active, children }) {
  return (
    <>
      <h1 className="mb-4 text-[1.75rem] font-bold">Explore</h1>
      <SearchBox />
      <div className="mb-6 mt-4 flex flex-wrap justify-between gap-x-8 border-b border-line">
        <LinkTabs
          label="Discover"
          items={[
            { href: "/explore", label: "All posts", isActive: active === "explore" },
            { href: "/trending", label: "Trending", isActive: active === "trending" },
          ]}
        />
        {children}
      </div>
    </>
  );
}

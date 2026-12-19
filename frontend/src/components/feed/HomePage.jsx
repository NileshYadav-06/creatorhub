import LinkTabs from "@/components/ui/LinkTabs";
import Feed from "./Feed";
import SortTabs from "./SortTabs";

// The frame of /home and /following. "name" is the feed, "children" the empty state.
export default function HomePage({ name, sort, children }) {
  return (
    <>
      <h1 className="text-[1.75rem] font-bold">Home</h1>
      <div className="mb-6 mt-2 flex flex-wrap justify-between gap-x-8 border-b border-line">
        <LinkTabs
          label="Feeds"
          items={[
            { href: "/home", label: "Everything", isActive: name === "home" },
            { href: "/following", label: "Following", isActive: name === "following" },
          ]}
        />
        <SortTabs path={`/${name}`} sort={sort} />
      </div>
      <Feed name={name} sort={sort}>
        {children}
      </Feed>
    </>
  );
}

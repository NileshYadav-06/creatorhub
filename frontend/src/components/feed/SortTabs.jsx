import LinkTabs from "@/components/ui/LinkTabs";

const labels = { latest: "Latest", popular: "Popular" };

// Anybody can write anything in the address bar, so only known values are used
export function readSort({ sort }, defaultSort) {
  return Object.hasOwn(labels, sort) ? sort : defaultSort;
}

// "popular" is simple and the same for everyone: likes and comments, and how new a
// post is. So it is not called "for you" or "recommended".
export default function SortTabs({ path, params = {}, sort }) {
  const items = Object.entries(labels).map(([value, label]) => ({
    href: `${path}?${new URLSearchParams({ ...params, sort: value })}`,
    label,
    isActive: value === sort,
  }));
  return <LinkTabs label="Sort by" items={items} />;
}

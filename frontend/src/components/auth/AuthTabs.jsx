import Link from "next/link";

const pages = [
  { id: "login", href: "/login", label: "Log in" },
  { id: "register", href: "/register", label: "Create account" },
];

// The index card of the app with two tabs. They are links, because each one is
// its own page. "next" goes along, so people still get where they wanted to go.
export default function AuthTabs({ active, next, children }) {
  const query = typeof next === "string" ? `?${new URLSearchParams({ next })}` : "";

  return (
    <>
      <nav aria-label="Account" className="flex items-end gap-1 pl-3">
        {pages.map(({ id, href, label }) => {
          const isActive = id === active;
          return (
            <Link
              key={id}
              href={`${href}${query}`}
              aria-current={isActive ? "page" : undefined}
              className={`rounded-t-[10px] px-5 pt-2.5 font-display font-semibold ${
                isActive ? "bg-primary pb-4 text-on-primary" : "bg-primary-soft pb-2.5 text-primary hover:underline"
              }`}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="rounded-panel border border-t-8 border-line border-t-primary bg-surface p-5 sm:p-8">{children}</div>
    </>
  );
}

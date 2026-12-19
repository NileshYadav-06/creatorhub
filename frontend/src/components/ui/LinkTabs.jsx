import Link from "next/link";

// A few links next to each other, where one is the current one.
// "items" is a list of { href, label, isActive }.
export default function LinkTabs({ label, items }) {
  return (
    <nav aria-label={label} className="flex gap-5">
      {items.map(({ href, label: text, isActive }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive ? "page" : undefined}
          className={`flex min-h-11 items-center border-b-2 ${
            isActive ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink"
          }`}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}

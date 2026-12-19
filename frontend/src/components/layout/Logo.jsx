import Link from "next/link";

// An index card with a tab, the same shape that posts have.
// "compact" hides the name where there is only room for the sign.
export default function Logo({ compact = false }) {
  return (
    <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 rounded-control">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="size-8 shrink-0 fill-primary">
        <path d="M3 8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2h9a3 3 0 0 1 3 3v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" />
      </svg>
      <span className={`font-display text-xl font-bold ${compact ? "sr-only lg:not-sr-only" : "max-[374px]:sr-only"}`}>CreatorHub</span>
    </Link>
  );
}

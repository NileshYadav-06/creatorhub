"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// "pages" is a list of { href, label, count? }
export default function CommunityNavigation({ pages }) {
  const pathname = usePathname();
  const navRef = useRef(null);

  // On phones not all links fit. Show the one of the current page.
  useEffect(() => {
    navRef.current.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav
      ref={navRef}
      aria-label="Community"
      className="mb-8 mt-4 flex gap-5 overflow-x-auto border-b border-line [scrollbar-width:none] sm:gap-6"
    >
      {pages.map(({ href, label, count }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-2 border-b-2 -outline-offset-3 ${
              isActive ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
            {count > 0 && (
              <span className="rounded-full bg-signal px-2 text-sm font-semibold leading-6 text-canvas">{count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

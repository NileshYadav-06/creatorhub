"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const pages = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/privacy", label: "Privacy" },
];

export default function SettingsNavigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Settings" className="mb-8 mt-4 flex gap-6 border-b border-line">
      {pages.map(({ href, label }) => {
        const isActive = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={isActive ? "page" : undefined}
            className={`-mb-px flex min-h-11 items-center border-b-2 ${
              isActive ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

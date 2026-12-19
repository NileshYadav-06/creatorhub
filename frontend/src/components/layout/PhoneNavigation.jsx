"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import UnreadBadge from "@/components/messages/UnreadBadge";
import Icon from "@/components/ui/Icon";
import { getNavigationItems, isActivePage } from "@/lib/navigation";

// The bar at the bottom of the screen, easy to reach with the thumb
export default function PhoneNavigation({ user }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] sm:hidden"
    >
      {getNavigationItems(user)
        .filter((item) => item.onPhone)
        .map((item) => {
          const { href, label, icon } = item;
          const isActive = isActivePage(pathname, item);
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-14 flex-1 items-center justify-center -outline-offset-4 ${
                isActive ? "text-primary" : "text-muted"
              }`}
            >
              <span className={`rounded-full px-4 py-1.5 ${isActive ? "bg-primary-soft" : ""}`}>
                <span className="relative">
                <Icon name={icon} />
                {href === "/messages" && <UnreadBadge />}
              </span>
              </span>
            </Link>
          );
        })}
    </nav>
  );
}

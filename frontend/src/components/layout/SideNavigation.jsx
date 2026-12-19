"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Button from "@/components/ui/Button";
import UnreadBadge from "@/components/messages/UnreadBadge";
import Icon from "@/components/ui/Icon";
import { getNavigationItems, isActivePage } from "@/lib/navigation";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

// Tablets: only icons. From 1024 px: icons and names.
export default function SideNavigation({ user }) {
  const pathname = usePathname();

  return (
    <div className="sticky top-0 hidden h-dvh w-20 shrink-0 flex-col items-center overflow-y-auto border-r border-line py-5 sm:flex lg:w-60 lg:items-stretch lg:px-4">
      <div className="lg:px-3">
        <Logo compact />
      </div>
      <nav aria-label="Main" className="mt-6 flex flex-col gap-1">
        {getNavigationItems(user).map((item) => {
          const { href, label, icon } = item;
          const isActive = isActivePage(pathname, item);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-control px-3 ${
                isActive ? "bg-primary-soft font-semibold text-primary" : "hover:bg-primary-soft"
              }`}
            >
              <span className="relative">
                <Icon name={icon} />
                {href === "/messages" && <UnreadBadge />}
              </span>
              <span className="sr-only lg:not-sr-only">{label}</span>
            </Link>
          );
        })}
        {user && (
          <Button href="/create" title="New post" className="mt-4 max-lg:size-12 max-lg:px-0">
            <Icon name="plus" className="size-6 lg:hidden" />
            <span className="max-lg:sr-only">New post</span>
          </Button>
        )}
      </nav>

      <div className="mt-auto flex flex-col items-center gap-2 pt-6 lg:items-stretch">
        {user ? (
          <div className="flex flex-col items-center gap-2 lg:flex-row lg:justify-between">
            <UserMenu user={user} showName position="[position-area:top_span-right]" />
            <ThemeToggle />
          </div>
        ) : (
          <>
            <VisitorLinks />
            <ThemeToggle />
          </>
        )}
      </div>
    </div>
  );
}

// On tablets there is only room for one icon
function VisitorLinks() {
  return (
    <>
      <Link
        href="/login"
        title="Log in"
        className="inline-flex size-12 items-center justify-center rounded-control hover:bg-primary-soft lg:hidden"
      >
        <Icon name="login" label="Log in" />
      </Link>
      <div className="hidden flex-col gap-2 lg:flex">
        <Button href="/register">Create account</Button>
        <Button href="/login" variant="secondary">
          Log in
        </Button>
      </div>
    </>
  );
}

import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

// The bar at the bottom has no room for a new post, so it is here. Saved posts are
// in the menu of the account.
export default function PhoneTopBar({ user }) {
  return (
    <header className="flex items-center justify-between border-b border-line px-4 py-2 sm:hidden">
      <Logo />
      <div className="flex items-center">
        <Link
          href="/search"
          aria-label="Search"
          className="inline-flex size-11 items-center justify-center rounded-control hover:bg-primary-soft"
        >
          <Icon name="search" />
        </Link>
        {user && (
          <Link
            href="/create"
            aria-label="New post"
            className="inline-flex size-11 items-center justify-center rounded-control hover:bg-primary-soft"
          >
            <Icon name="plus" />
          </Link>
        )}
        <ThemeToggle />
        {user ? (
          <UserMenu user={user} showSaved position="[position-area:bottom_span-left]" />
        ) : (
          <Button href="/login" variant="secondary" className="ml-1 px-4">
            Log in
          </Button>
        )}
      </div>
    </header>
  );
}

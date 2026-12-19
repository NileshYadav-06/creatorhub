import Link from "next/link";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

// Saved posts are here, because the bar at the bottom has no room for them
export default function PhoneTopBar({ user }) {
  return (
    <header className="flex items-center justify-between border-b border-line px-4 py-2 sm:hidden">
      <Logo />
      <div className="flex items-center">
        {user && (
          <Link
            href="/bookmarks"
            aria-label="Saved"
            className="inline-flex size-11 items-center justify-center rounded-control hover:bg-primary-soft"
          >
            <Icon name="bookmark" />
          </Link>
        )}
        <ThemeToggle />
        {user ? (
          <UserMenu user={user} position="[position-area:bottom_span-left]" />
        ) : (
          <Button href="/login" variant="secondary" className="ml-1 px-4">
            Log in
          </Button>
        )}
      </div>
    </header>
  );
}

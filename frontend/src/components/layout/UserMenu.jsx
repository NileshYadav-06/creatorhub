"use client";

import Link from "next/link";
import { useId, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";
import { getMediaUrl } from "@/lib/media";
import { clearRecentSearches } from "@/lib/recentSearches";

// The own avatar, which opens a small menu. The browser's popover feature closes
// it with Escape or a click outside, and brings the keyboard focus back.
// "position" says where it opens, e.g. "[position-area:bottom_span-left]".
// "showSaved" adds a link to the saved posts, for phones.
export default function UserMenu({ user, position, showName = false, showSaved = false }) {
  const menuId = useId();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  // The navigation stays on the screen when the page changes, so the menu
  // would stay open too
  function close() {
    document.getElementById(menuId).hidePopover();
  }

  async function logOut() {
    setError(null);
    setIsSending(true);
    try {
      await api.post("/auth/logout");
      clearRecentSearches();
      // Loads the page completely new, so no private data stays in memory
      window.location.assign("/");
    } catch (apiError) {
      setError(apiError.message);
      setIsSending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={`Your account, ${user.displayName}`}
        className="flex min-h-11 min-w-0 items-center gap-3 rounded-control p-1.5 text-left hover:bg-primary-soft"
      >
        <Avatar name={user.displayName} src={getMediaUrl(user.avatarId)} size="small" />
        {showName && (
          <span className="hidden min-w-0 lg:block">
            <span className="block truncate font-semibold leading-tight">{user.displayName}</span>
            <span className="block truncate text-sm leading-tight text-muted">@{user.username}</span>
          </span>
        )}
      </button>

      <div
        id={menuId}
        popover="auto"
        className={`m-2 w-64 rounded-panel border border-line bg-surface p-4 text-ink shadow-float ${position}`}
      >
        <p className="truncate px-2 font-semibold">{user.displayName}</p>
        <p className="truncate px-2 text-sm text-muted">@{user.username}</p>
        <div className="mt-3 border-t border-line pt-2">
          <MenuLink href={`/u/${user.username}`} onClick={close}>
            Your profile
          </MenuLink>
          {showSaved && (
            <MenuLink href="/bookmarks" onClick={close}>
              Saved posts
            </MenuLink>
          )}
          <MenuLink href="/settings/profile" onClick={close}>
            Settings
          </MenuLink>
        </div>
        <Button variant="secondary" isLoading={isSending} onClick={logOut} className="mt-2 w-full">
          Log out
        </Button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </>
  );
}

function MenuLink({ href, onClick, children }) {
  return (
    <Link href={href} onClick={onClick} className="flex min-h-11 items-center rounded-control px-2 hover:bg-primary-soft">
      {children}
    </Link>
  );
}

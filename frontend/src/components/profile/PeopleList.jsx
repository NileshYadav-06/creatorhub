"use client";

import Link from "next/link";
import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import Notice from "@/components/ui/Notice";
import { api } from "@/lib/api";
import { getMediaUrl } from "@/lib/media";
import FollowButton from "./FollowButton";
import UnblockButton from "./UnblockButton";

// A list of people that loads more on request. The first page comes from the
// server. "apiPath" is where the next pages are.
// "isBlockList" shows "Unblock" instead of "Follow".
export default function PeopleList({ apiPath, firstPage, isBlockList = false, emptyTitle, emptyText }) {
  const [people, setPeople] = useState(firstPage.items);
  const [nextCursor, setNextCursor] = useState(firstPage.nextCursor);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  async function loadMore() {
    setError(null);
    setIsLoading(true);
    try {
      const page = await api.get(`${apiPath}?cursor=${nextCursor}`);
      setPeople((current) => [...current, ...page.items]);
      setNextCursor(page.nextCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  function remove(username) {
    setPeople((current) => current.filter((person) => person.username !== username));
  }

  if (people.length === 0 && !nextCursor) {
    return <EmptyState title={emptyTitle} text={emptyText} />;
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {people.map((person) => (
          <li key={person.username} className="flex items-center gap-3 py-4">
            <Link href={`/u/${person.username}`} className="group flex min-w-0 flex-1 items-center gap-3 rounded-control">
              <Avatar name={person.displayName} src={getMediaUrl(person.avatarId)} />
              <span className="min-w-0">
                <span className="block truncate font-semibold group-hover:underline">{person.displayName}</span>
                <span className="block truncate text-sm text-muted">@{person.username}</span>
              </span>
            </Link>
            {isBlockList && (
              <UnblockButton
                username={person.username}
                displayName={person.displayName}
                onDone={() => remove(person.username)}
              />
            )}
            {!isBlockList && !person.isOwn && (
              <FollowButton
                username={person.username}
                displayName={person.displayName}
                initialIsFollowing={person.isFollowing}
              />
            )}
          </li>
        ))}
      </ul>
      {error && <Notice isError>{error}</Notice>}
      {nextCursor && (
        <Button variant="secondary" isLoading={isLoading} onClick={loadMore} className="mt-4 w-full">
          Show more
        </Button>
      )}
    </>
  );
}

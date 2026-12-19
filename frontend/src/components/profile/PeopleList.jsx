"use client";

import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import { usePagedList } from "@/lib/usePagedList";
import FollowButton from "./FollowButton";
import PersonLink from "./PersonLink";
import UnblockButton from "./UnblockButton";

// A list of people. "apiPath" is where the next pages are.
// "isBlockList" shows "Unblock" instead of "Follow".
export default function PeopleList({ apiPath, firstPage, isBlockList = false, emptyTitle, emptyText }) {
  const list = usePagedList(apiPath, firstPage, "username");

  if (list.isEmpty) {
    return <EmptyState title={emptyTitle} text={emptyText} />;
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {list.items.map((person) => (
          <li key={person.username} className="flex items-center gap-3 py-4">
            <PersonLink person={person} />
            {isBlockList && (
              <UnblockButton
                username={person.username}
                displayName={person.displayName}
                onDone={() => list.removeItem(person.username)}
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
      <LoadMore list={list} />
    </>
  );
}

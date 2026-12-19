"use client";

import { useState } from "react";
import PersonLink from "@/components/profile/PersonLink";
import Button from "@/components/ui/Button";
import LoadMore from "@/components/ui/LoadMore";
import Notice from "@/components/ui/Notice";
import { api } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";

export default function MemberList({ slug, firstPage, canChooseModerators }) {
  const list = usePagedList(`/communities/${slug}/members`, firstPage, "username");
  const [busyUsername, setBusyUsername] = useState(null);
  const [error, setError] = useState(null);

  async function changeRole({ username, role }) {
    const newRole = role === "moderator" ? "member" : "moderator";
    setError(null);
    setBusyUsername(username);
    try {
      await api.patch(`/communities/${slug}/members/${username}`, { role: newRole });
      list.changeItem(username, { role: newRole });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyUsername(null);
    }
  }

  return (
    <>
      {error && <Notice isError>{error}</Notice>}
      <ul className="divide-y divide-line">
        {list.items.map((person) => {
          const isModerator = person.role === "moderator";
          return (
            <li key={person.username} className="flex flex-wrap items-center gap-3 py-4">
              <PersonLink
                person={person}
                note={person.role === "member" ? undefined : person.role}
                className="min-w-56"
              />
              {canChooseModerators && !person.isOwn && (
                <Button
                  variant="secondary"
                  isLoading={busyUsername === person.username}
                  aria-label={isModerator ? `Remove ${person.displayName} as moderator` : `Make ${person.displayName} a moderator`}
                  onClick={() => changeRole(person)}
                >
                  {isModerator ? "Remove as moderator" : "Make moderator"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <LoadMore list={list} />
    </>
  );
}

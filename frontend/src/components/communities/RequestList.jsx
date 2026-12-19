"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import PersonLink from "@/components/profile/PersonLink";
import Button from "@/components/ui/Button";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import Notice from "@/components/ui/Notice";
import { api } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";

export default function RequestList({ slug, firstPage }) {
  const router = useRouter();
  const list = usePagedList(`/communities/${slug}/requests`, firstPage, "username");
  const [busyUsername, setBusyUsername] = useState(null);
  const [error, setError] = useState(null);

  async function decide(username, decision) {
    setError(null);
    setBusyUsername(username);
    try {
      await api.post(`/communities/${slug}/requests/${username}`, { decision });
    } catch (err) {
      setError(err.message);
      // 404: another moderator was faster, so it disappears here too
      if (err.status !== 404) {
        setBusyUsername(null);
        return;
      }
    }
    list.removeItem(username);
    setBusyUsername(null);
    router.refresh(); // updates the numbers in the header
  }

  return (
    <>
      {error && <Notice isError>{error}</Notice>}
      {list.isEmpty && <EmptyState headingLevel="h3" title="No open requests" text="People who ask to join appear here." />}
      <ul className="divide-y divide-line">
        {list.items.map((person) => {
          const isBusy = busyUsername === person.username;
          return (
            <li key={person.username} className="flex flex-wrap items-center gap-3 py-4">
              <PersonLink person={person} className="min-w-56" />
              <div className="flex gap-2">
                <Button
                  disabled={isBusy}
                  aria-label={`Approve ${person.displayName}`}
                  onClick={() => decide(person.username, "approve")}
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  disabled={isBusy}
                  aria-label={`Reject ${person.displayName}`}
                  onClick={() => decide(person.username, "reject")}
                >
                  Reject
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <LoadMore list={list} />
    </>
  );
}

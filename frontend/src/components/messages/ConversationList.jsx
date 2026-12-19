"use client";

import Link from "next/link";
import { useEffect } from "react";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import RelativeTime from "@/components/ui/RelativeTime";
import { api } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import OnlineAvatar from "./OnlineAvatar";
import { useSocket } from "./SocketProvider";

const EVENTS = ["connect", "receive_message", "message_seen", "user_online", "user_offline"];

export default function ConversationList({ firstPage, ownId }) {
  const { socket } = useSocket();
  const list = usePagedList("/conversations", firstPage, "id");
  const { replaceFirst } = list;

  // Load the first page again when something changes
  useEffect(() => {
    if (!socket) {
      return;
    }
    async function reload() {
      try {
        const page = await api.get("/conversations");
        replaceFirst(page.items);
      } catch {
        // The list is updated with the next event
      }
    }
    EVENTS.forEach((event) => socket.on(event, reload));
    return () => EVENTS.forEach((event) => socket.off(event, reload));
  }, [socket, replaceFirst]);

  if (list.isEmpty) {
    return <EmptyState title="No messages yet" text="Open the profile of someone and choose Message to start a chat." />;
  }

  return (
    <>
      <ul className="divide-y divide-line">
        {list.items.map(({ id, otherUser, isOnline, unreadCount, lastMessage }) => (
          <li key={id}>
            <Link href={`/messages/${id}`} className="flex items-center gap-3 rounded-control px-2 py-3 hover:bg-primary-soft">
              <OnlineAvatar user={otherUser} isOnline={isOnline} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="truncate font-semibold">{otherUser?.displayName ?? "Unavailable account"}</span>
                  <span className="shrink-0 text-sm text-muted">
                    <RelativeTime value={lastMessage.createdAt} />
                  </span>
                </span>
                <span className="flex items-center justify-between gap-3">
                  <span className={`truncate ${unreadCount > 0 ? "font-semibold" : "text-muted"}`}>
                    {lastMessage.senderId === ownId && "You: "}
                    {lastMessage.text}
                  </span>
                  {unreadCount > 0 && (
                    <span className="shrink-0 rounded-full bg-signal px-2 text-sm font-semibold leading-6 text-canvas">
                      {unreadCount}
                      <span className="sr-only"> unread</span>
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <LoadMore list={list} />
    </>
  );
}

"use client";

import { useSocket } from "./SocketProvider";

// Number of chats with unread messages
export default function UnreadBadge() {
  const { unreadCount } = useSocket();
  if (unreadCount === 0) {
    return null;
  }
  return (
    <span className="absolute -right-2 -top-1.5 min-w-5 rounded-full bg-signal px-1 text-center text-xs font-semibold leading-5 text-canvas">
      <span aria-hidden="true">{unreadCount > 99 ? "99+" : unreadCount}</span>
      <span className="sr-only">, {unreadCount} unread</span>
    </span>
  );
}

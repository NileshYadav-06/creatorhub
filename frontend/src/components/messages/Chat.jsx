"use client";

import Link from "next/link";
import Button from "@/components/ui/Button";
import { getMessageKey, useChat } from "@/lib/useChat";
import MessageForm from "./MessageForm";
import OnlineAvatar from "./OnlineAvatar";
import { useSocket } from "./SocketProvider";

const timeFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

export default function Chat({ conversation, firstPage, ownId }) {
  const { isConnected } = useSocket();
  const chat = useChat({ conversation, firstPage, ownId });
  const { otherUser, canSend } = conversation;

  const lastSeen = chat.messages.findLast(
    (message) => message.senderId === ownId && message.id && message.id <= chat.otherLastReadId,
  );

  return (
    <div className="flex h-[calc(100dvh-11.5rem)] min-h-80 flex-col rounded-panel border border-line bg-surface sm:h-[calc(100dvh-5rem)]">
      <header className="flex items-center gap-3 border-b border-line p-3">
        <Link href="/messages" className="rounded-control px-2 py-2 text-primary hover:underline">
          Back
        </Link>
        <OnlineAvatar user={otherUser} isOnline={isConnected && chat.isOnline} />
        <div className="min-w-0">
          <h1 className="truncate text-lg font-semibold">
            {otherUser ? (
              <Link href={`/u/${otherUser.username}`} className="hover:underline">
                {otherUser.displayName}
              </Link>
            ) : (
              "Unavailable account"
            )}
          </h1>
          <p aria-live="polite" className="text-sm text-muted">
            {!isConnected ? "Connecting…" : chat.isTyping ? "Typing…" : chat.isOnline ? "Online" : "Offline"}
          </p>
        </div>
      </header>

      {/* column-reverse keeps the scroll position at the newest message */}
      <div tabIndex={0} aria-label="Messages" role="log" className="flex flex-1 flex-col-reverse overflow-y-auto p-4">
        <div>
          {chat.hasOlder && (
            <div className="mb-4 text-center">
              <Button variant="secondary" isLoading={chat.isLoadingOlder} onClick={chat.loadOlder}>
                Show older messages
              </Button>
            </div>
          )}
          {chat.error && (
            <p role="alert" className="mb-4 text-center text-sm text-danger">
              {chat.error}
            </p>
          )}
          {chat.messages.length === 0 && <p className="text-center text-muted">Write the first message.</p>}
          <ol className="space-y-3">
            {chat.messages.map((message) => (
              <Message
                key={getMessageKey(message)}
                message={message}
                isOwn={message.senderId === ownId}
                isLastSeen={message === lastSeen}
                onRetry={() => chat.retry(message)}
              />
            ))}
          </ol>
        </div>
      </div>

      {canSend ? (
        <MessageForm conversationId={conversation.id} onSend={chat.send} />
      ) : (
        <p className="border-t border-line p-4 text-muted">You can&apos;t send messages in this conversation.</p>
      )}
    </div>
  );
}

function Message({ message, isOwn, isLastSeen, onRetry }) {
  const { text, createdAt, status, error, canRetry } = message;

  return (
    <li className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
      <p
        className={`max-w-[85%] whitespace-pre-line rounded-panel px-4 py-2 wrap-anywhere ${
          isOwn ? "bg-primary text-on-primary" : "bg-primary-soft"
        }`}
      >
        <span className="sr-only">{isOwn ? "You: " : ""}</span>
        {text}
      </p>
      {status === "failed" ? (
        <p role="alert" className="mt-1 text-right text-sm text-danger">
          {error}{" "}
          {canRetry && (
            <button type="button" onClick={onRetry} className="underline">
              Try again
            </button>
          )}
        </p>
      ) : (
        <p className="mt-1 text-sm text-muted">
          {status === "sending" ? (
            "Sending…"
          ) : (
            <time dateTime={createdAt} suppressHydrationWarning>
              {timeFormat.format(new Date(createdAt))}
            </time>
          )}
          {isLastSeen && ", seen"}
        </p>
      )}
    </li>
  );
}

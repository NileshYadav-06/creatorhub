"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { api } from "@/lib/api";

// Join, ask to join, take the request back, or leave
export default function MembershipButton({ slug, name, isPrivate, isArchived, membership, isLoggedIn }) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState(null);

  const status = membership?.status;
  const path = `/communities/${slug}/membership`;

  // After the answer the server draws the header again, and this button starts
  // fresh, because its "key" is the membership
  async function send(request) {
    setError(null);
    setIsSending(true);
    try {
      await request();
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  async function leave() {
    await api.delete(path);
    router.refresh();
  }

  if (membership?.role === "owner" || status === "banned") {
    return null;
  }

  let button;
  if (status === "active") {
    button = (
      <Button variant="secondary" onClick={() => setIsAsking(true)}>
        Leave
      </Button>
    );
  } else if (status === "pending") {
    button = (
      <Button variant="secondary" isLoading={isSending} onClick={() => send(() => api.delete(path))}>
        Cancel request
      </Button>
    );
  } else if (!isArchived) {
    button = isLoggedIn ? (
      <Button isLoading={isSending} onClick={() => send(() => api.put(path))}>
        {isPrivate ? "Ask to join" : "Join"}
      </Button>
    ) : (
      <Button href={`/login?next=/communities/${slug}`}>{isPrivate ? "Log in to ask" : "Log in to join"}</Button>
    );
  }

  return (
    <div className="shrink-0">
      {button}
      {status === "pending" && <p className="mt-1.5 text-sm text-muted">Waiting for a moderator</p>}
      {error && (
        <p role="alert" className="mt-1.5 max-w-48 text-sm text-danger">
          {error}
        </p>
      )}
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        title={`Leave ${name}?`}
        text={
          isPrivate
            ? "You won't see its posts and members any more. To come back, you have to ask again."
            : "You can join again at any time."
        }
        confirmLabel="Leave"
        onConfirm={leave}
      />
    </div>
  );
}

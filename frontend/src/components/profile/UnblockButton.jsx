"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";

// onDone is optional, for lists that remove the person themselves
export default function UnblockButton({ username, displayName, onDone }) {
  const router = useRouter();
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  async function unblock() {
    setError(null);
    setIsSending(true);
    try {
      await api.delete(`/users/${username}/block`);
      onDone?.();
      router.refresh();
    } catch (err) {
      setError(err.message);
      setIsSending(false);
    }
  }

  return (
    <div className="shrink-0">
      <Button variant="secondary" isLoading={isSending} aria-label={`Unblock ${displayName}`} onClick={unblock}>
        Unblock
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 max-w-48 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

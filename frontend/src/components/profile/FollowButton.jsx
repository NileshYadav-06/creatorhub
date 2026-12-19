"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";

// Changes at once, before the server has answered, and goes back if it failed.
// Visitors are sent to the login page by lib/api.js.
export default function FollowButton({ username, displayName, initialIsFollowing }) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  async function toggle() {
    const wasFollowing = isFollowing;
    setError(null);
    setIsFollowing(!wasFollowing);
    setIsSending(true);
    try {
      const path = `/users/${username}/follow`;
      const result = await (wasFollowing ? api.delete(path) : api.put(path));
      setIsFollowing(result.isFollowing);
      router.refresh(); // loads the new number of followers
    } catch (err) {
      setIsFollowing(wasFollowing);
      setError(err.message);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="shrink-0 text-right">
      <Button
        variant={isFollowing ? "secondary" : "primary"}
        aria-pressed={isFollowing}
        aria-label={`Follow ${displayName}`}
        aria-disabled={isSending}
        onClick={isSending ? undefined : toggle}
      >
        {isFollowing ? "Following" : "Follow"}
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 max-w-48 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import ErrorState from "@/components/ui/ErrorState";
import Skeleton from "@/components/ui/Skeleton";
import { api } from "@/lib/api";

// Asks the Express API through the Next.js proxy whether it is running
export default function ApiStatus() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    api.get("/health").then(
      (data) => isCurrent && setHealth(data),
      (apiError) => isCurrent && setError(apiError),
    );
    // Ignore an answer that arrives after the component is gone
    return () => {
      isCurrent = false;
    };
  }, [attempt]);

  function retry() {
    setError(null);
    setAttempt(attempt + 1);
  }

  if (error) {
    return <ErrorState title="The API doesn't answer" text={error.message} onRetry={retry} />;
  }
  if (!health) {
    return (
      <div role="status">
        <span className="sr-only">Loading</span>
        <Skeleton className="h-6 w-64" />
      </div>
    );
  }
  return (
    <p className="flex items-center gap-2.5">
      <span aria-hidden="true" className="size-3 rounded-full bg-success" />
      The API is running. Last start {health.uptimeSeconds} seconds ago.
    </p>
  );
}

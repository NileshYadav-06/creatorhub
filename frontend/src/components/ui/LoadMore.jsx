"use client";

import { useEffect, useRef } from "react";
import Button from "./Button";
import Notice from "./Notice";

// The end of a list from usePagedList. With "isAutomatic" the next page loads by
// itself when people get near the end. The button stays: for the keyboard, and to
// try again after an error.
export default function LoadMore({ list, isAutomatic = false }) {
  const endRef = useRef(null);
  const { hasMore, isLoading, error, loadMore } = list;
  const isWatching = isAutomatic && hasMore && !isLoading && !error;

  // Runs after every change of the list: if the end is still near, it loads again
  useEffect(() => {
    if (!isWatching) {
      return;
    }
    const observer = new IntersectionObserver(([end]) => end.isIntersecting && loadMore(), { rootMargin: "800px" });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  });

  return (
    <div ref={endRef}>
      {error && <Notice isError>{error}</Notice>}
      {hasMore && (
        <Button variant="secondary" isLoading={isLoading} onClick={loadMore} className="mt-4 w-full">
          Show more
        </Button>
      )}
    </div>
  );
}

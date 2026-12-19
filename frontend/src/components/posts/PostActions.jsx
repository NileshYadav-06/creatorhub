"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import { api } from "@/lib/api";
import { useOptimisticToggle } from "@/lib/useOptimisticToggle";

const style =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-3 hover:bg-primary-soft disabled:cursor-not-allowed disabled:hover:bg-transparent";

function formatCount(count, one, many) {
  return `${count.toLocaleString("en")} ${count === 1 ? one : many}`;
}

// Like, comments and save, below a post. Visitors are sent to the login by lib/api.js.
export default function PostActions({ post }) {
  const { id, likeCount, commentCount, isLiked, isBookmarked, canInteract } = post;
  const like = useOptimisticToggle(isLiked, (isOn) =>
    isOn ? api.put(`/posts/${id}/likes`) : api.delete(`/posts/${id}/likes`),
  );
  const bookmark = useOptimisticToggle(isBookmarked, (isOn) =>
    isOn ? api.put(`/bookmarks/${id}`) : api.delete(`/bookmarks/${id}`),
  );

  // The likes of everyone else, and then the own one as it is right now
  const shownLikes = likeCount - (isLiked ? 1 : 0) + (like.isOn ? 1 : 0);
  const error = like.error || bookmark.error;

  return (
    <footer className="mt-3">
      <div className="-mx-3 -mb-2 flex items-center gap-1 text-muted">
        <button
          type="button"
          aria-pressed={like.isOn}
          aria-label={`Like, ${formatCount(shownLikes, "like", "likes")}`}
          disabled={!canInteract && !like.isOn}
          onClick={like.toggle}
          className={`${style} ${like.isOn ? "text-primary" : ""}`}
        >
          <Icon name="heart" isFilled={like.isOn} />
          <span>{shownLikes.toLocaleString("en")}</span>
        </button>
        <Link href={`/post/${id}#comments`} aria-label={formatCount(commentCount, "comment", "comments")} className={style}>
          <Icon name="message" />
          <span>{commentCount.toLocaleString("en")}</span>
        </Link>
        <button
          type="button"
          aria-pressed={bookmark.isOn}
          aria-label="Save"
          title={bookmark.isOn ? "Saved" : "Save"}
          onClick={bookmark.toggle}
          className={`${style} ml-auto ${bookmark.isOn ? "text-primary" : ""}`}
        >
          <Icon name="bookmark" isFilled={bookmark.isOn} />
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </footer>
  );
}

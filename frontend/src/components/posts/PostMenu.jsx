"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Icon from "@/components/ui/Icon";
import { api } from "@/lib/api";

const itemStyle = "flex min-h-11 w-full items-center rounded-control px-4 text-left hover:bg-primary-soft";

// Copy link for everyone, edit and delete for the author. After deleting, a list
// calls onDeleted, and the page of the post goes to "pathAfterDelete".
export default function PostMenu({ postId, isOwn, onDeleted, pathAfterDelete }) {
  const router = useRouter();
  const menuId = useId();
  const [isAsking, setIsAsking] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const postPath = `/post/${postId}`;

  function close() {
    document.getElementById(menuId).hidePopover();
  }

  async function copyLink() {
    await navigator.clipboard.writeText(new URL(postPath, window.location.href).href);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  }

  async function deletePost() {
    await api.delete(`/posts/${postId}`);
    if (onDeleted) {
      onDeleted();
    } else {
      router.replace(pathAfterDelete);
    }
    router.refresh(); // for the numbers on the page
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label="Post options"
        className="-mr-2 -mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-primary-soft"
      >
        <Icon name="more" />
      </button>
      <div
        id={menuId}
        popover="auto"
        className="my-1 min-w-44 rounded-panel border border-line bg-surface p-2 text-ink shadow-float [position-area:bottom_span-left]"
      >
        <button type="button" onClick={copyLink} className={itemStyle}>
          <span role="status">{isCopied ? "Link copied" : "Copy link"}</span>
        </button>
        {isOwn && (
          <>
            <Link href={`${postPath}/edit`} onClick={close} className={itemStyle}>
              Edit post
            </Link>
            <button
              type="button"
              onClick={() => {
                close();
                setIsAsking(true);
              }}
              className={`${itemStyle} text-danger`}
            >
              Delete post
            </button>
          </>
        )}
      </div>

      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        title="Delete this post?"
        text="Its text, pictures and videos are deleted for everyone. This can't be undone."
        confirmLabel="Delete post"
        onConfirm={deletePost}
      />
    </>
  );
}

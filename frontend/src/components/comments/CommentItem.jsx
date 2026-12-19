"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Avatar from "@/components/ui/Avatar";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import RelativeTime from "@/components/ui/RelativeTime";
import { api } from "@/lib/api";
import { getMediaUrl } from "@/lib/media";
import CommentForm from "./CommentForm";

const actionStyle = "min-h-11 rounded-control px-2 text-sm text-muted hover:text-ink hover:underline";

// One comment or reply, without the replies below it. "actions" are more buttons.
export default function CommentItem({ comment, canInteract, onReply, onChange, onDelete, actions }) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isAsking, setIsAsking] = useState(false);

  if (comment.isGone) {
    return (
      <div>
        <p className="py-2 italic text-muted">This comment is no longer there.</p>
        <div className="-ml-2 flex flex-wrap">{actions}</div>
      </div>
    );
  }

  const { id, author, text, createdAt, editedAt, isOwn } = comment;

  async function save(newText) {
    const saved = await api.patch(`/comments/${id}`, { text: newText });
    onChange({ text: saved.text, editedAt: saved.editedAt });
    setIsEditing(false);
  }

  async function remove() {
    await api.delete(`/comments/${id}`);
    onDelete();
    router.refresh(); // for the number below the post
  }

  return (
    <article aria-label={`Comment by ${author.displayName}`} className="flex gap-3">
      <Link href={`/u/${author.username}`} tabIndex={-1} aria-hidden="true" className="rounded-full self-start">
        <Avatar name={author.displayName} src={getMediaUrl(author.avatarId)} size="small" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-3">
          <Link href={`/u/${author.username}`} className="font-semibold wrap-anywhere hover:underline">
            {author.displayName}
          </Link>
          <span className="text-sm text-muted">
            <RelativeTime value={createdAt} />
            {editedAt && ", edited"}
          </span>
        </p>

        {isEditing ? (
          <div className="mt-2">
            <CommentForm
              label="Edit your comment"
              saveLabel="Save comment"
              initialText={text}
              shouldFocus
              onSave={save}
              onCancel={() => setIsEditing(false)}
            />
          </div>
        ) : (
          <>
            <p className="whitespace-pre-line wrap-anywhere">{text}</p>
            <div className="-ml-2 flex flex-wrap">
              {canInteract && (
                <button type="button" onClick={onReply} aria-label={`Reply to ${author.displayName}`} className={actionStyle}>
                  Reply
                </button>
              )}
              {isOwn && canInteract && (
                <button type="button" onClick={() => setIsEditing(true)} className={actionStyle}>
                  Edit
                </button>
              )}
              {isOwn && (
                <button type="button" onClick={() => setIsAsking(true)} className={actionStyle}>
                  Delete
                </button>
              )}
              {actions}
            </div>
          </>
        )}
      </div>

      {isOwn && (
        <ConfirmDialog
          isOpen={isAsking}
          onClose={() => setIsAsking(false)}
          title="Delete this comment?"
          text="Its text is deleted for everyone. Replies of others stay."
          confirmLabel="Delete comment"
          onConfirm={remove}
        />
      )}
    </article>
  );
}

export { actionStyle };

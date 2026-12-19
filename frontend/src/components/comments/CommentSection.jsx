"use client";

import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import LoadMore from "@/components/ui/LoadMore";
import { api } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import CommentForm from "./CommentForm";
import CommentThread from "./CommentThread";

// All comments of a post, with the form for a new one
export default function CommentSection({ postId, firstPage, isLoggedIn, canInteract }) {
  const router = useRouter();
  const apiPath = `/posts/${postId}/comments`;
  const list = usePagedList(apiPath, firstPage, "id");

  async function send(text) {
    list.addFirst(await api.post(apiPath, { text }));
    router.refresh(); // for the number below the post
  }

  return (
    <>
      {isLoggedIn && canInteract && <CommentForm label="Write a comment" saveLabel="Comment" onSave={send} />}
      {isLoggedIn && !canInteract && <p className="text-muted">This community is archived, so nobody can comment.</p>}
      {!isLoggedIn && (
        <Button href={`/login?next=/post/${postId}`} variant="secondary">
          Log in to comment
        </Button>
      )}

      {list.isEmpty ? (
        <p className="mt-8 text-muted">No comments yet.</p>
      ) : (
        <ul className="mt-8 space-y-6">
          {list.items.map((comment) => (
            <li key={comment.id}>
              <CommentThread
                postId={postId}
                comment={comment}
                canInteract={isLoggedIn && canInteract}
                onChange={(changes) => list.changeItem(comment.id, changes)}
                onRemove={() => list.removeItem(comment.id)}
              />
            </li>
          ))}
        </ul>
      )}
      <LoadMore list={list} />
    </>
  );
}

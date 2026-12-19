"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import LoadMore from "@/components/ui/LoadMore";
import { api } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import CommentForm from "./CommentForm";
import CommentItem, { actionStyle } from "./CommentItem";

// A comment with its replies. They are loaded when somebody wants to see them, or
// wants to answer.
export default function CommentThread({ postId, comment, canInteract, onChange, onRemove }) {
  const [firstPage, setFirstPage] = useState(null);
  const [draft, setDraft] = useState(null); // the beginning of a new reply, or null
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { id, replyCount } = comment;
  const apiPath = `/posts/${postId}/comments?parentId=${id}`;

  async function openReplies() {
    if (firstPage || isLoading) {
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      setFirstPage(replyCount === 0 ? { items: [], nextCursor: null } : await api.get(apiPath));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function startReply() {
    await openReplies();
    setDraft("");
  }

  function changeReplyCount(newCount) {
    if (comment.isGone && newCount === 0) {
      onRemove(); // the server has removed the empty place, too
    } else {
      onChange({ replyCount: newCount });
    }
  }

  return (
    <>
      <CommentItem
        comment={comment}
        canInteract={canInteract}
        onReply={startReply}
        onChange={onChange}
        onDelete={() => (replyCount > 0 ? onChange({ isGone: true }) : onRemove())}
        actions={
          replyCount > 0 &&
          !firstPage && (
            <button type="button" onClick={openReplies} aria-busy={isLoading} className={`${actionStyle} text-primary`}>
              {isLoading ? "Loading" : `Show ${replyCount} ${replyCount === 1 ? "reply" : "replies"}`}
            </button>
          )
        }
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      {firstPage && (
        <Replies
          postId={postId}
          parentId={id}
          apiPath={apiPath}
          firstPage={firstPage}
          canInteract={canInteract}
          draft={draft}
          setDraft={setDraft}
          replyCount={replyCount}
          onCountChange={changeReplyCount}
        />
      )}
    </>
  );
}

function Replies({ postId, parentId, apiPath, firstPage, canInteract, draft, setDraft, replyCount, onCountChange }) {
  const router = useRouter();
  const list = usePagedList(apiPath, firstPage, "id");

  async function send(text) {
    const reply = await api.post(`/posts/${postId}/comments`, { text, parentId });
    list.addLast(reply);
    onCountChange(replyCount + 1);
    setDraft(null);
    router.refresh(); // for the number below the post
  }

  return (
    <div className="ml-4 mt-2 border-l-2 border-line pl-4">
      <ul className="space-y-3">
        {list.items.map((reply) => (
          <li key={reply.id}>
            <CommentItem
              comment={reply}
              canInteract={canInteract}
              // There is only one level, so an answer to a reply starts with the name
              onReply={() => setDraft(`@${reply.author.username} `)}
              onChange={(changes) => list.changeItem(reply.id, changes)}
              onDelete={() => {
                list.removeItem(reply.id);
                onCountChange(replyCount - 1);
              }}
            />
          </li>
        ))}
      </ul>
      <LoadMore list={list} />
      {draft !== null && (
        <div className="mt-3">
          <CommentForm
            key={draft}
            label="Your reply"
            saveLabel="Reply"
            initialText={draft}
            shouldFocus
            onSave={send}
            onCancel={() => setDraft(null)}
          />
        </div>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { getMediaUrl } from "@/lib/media";
import { findFieldError, readTags } from "@/lib/posts";

// Text, tags and descriptions. The files themselves can't be exchanged.
export default function PostEditForm({ post }) {
  const router = useRouter();
  const formRef = useRef(null);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const errors = error?.fields ?? {};

  useEffect(() => {
    if (error) {
      formRef.current.querySelector("[aria-invalid]")?.focus();
    }
  }, [error]);

  async function handleSubmit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError(null);
    setIsSending(true);
    try {
      await api.patch(`/posts/${post.id}`, {
        text: values.get("text"),
        tags: readTags(values.get("tags")),
        media: post.media.map(({ id }) => ({ id, altText: values.get(`alt-${id}`) })),
      });
      router.push(`/post/${post.id}`);
      router.refresh(); // the browser may still know the old version of that page
    } catch (err) {
      setError(err);
      setIsSending(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-7">
      <TextField
        name="text"
        label="Text"
        isMultiline
        rows={7}
        maxLength={5000}
        defaultValue={post.text}
        error={errors.text}
      />
      {post.media.map(({ id, kind, altText }, index) => (
        <div key={id} className="flex flex-col gap-4 sm:flex-row">
          <div className="size-28 shrink-0 overflow-hidden rounded-control bg-primary-soft">
            {kind === "video" ? (
              <video src={getMediaUrl(id)} muted preload="metadata" className="size-full object-cover" />
            ) : (
              <img src={getMediaUrl(id)} alt="" className="size-full object-cover" />
            )}
          </div>
          <TextField
            name={`alt-${id}`}
            label={`Describe ${kind === "video" ? "the video" : `picture ${index + 1}`}`}
            hint="For people who can't see it. One sentence is enough."
            maxLength={300}
            defaultValue={altText}
            autoComplete="off"
            error={errors[`media.${index}.altText`]}
            className="min-w-0 flex-1"
          />
        </div>
      ))}
      <TextField
        name="tags"
        label="Tags"
        hint="Up to 5, with spaces between them."
        defaultValue={post.tags.join(" ")}
        autoComplete="off"
        autoCapitalize="none"
        error={findFieldError(errors, "tags")}
      />

      {error && <Notice isError>{error.message}</Notice>}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" isLoading={isSending}>
          Save post
        </Button>
        <Button href={`/post/${post.id}`} variant="quiet">
          Cancel
        </Button>
      </div>
    </form>
  );
}

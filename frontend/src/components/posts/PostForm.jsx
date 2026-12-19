"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { findFieldError, readTags } from "@/lib/posts";
import { usePostFiles } from "@/lib/usePostFiles";
import PostFilePicker from "./PostFilePicker";

// Writes a new post. "communities" are the ones this person is a member of.
export default function PostForm({ communities, defaultCommunity }) {
  const router = useRouter();
  const formRef = useRef(null);
  const postFiles = usePostFiles();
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
    const form = event.currentTarget;
    setError(null);
    setIsSending(true);
    try {
      // First the files: people can still write while a video is uploading
      const uploaded = await postFiles.finishUploads();
      const values = new FormData(form);
      const post = await api.post("/posts", {
        communitySlug: values.get("community") || null,
        text: values.get("text"),
        tags: readTags(values.get("tags")),
        media: uploaded.map(({ key, ...file }) => ({ ...file, altText: values.get(`alt-${key}`) })),
      });
      router.push(`/post/${post.id}`); // the button stays busy until the new page is there
    } catch (err) {
      setError(err);
      setIsSending(false);
    }
  }

  const options = { "": "Your profile" };
  for (const { slug, name } of communities) {
    options[slug] = name;
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-7">
      <SelectField
        name="community"
        label="Where"
        options={options}
        defaultValue={defaultCommunity}
        hint={communities.length === 0 ? "Join a community to publish there, too." : undefined}
      />
      <TextField
        name="text"
        label="Text"
        hint="You can leave this empty if you add a picture or video."
        isMultiline
        rows={7}
        maxLength={5000}
        error={errors.text}
      />
      <PostFilePicker postFiles={postFiles} error={findFieldError(errors, "media")} />
      <TextField
        name="tags"
        label="Tags"
        hint="Up to 5, with spaces between them. For example: film street_photo"
        autoComplete="off"
        autoCapitalize="none"
        error={findFieldError(errors, "tags")}
      />

      {error && <Notice isError>{error.message}</Notice>}
      <Button type="submit" isLoading={isSending}>
        Publish post
      </Button>
    </form>
  );
}

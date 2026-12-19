"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { usePictureChanges } from "@/lib/usePictureChanges";
import PictureFields from "./PictureFields";

export default function ProfileForm({ user }) {
  const router = useRouter();
  const formRef = useRef(null);
  const { changePicture, uploadPictures, forgetSaved } = usePictureChanges();
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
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
    const values = Object.fromEntries(new FormData(form));

    setError(null);
    setIsSaved(false);
    setIsSaving(true);
    try {
      const pictures = await uploadPictures();
      const savedUser = await api.patch("/users/me", { ...values, ...pictures });

      // Show what was really saved, for example "https://" in front of the website
      for (const name of ["displayName", "bio", "website"]) {
        form.elements[name].value = savedUser[name];
      }
      forgetSaved();
      setIsSaved(true);
      router.refresh(); // also updates the picture and name in the navigation
    } catch (err) {
      setError(err);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} onInput={() => setIsSaved(false)} noValidate className="space-y-7">
      <PictureFields
        name={user.displayName}
        avatarLabel="Profile picture"
        saved={user}
        errors={errors}
        onChange={(purpose, picture) => {
          setIsSaved(false);
          changePicture(purpose, picture);
        }}
      />
      <TextField
        name="displayName"
        label="Name"
        defaultValue={user.displayName}
        autoComplete="name"
        error={errors.displayName}
      />
      <TextField
        name="bio"
        label="About you"
        hint="At most 300 characters."
        isMultiline
        rows={4}
        defaultValue={user.bio}
        error={errors.bio}
      />
      <TextField
        name="website"
        type="url"
        label="Website"
        hint="Everyone can see it on your profile."
        defaultValue={user.website}
        autoComplete="url"
        error={errors.website}
      />

      {error && <Notice isError>{error.message}</Notice>}
      {isSaved && (
        <Notice>
          Profile saved.{" "}
          <Link href={`/u/${user.username}`} className="underline">
            View your profile
          </Link>
        </Notice>
      )}
      <Button type="submit" isLoading={isSaving}>
        Save profile
      </Button>
    </form>
  );
}

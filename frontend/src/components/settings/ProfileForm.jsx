"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Notice from "@/components/ui/Notice";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { getMediaUrl } from "@/lib/media";
import PictureField from "./PictureField";

// Remembers what was uploaded. If saving fails because of another field, the
// next try doesn't upload the same picture again.
const uploadedIds = new WeakMap();

async function uploadPicture(picture, purpose) {
  if (uploadedIds.has(picture)) {
    return uploadedIds.get(picture);
  }
  const form = new FormData();
  form.append("purpose", purpose);
  form.append("file", picture, `${purpose}.jpg`);
  const media = await api.post("/media", form);
  uploadedIds.set(picture, media.id);
  return media.id;
}

export default function ProfileForm({ user }) {
  const router = useRouter();
  const formRef = useRef(null);
  // Only pictures that were changed, see PictureField:
  // { avatar: <promise of a picture> } or { cover: null }
  const [newPictures, setNewPictures] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (error) {
      formRef.current.querySelector("[aria-invalid]")?.focus();
    }
  }, [error]);

  function changePicture(purpose, picture) {
    setIsSaved(false);
    setNewPictures((current) => {
      const { [purpose]: previous, ...others } = current;
      return picture === undefined ? others : { ...others, [purpose]: picture };
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const changes = Object.fromEntries(new FormData(form));

    setError(null);
    setIsSaved(false);
    setIsSaving(true);
    try {
      for (const [purpose, preparing] of Object.entries(newPictures)) {
        const picture = await preparing; // it may not be ready yet
        changes[`${purpose}Id`] = picture && (await uploadPicture(picture, purpose));
      }
      const savedUser = await api.patch("/users/me", changes);

      // Show what was really saved, for example "https://" in front of the website
      for (const name of ["displayName", "bio", "website"]) {
        form.elements[name].value = savedUser[name];
      }
      // Keep a picture that was chosen while we were saving
      setNewPictures((current) =>
        Object.fromEntries(Object.entries(current).filter(([purpose, picture]) => picture !== newPictures[purpose])),
      );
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
      <PictureField
        label="Profile picture"
        hint="JPEG, PNG or WebP. We cut it to a square."
        savedUrl={getMediaUrl(user.avatarId)}
        width={512}
        height={512}
        error={error?.fields?.avatarId}
        onChange={(picture) => changePicture("avatar", picture)}
      >
        {(url) => <Avatar name={user.displayName} src={url} size="large" />}
      </PictureField>

      <PictureField
        label="Cover picture"
        hint="JPEG, PNG or WebP. It is three times as wide as it is high."
        savedUrl={getMediaUrl(user.coverId)}
        width={1500}
        height={500}
        error={error?.fields?.coverId}
        onChange={(picture) => changePicture("cover", picture)}
      >
        {(url) => (
          <div className="aspect-[3/1] overflow-hidden rounded-panel bg-primary-soft">
            {url && <img src={url} alt="" className="size-full object-cover" />}
          </div>
        )}
      </PictureField>

      <TextField
        name="displayName"
        label="Name"
        defaultValue={user.displayName}
        autoComplete="name"
        error={error?.fields?.displayName}
      />
      <TextField
        name="bio"
        label="About you"
        hint="At most 300 characters."
        isMultiline
        rows={4}
        defaultValue={user.bio}
        error={error?.fields?.bio}
      />
      <TextField
        name="website"
        type="url"
        label="Website"
        hint="Everyone can see it on your profile."
        defaultValue={user.website}
        autoComplete="url"
        error={error?.fields?.website}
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

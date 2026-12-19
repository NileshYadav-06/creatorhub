"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PictureFields from "@/components/settings/PictureFields";
import Button from "@/components/ui/Button";
import CommunityTab from "@/components/ui/CommunityTab";
import Notice from "@/components/ui/Notice";
import SelectField from "@/components/ui/SelectField";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";
import { categories, createSlug, hues } from "@/lib/communities";
import { usePictureChanges } from "@/lib/usePictureChanges";
import ChoiceGroup from "./ChoiceGroup";

const visibilityOptions = [
  { value: "public", label: "Public", hint: "Everyone can see the posts and join." },
  { value: "private", label: "Private", hint: "Only members see the posts. You or a moderator approve new members." },
];
const hueOptions = Object.entries(hues).map(([value, label]) => ({ value, label }));

// A rule that is wrong is reported as "rules.2". The form has one field for all.
function findRulesError(fields) {
  const key = Object.keys(fields).find((name) => name === "rules" || name.startsWith("rules."));
  return key && fields[key];
}

// Without "community" it creates a new one, otherwise it changes the settings
export default function CommunityForm({ community }) {
  const router = useRouter();
  const formRef = useRef(null);
  const { changePicture, uploadPictures, forgetSaved } = usePictureChanges();
  const [name, setName] = useState(community?.name ?? "");
  // The address follows the name until people change it themselves
  const [ownSlug, setOwnSlug] = useState(null);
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
    const { rules, ...values } = Object.fromEntries(new FormData(event.currentTarget));
    // One rule in each line
    values.rules = rules
      .split("\n")
      .map((rule) => rule.trim())
      .filter(Boolean);

    setError(null);
    setIsSaved(false);
    setIsSaving(true);
    try {
      if (!community) {
        const created = await api.post("/communities", values);
        router.push(`/communities/${created.slug}`);
        return; // the button stays busy until the new page is there
      }
      const pictures = await uploadPictures();
      await api.patch(`/communities/${community.slug}`, { ...values, ...pictures });
      forgetSaved();
      setIsSaved(true);
      setIsSaving(false);
      router.refresh();
    } catch (err) {
      setError(err);
      setIsSaving(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} onInput={() => setIsSaved(false)} noValidate className="space-y-7">
      <TextField
        name="name"
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={50}
        autoComplete="off"
        error={errors.name}
      />
      {!community && (
        <TextField
          name="slug"
          label="Address"
          hint="creatorhub/communities/… You can't change it later."
          value={ownSlug ?? createSlug(name)}
          onChange={(event) => setOwnSlug(event.target.value)}
          maxLength={30}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={errors.slug}
        />
      )}
      <TextField
        name="description"
        label="Description"
        hint="What is it about, and who is it for? At most 500 characters."
        isMultiline
        rows={4}
        defaultValue={community?.description}
        error={errors.description}
      />
      <SelectField
        name="category"
        label="Category"
        options={categories}
        placeholder={community ? undefined : "Choose a category"}
        defaultValue={community?.category}
        error={errors.category}
      />
      <ChoiceGroup
        name="visibility"
        label="Who can see the posts?"
        options={visibilityOptions}
        defaultValue={community?.visibility ?? "public"}
        error={errors.visibility}
      />
      {community?.visibility === "private" && (
        <p className="text-sm text-muted">If you make it public, everyone who has asked to join becomes a member.</p>
      )}
      <ChoiceGroup
        name="hue"
        label="Color of the tab"
        options={hueOptions}
        defaultValue={community?.hue ?? "moss"}
        error={errors.hue}
        className="grid grid-cols-2 gap-x-4 sm:grid-cols-4"
        renderLabel={({ value, label }) => <CommunityTab name={label} hue={value} />}
      />
      <TextField
        name="rules"
        label="Rules"
        hint="One rule in each line, at most 15. You can leave this empty."
        isMultiline
        rows={5}
        defaultValue={community?.rules.join("\n")}
        error={findRulesError(errors)}
      />
      {community && (
        <PictureFields
          name={community.name}
          avatarLabel="Picture"
          saved={community}
          errors={errors}
          onChange={(purpose, picture) => {
            setIsSaved(false);
            changePicture(purpose, picture);
          }}
        />
      )}

      {error && <Notice isError>{error.message}</Notice>}
      {isSaved && <Notice>Settings saved.</Notice>}
      <Button type="submit" isLoading={isSaving}>
        {community ? "Save settings" : "Start community"}
      </Button>
    </form>
  );
}

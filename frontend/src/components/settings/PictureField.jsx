"use client";

import { useEffect, useId, useState } from "react";
import { preparePicture } from "@/lib/media";

// Choose, preview and remove a picture. Nothing is uploaded before "Save".
// onChange gets null for "no picture", or a promise of the new picture. Preparing
// a big photo takes a moment, and the form has to know about it right away. If it
// fails, onChange gets undefined: nothing changed.
// "children" is a function that shows the picture: (url) => <Avatar ... />
export default function PictureField({ label, hint, savedUrl, width, height, error, onChange, children }) {
  const id = useId();
  // undefined: nothing changed, null: removed, text: address of the new picture
  const [previewUrl, setPreviewUrl] = useState(undefined);
  const [readError, setReadError] = useState(null);

  // The browser keeps a chosen picture in memory until we release it
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  async function handleChoose(event) {
    const file = event.target.files[0];
    event.target.value = ""; // so the same file can be chosen again
    if (!file) {
      return;
    }
    setReadError(null);
    const preparing = preparePicture(file, width, height);
    onChange(preparing);
    try {
      setPreviewUrl(URL.createObjectURL(await preparing));
    } catch (err) {
      setReadError(err.message);
      setPreviewUrl(undefined);
      onChange(undefined);
    }
  }

  function handleRemove() {
    setReadError(null);
    setPreviewUrl(null);
    onChange(null);
  }

  const shownUrl = previewUrl === undefined ? savedUrl : (previewUrl ?? undefined);
  const message = readError || error;

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="mb-1.5 font-semibold">
        {label}
      </p>
      {children(shownUrl)}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChoose}
          aria-describedby={`${id}-message`}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          className="inline-flex min-h-11 cursor-pointer items-center rounded-control border border-line-strong bg-surface px-5 font-semibold hover:bg-primary-soft peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
        >
          Choose picture
        </label>
        {shownUrl && (
          <button type="button" onClick={handleRemove} className="min-h-11 rounded-control px-4 hover:bg-primary-soft">
            Remove
          </button>
        )}
      </div>
      <p
        id={`${id}-message`}
        role={message ? "alert" : undefined}
        className={`mt-1.5 text-sm ${message ? "text-danger" : "text-muted"}`}
      >
        {message || hint}
      </p>
    </div>
  );
}

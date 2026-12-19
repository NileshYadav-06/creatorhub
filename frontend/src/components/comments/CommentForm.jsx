"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import TextField from "@/components/ui/TextField";

// For a new comment, a reply and for editing. "onSave" gets the text and returns a
// promise. "onCancel" is optional.
export default function CommentForm({ label, saveLabel, initialText = "", shouldFocus = false, onSave, onCancel }) {
  const [text, setText] = useState(initialText);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setError(null);
    setIsSending(true);
    try {
      await onSave(text);
      setText("");
    } catch (err) {
      setError(err.fields?.text || err.message);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <TextField
        label={label}
        isMultiline
        rows={3}
        maxLength={2000}
        value={text}
        onChange={(event) => setText(event.target.value)}
        error={error}
        // People pressed a button to write here, so the cursor should be here too
        autoFocus={shouldFocus}
        onFocus={(event) => event.target.setSelectionRange(event.target.value.length, event.target.value.length)}
      />
      <div className="mt-3 flex gap-2">
        <Button type="submit" isLoading={isSending}>
          {saveLabel}
        </Button>
        {onCancel && (
          <Button variant="quiet" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

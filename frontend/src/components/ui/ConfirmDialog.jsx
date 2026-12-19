"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "./Button";
import Notice from "./Notice";

// Asks before something important happens. The browser's own <dialog> keeps the
// keyboard inside, closes with Escape and brings the focus back.
// "children" is optional, for something people have to fill in.
// onConfirm may be async. If it fails, its message is shown and the dialog stays.
export default function ConfirmDialog({ isOpen, onClose, title, text, confirmLabel, onConfirm, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      dialogRef.current.showModal();
    } else {
      dialogRef.current.close();
    }
  }, [isOpen]);

  async function confirm() {
    setError(null);
    setIsBusy(true);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby={titleId}
      className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-panel border border-line bg-surface p-6 text-ink shadow-float backdrop:bg-backdrop"
    >
      <h2 id={titleId} className="text-[1.375rem] font-semibold">
        {title}
      </h2>
      <p className="mb-6 mt-2 text-muted">{text}</p>
      {children}
      {error && <Notice isError>{error}</Notice>}
      <div className="mt-4 flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" isLoading={isBusy} onClick={confirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}

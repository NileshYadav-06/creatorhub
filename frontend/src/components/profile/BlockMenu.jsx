"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Icon from "@/components/ui/Icon";
import { api } from "@/lib/api";

// The "more" button on the profile of someone else
export default function BlockMenu({ username, displayName }) {
  const router = useRouter();
  const menuId = useId();
  const [isAsking, setIsAsking] = useState(false);

  function ask() {
    document.getElementById(menuId).hidePopover();
    setIsAsking(true);
  }

  async function block() {
    await api.put(`/users/${username}/block`);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={`More options for ${displayName}`}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-control hover:bg-primary-soft"
      >
        <Icon name="more" />
      </button>
      <div
        id={menuId}
        popover="auto"
        className="my-2 rounded-panel border border-line bg-surface p-2 text-ink shadow-float [position-area:bottom_span-left]"
      >
        <button type="button" onClick={ask} className="min-h-11 w-full rounded-control px-4 text-left text-danger hover:bg-primary-soft">
          Block @{username}
        </button>
      </div>

      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        title={`Block ${displayName}?`}
        text="You won't see each other's profiles and posts, and you stop following each other. We don't tell them. You can undo this in your privacy settings."
        confirmLabel="Block"
        onConfirm={block}
      />
    </>
  );
}

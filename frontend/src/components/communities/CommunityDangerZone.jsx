"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import TextField from "@/components/ui/TextField";
import { api } from "@/lib/api";

// Archive, reopen and delete
export default function CommunityDangerZone({ slug, name, isArchived }) {
  const router = useRouter();
  const [question, setQuestion] = useState(null); // "archive", "delete" or null
  const [confirmName, setConfirmName] = useState("");
  const close = () => setQuestion(null);

  async function toggleArchive() {
    const path = `/communities/${slug}/archive`;
    await (isArchived ? api.delete(path) : api.post(path));
    router.refresh();
  }

  async function deleteForGood() {
    if (confirmName.trim() !== name) {
      throw new Error(`Type "${name}" to delete it.`);
    }
    await api.delete(`/communities/${slug}`, { confirmName });
    window.location.assign("/communities");
  }

  return (
    <section aria-labelledby="danger" className="mt-12 border-t border-line pt-8">
      <h2 id="danger" className="text-[1.375rem] font-semibold">
        Archive or delete
      </h2>
      <p className="mt-2 max-w-prose text-muted">
        An archived community can still be read, but nobody can join or change anything. You can reopen it at any time. Deleting
        can&apos;t be undone.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setQuestion("archive")}>
          {isArchived ? "Reopen community" : "Archive community"}
        </Button>
        <Button variant="danger" onClick={() => setQuestion("delete")}>
          Delete community
        </Button>
      </div>

      <ConfirmDialog
        isOpen={question === "archive"}
        onClose={close}
        title={isArchived ? `Reopen ${name}?` : `Archive ${name}?`}
        text={
          isArchived
            ? "People can join again, and it appears in the list of communities."
            : "Nobody can join or change anything, and it disappears from the list of communities."
        }
        confirmLabel={isArchived ? "Reopen" : "Archive"}
        onConfirm={toggleArchive}
      />
      <ConfirmDialog
        isOpen={question === "delete"}
        onClose={close}
        title={`Delete ${name} for good?`}
        text="The community and all posts in it are deleted for everyone, also the posts of other members. This can't be undone."
        confirmLabel="Delete for good"
        onConfirm={deleteForGood}
      >
        <TextField
          label={`Type "${name}" to confirm`}
          value={confirmName}
          onChange={(event) => setConfirmName(event.target.value)}
          autoComplete="off"
          className="mb-4"
        />
      </ConfirmDialog>
    </section>
  );
}

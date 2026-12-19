"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { api } from "@/lib/api";

export default function StartChatButton({ username }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  async function startChat() {
    setError(null);
    setIsLoading(true);
    try {
      const conversation = await api.post("/conversations", { username });
      router.push(`/messages/${conversation.id}`);
    } catch (err) {
      setError(err.message);
      setIsLoading(false);
    }
  }

  return (
    <div>
      <Button variant="secondary" isLoading={isLoading} onClick={startChat}>
        Message
      </Button>
      {error && (
        <p role="alert" className="mt-1.5 max-w-48 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

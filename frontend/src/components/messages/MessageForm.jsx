"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button";
import { useSocket } from "./SocketProvider";

const TYPING_INTERVAL = 3000;

export default function MessageForm({ conversationId, onSend }) {
  const { socket } = useSocket();
  const [text, setText] = useState("");
  const lastTypingAt = useRef(0);

  function handleChange(event) {
    const newText = event.target.value;
    setText(newText);

    if (newText.trim() === "") {
      stopTyping();
    } else if (Date.now() - lastTypingAt.current > TYPING_INTERVAL) {
      lastTypingAt.current = Date.now();
      socket?.volatile.emit("typing_start", { conversationId });
    }
  }

  function stopTyping() {
    if (lastTypingAt.current > 0) {
      lastTypingAt.current = 0;
      socket?.volatile.emit("typing_stop", { conversationId });
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (text.trim() === "") {
      return;
    }
    onSend(text.trim());
    setText("");
    stopTyping();
  }

  // Enter sends, Shift + Enter starts a new line
  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      handleSubmit(event);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-end gap-2 border-t border-line p-3">
      <textarea
        aria-label="Message"
        placeholder="Write a message"
        rows={1}
        maxLength={4000}
        value={text}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className="field-sizing-content max-h-32 min-h-11 w-full min-w-0 resize-none rounded-control border border-line-strong bg-surface px-3 py-2 placeholder:text-muted"
      />
      <Button type="submit">Send</Button>
    </form>
  );
}

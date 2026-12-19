"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSocket } from "@/components/messages/SocketProvider";
import { api } from "./api";

const TYPING_TIMEOUT = 5000;

export function getMessageKey({ senderId, clientMessageId }) {
  return `${senderId} ${clientMessageId}`;
}

// Adds messages without duplicates. Saved messages are sorted by id, and messages
// that are not saved yet stay at the end.
function mergeMessages(current, added) {
  const byKey = new Map(current.map((message) => [getMessageKey(message), message]));
  for (const message of added) {
    byKey.set(getMessageKey(message), message);
  }
  const all = [...byKey.values()];
  const saved = all.filter((message) => message.id).sort((a, b) => (a.id < b.id ? -1 : 1));
  return [...saved, ...all.filter((message) => !message.id)];
}

export function useChat({ conversation, firstPage, ownId }) {
  const { id: conversationId, otherUser } = conversation;
  const { socket } = useSocket();
  const [messages, setMessages] = useState([...firstPage.items].reverse());
  const [olderCursor, setOlderCursor] = useState(firstPage.nextCursor);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [error, setError] = useState(null);
  const [otherLastReadId, setOtherLastReadId] = useState(conversation.otherLastReadId);
  const [isOnline, setIsOnline] = useState(conversation.isOnline);
  const [isTyping, setIsTyping] = useState(false);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const addMessages = useCallback((added) => setMessages((current) => mergeMessages(current, added)), []);

  const deliver = useCallback(
    async (message) => {
      const { clientMessageId, text } = message;
      const setStatus = (changes) => addMessages([{ ...message, ...changes }]);
      setStatus({ status: "sending", error: null });
      try {
        // The socket is faster. REST is used when it is not connected or doesn't answer.
        // The server saves a message only once, so trying both is safe.
        if (socket?.connected) {
          const answer = await socket
            .timeout(5000)
            .emitWithAck("send_message", { conversationId, clientMessageId, text })
            .catch(() => null);
          if (answer?.ok) {
            addMessages([answer.data]);
            return;
          }
          if (answer) {
            setStatus({ status: "failed", error: answer.error.message, canRetry: false });
            return;
          }
        }
        addMessages([await api.post(`/conversations/${conversationId}/messages`, { clientMessageId, text })]);
      } catch (err) {
        setStatus({ status: "failed", error: err.message, canRetry: err.status === 0 || err.status >= 500 });
      }
    },
    [socket, conversationId, addMessages],
  );

  function send(text) {
    deliver({ clientMessageId: crypto.randomUUID(), senderId: ownId, text, createdAt: new Date().toISOString() });
  }

  async function loadOlder() {
    setError(null);
    setIsLoadingOlder(true);
    try {
      const page = await api.get(`/conversations/${conversationId}/messages?before=${olderCursor}`);
      addMessages(page.items);
      setOlderCursor(page.nextCursor);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoadingOlder(false);
    }
  }

  // Live events
  useEffect(() => {
    if (!socket) {
      return;
    }
    let typingTimer;
    const isOther = (data) => data.conversationId === conversationId && data.userId !== ownId;

    // Runs at the start and after every lost connection
    async function join() {
      socket.emit("join_conversation", { conversationId });
      try {
        let last = messagesRef.current.findLast((message) => message.id)?.id;
        let page;
        do {
          page = await api.get(`/conversations/${conversationId}/messages?limit=50${last ? `&after=${last}` : ""}`);
          addMessages(page.items);
          last = page.nextCursor;
        } while (last);
        const current = await api.get(`/conversations/${conversationId}`);
        setOtherLastReadId(current.otherLastReadId);
        setIsOnline(current.isOnline);
      } catch {
        // Tried again with the next connection
      }
      messagesRef.current.filter((message) => message.canRetry).forEach(deliver);
    }

    const handlers = {
      connect: join,
      receive_message: (message) => {
        if (message.conversationId === conversationId) {
          addMessages([message]);
          setIsTyping(false);
        }
      },
      message_seen: (data) => isOther(data) && setOtherLastReadId(data.messageId),
      typing_start: (data) => {
        if (isOther(data)) {
          setIsTyping(true);
          clearTimeout(typingTimer);
          typingTimer = setTimeout(() => setIsTyping(false), TYPING_TIMEOUT);
        }
      },
      typing_stop: (data) => isOther(data) && setIsTyping(false),
      user_online: ({ userId }) => userId === otherUser?.id && setIsOnline(true),
      user_offline: ({ userId }) => userId === otherUser?.id && setIsOnline(false),
    };

    Object.entries(handlers).forEach(([event, handler]) => socket.on(event, handler));
    if (socket.connected) {
      join();
    }
    return () => {
      Object.entries(handlers).forEach(([event, handler]) => socket.off(event, handler));
      socket.emit("leave_conversation", { conversationId });
      clearTimeout(typingTimer);
    };
  }, [socket, conversationId, ownId, otherUser?.id, addMessages, deliver]);

  // Tell the other person that the newest message was seen
  const lastReceivedId = messages.findLast((message) => message.id && message.senderId !== ownId)?.id;
  useEffect(() => {
    if (!socket || !lastReceivedId) {
      return;
    }
    function markAsSeen() {
      if (document.visibilityState === "visible") {
        socket.emit("message_seen", { conversationId, messageId: lastReceivedId });
      }
    }
    markAsSeen();
    document.addEventListener("visibilitychange", markAsSeen);
    return () => document.removeEventListener("visibilitychange", markAsSeen);
  }, [socket, conversationId, lastReceivedId]);

  return {
    messages,
    send,
    retry: deliver,
    loadOlder,
    hasOlder: olderCursor !== null,
    isLoadingOlder,
    error,
    otherLastReadId,
    isOnline,
    isTyping,
  };
}

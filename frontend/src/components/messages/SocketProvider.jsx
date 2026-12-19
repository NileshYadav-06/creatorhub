"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { api } from "@/lib/api";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4100";

const SocketContext = createContext({ socket: null, isConnected: false, unreadCount: 0 });

// One live connection for the whole app
export default function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadUnreadCount = useCallback(async () => {
    try {
      const { count } = await api.get("/conversations/unread-count");
      setUnreadCount(count);
    } catch {
      // The number is updated with the next event
    }
  }, []);

  useEffect(() => {
    const newSocket = io(SOCKET_URL, { withCredentials: true });
    setSocket(newSocket);

    newSocket.on("connect", () => {
      setIsConnected(true);
      loadUnreadCount(); // messages may have arrived while we were offline
    });
    newSocket.on("disconnect", () => setIsConnected(false));
    newSocket.on("receive_message", loadUnreadCount);
    newSocket.on("message_seen", loadUnreadCount);

    return () => newSocket.close();
  }, [loadUnreadCount]);

  return <SocketContext.Provider value={{ socket, isConnected, unreadCount }}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}

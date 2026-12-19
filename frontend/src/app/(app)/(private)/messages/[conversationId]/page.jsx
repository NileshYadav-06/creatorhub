import { notFound } from "next/navigation";
import Chat from "@/components/messages/Chat";
import { getCurrentUser } from "@/lib/current-user";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Chat" };

export default async function ChatPage({ params }) {
  const path = `/conversations/${encodeURIComponent((await params).conversationId)}`;
  const [user, conversation, firstPage] = await Promise.all([
    getCurrentUser(),
    fetchFromApi(path),
    fetchFromApi(`${path}/messages`),
  ]);
  if (!user || !conversation || !firstPage) {
    notFound();
  }

  return <Chat key={conversation.id} conversation={conversation} firstPage={firstPage} ownId={user.id} />;
}

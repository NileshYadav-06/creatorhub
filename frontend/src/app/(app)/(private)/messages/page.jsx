import { redirect } from "next/navigation";
import ConversationList from "@/components/messages/ConversationList";
import { getCurrentUser } from "@/lib/current-user";
import { fetchFromApi } from "@/lib/server-api";

export const metadata = { title: "Messages" };

export default async function MessagesPage() {
  const [user, firstPage] = await Promise.all([getCurrentUser(), fetchFromApi("/conversations")]);
  if (!user || !firstPage) {
    redirect("/login?expired=1");
  }

  return (
    <>
      <h1 className="mb-4 text-[1.75rem] font-bold">Messages</h1>
      <ConversationList firstPage={firstPage} ownId={user.id} />
    </>
  );
}

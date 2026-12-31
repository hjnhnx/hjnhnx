import BackLink from "@/components/BackLink";
import ChatRoom from "@/components/chat/ChatRoom";
import { PageHeader } from "@/components/ui";
import { chatMessages } from "@/app/actions/chat";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Nhắn tin nhóm" };

/** The group chat: everyone in Ride or Die, plain text only. */
export default async function ChatPage() {
  const user = await requireUser();
  const messages = await chatMessages();
  return (
    <>
      <PageHeader title="💬 Nhắn tin nhóm" back={<BackLink href="/" />} />
      <ChatRoom initial={messages} me={{ id: user.id, admin: user.role === "admin", active: user.status === "active" }} />
    </>
  );
}

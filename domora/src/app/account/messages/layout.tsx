import { ConversationList } from "@/components/messages/conversation-list";
import { MessagesShell } from "@/components/messages/messages-shell";
import { getAccount } from "@/lib/data/account";
import { listConversations } from "@/lib/data/messages";

export const metadata = { title: "Повідомлення" };

export default async function MessagesLayout({ children }: { children: React.ReactNode }) {
  const { userId } = await getAccount();
  const items = await listConversations(userId);
  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Повідомлення</h1>
      <MessagesShell list={<ConversationList items={items} />}>{children}</MessagesShell>
    </div>
  );
}

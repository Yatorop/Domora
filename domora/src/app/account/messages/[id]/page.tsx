import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ChatThread } from "@/components/messages/chat-thread";
import { getAccount } from "@/lib/data/account";
import { getThread } from "@/lib/data/messages";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function ThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_RE.test(id)) notFound();
  const { userId } = await getAccount();
  const thread = await getThread(id, userId);
  if (!thread) notFound();

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <Link href="/account/messages" aria-label="До списку діалогів" className="inline-flex size-10 items-center justify-center rounded-full hover:bg-foreground/5 lg:hidden">
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0">
          <p className="truncate font-medium">{thread.otherName}</p>
          {thread.propertyTitle ? (
            <Link href={`/property/${thread.propertyId}`} className="block truncate text-sm text-accent underline-offset-4 hover:underline">
              {thread.propertyTitle}
            </Link>
          ) : (
            <p className="text-sm text-muted">Оголошення недоступне</p>
          )}
        </div>
      </div>
      <ChatThread conversationId={thread.id} userId={userId} initial={thread.messages} />
    </div>
  );
}

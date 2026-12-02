import { createClient } from "@/lib/supabase/server";
import { coverPath } from "@/lib/data/account";
import { storageUrl } from "@/lib/data/properties";

export type ConversationItem = {
  id: string;
  propertyId: string;
  propertyTitle: string | null;
  coverUrl: string | null;
  otherName: string;
  lastBody: string | null;
  lastFromMe: boolean;
  lastAt: string;
  unread: number;
};

type ConvRow = {
  id: string;
  property_id: string;
  tenant_id: string;
  owner_id: string;
  last_message_at: string;
  properties: { title: string; property_images: { storage_path: string; position: number; is_cover: boolean }[] } | null;
};
type MsgRow = { conversation_id: string; body: string; sender_id: string; read_at: string | null; created_at: string };

/** Діалоги користувача з останнім повідомленням і лічильником непрочитаних */
export async function listConversations(userId: string): Promise<ConversationItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("conversations")
    .select("id, property_id, tenant_id, owner_id, last_message_at, properties(title, property_images(storage_path, position, is_cover))")
    .or(`tenant_id.eq.${userId},owner_id.eq.${userId}`)
    .order("last_message_at", { ascending: false })
    .limit(100);
  if (error) {
    console.error("[messages] conversations failed:", error.message);
    return [];
  }
  const convs = (data ?? []) as unknown as ConvRow[];
  if (convs.length === 0) return [];

  const otherIds = [...new Set(convs.map((c) => (c.tenant_id === userId ? c.owner_id : c.tenant_id)))];
  const [people, msgs] = await Promise.all([
    supabase.from("public_profiles").select("id, full_name").in("id", otherIds),
    supabase
      .from("messages")
      .select("conversation_id, body, sender_id, read_at, created_at")
      .in("conversation_id", convs.map((c) => c.id))
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);

  const names = new Map(((people.data ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]));
  const last = new Map<string, MsgRow>();
  const unread = new Map<string, number>();
  ((msgs.data ?? []) as MsgRow[]).forEach((m) => {
    if (!last.has(m.conversation_id)) last.set(m.conversation_id, m);
    if (m.sender_id !== userId && !m.read_at) unread.set(m.conversation_id, (unread.get(m.conversation_id) ?? 0) + 1);
  });

  return convs.map((c) => {
    const other = c.tenant_id === userId ? c.owner_id : c.tenant_id;
    const lastMsg = last.get(c.id);
    return {
      id: c.id,
      propertyId: c.property_id,
      propertyTitle: c.properties?.title ?? null,
      coverUrl: c.properties ? storageUrl(coverPath(c.properties.property_images)) : null,
      otherName: names.get(other) || "Користувач",
      lastBody: lastMsg?.body ?? null,
      lastFromMe: lastMsg?.sender_id === userId,
      lastAt: lastMsg?.created_at ?? c.last_message_at,
      unread: unread.get(c.id) ?? 0,
    };
  });
}

export type ThreadMessage = { id: string; sender_id: string; body: string; read_at: string | null; created_at: string };

/** Один діалог. RLS повертає null, якщо користувач не учасник. */
export async function getThread(conversationId: string, userId: string) {
  const supabase = await createClient();
  const { data: conv } = await supabase
    .from("conversations")
    .select("id, property_id, tenant_id, owner_id, properties(title)")
    .eq("id", conversationId)
    .or(`tenant_id.eq.${userId},owner_id.eq.${userId}`)
    .maybeSingle();
  if (!conv) return null;

  const c = conv as unknown as { id: string; property_id: string; tenant_id: string; owner_id: string; properties: { title: string } | null };
  const otherId = c.tenant_id === userId ? c.owner_id : c.tenant_id;
  const [person, msgs] = await Promise.all([
    supabase.from("public_profiles").select("full_name").eq("id", otherId).maybeSingle(),
    supabase
      .from("messages")
      .select("id, sender_id, body, read_at, created_at")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  return {
    id: c.id,
    propertyId: c.property_id,
    propertyTitle: c.properties?.title ?? null,
    otherName: (person.data as { full_name: string } | null)?.full_name || "Користувач",
    messages: ((msgs.data ?? []) as ThreadMessage[]).reverse(),
  };
}

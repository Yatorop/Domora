export type NotificationRow = {
  id: string;
  type: string;
  title: string;
  body: string | null;
  data: { property_id?: string; conversation_id?: string } | null;
  read_at: string | null;
  created_at: string;
};

/** Куди веде сповіщення */
export function notificationHref(n: NotificationRow): string {
  if (n.type === "new_message" && n.data?.conversation_id) return `/account/messages/${n.data.conversation_id}`;
  if (n.type === "listing_rejected") return "/account/listings";
  if (n.data?.property_id) return `/property/${n.data.property_id}`;
  return "/account/notifications";
}

/** Сьогодні: час, раніше: дата */
export function shortTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  return d.toDateString() === now.toDateString()
    ? d.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit" });
}

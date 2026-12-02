import Link from "next/link";
import { MarkAllRead } from "@/components/account/mark-all-read";
import { getAccount } from "@/lib/data/account";
import { notificationHref, type NotificationRow } from "@/lib/notifications/links";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Сповіщення" };

export default async function NotificationsPage() {
  const { userId } = await getAccount();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, title, body, data, read_at, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) console.error("[notifications] load failed:", error.message);
  const rows = (data ?? []) as NotificationRow[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-4xl tracking-tight">Сповіщення</h1>
        <MarkAllRead disabled={!rows.some((r) => !r.read_at)} />
      </div>
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="font-serif text-2xl">Сповіщень поки немає</p>
          <p className="mt-2 text-sm text-muted">Тут з'являться нові повідомлення, рішення модератора й оголошення за вашими пошуками.</p>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((n) => (
            <li key={n.id}>
              <Link href={notificationHref(n)} className={cn("block px-2 py-4 transition-colors hover:bg-foreground/[0.03]", !n.read_at && "bg-accent-soft/50")}>
                <span className="flex items-baseline justify-between gap-4">
                  <span className="font-medium">{n.title}</span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(n.created_at)}</span>
                </span>
                {n.body && <span className="mt-1 block text-sm text-foreground/70">{n.body}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

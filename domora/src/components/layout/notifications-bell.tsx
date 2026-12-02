"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell } from "lucide-react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { notificationHref, shortTime, type NotificationRow } from "@/lib/notifications/links";
import { cn } from "@/lib/utils";

export function NotificationsBell() {
  const [userId, setUserId] = useState<string | null>(null);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => setUserId(session?.user.id ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    supabase
      .from("notifications")
      .select("id, type, title, body, data, read_at, created_at")
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => setItems((data ?? []) as NotificationRow[]));
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .is("read_at", null)
      .then(({ count }) => setUnread(count ?? 0));

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (payload) => {
        setItems((prev) => [payload.new as NotificationRow, ...prev].slice(0, 8));
        setUnread((n) => n + 1);
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function read(n: NotificationRow) {
    setOpen(false);
    if (n.read_at) return;
    setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
    setUnread((c) => Math.max(c - 1, 0));
    await createClient().from("notifications").update({ read_at: new Date().toISOString() }).eq("id", n.id);
  }

  if (!userId) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={unread ? `Сповіщення, непрочитаних: ${unread}` : "Сповіщення"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-foreground/5"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[0.65rem] leading-4 text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-surface shadow-soft"
          >
            {items.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">Нових сповіщень немає</p>
            ) : (
              <ul className="max-h-96 divide-y divide-line overflow-y-auto">
                {items.map((n) => (
                  <li key={n.id}>
                    <Link href={notificationHref(n)} role="menuitem" onClick={() => void read(n)} className={cn("block px-4 py-3 hover:bg-foreground/[0.03]", !n.read_at && "bg-accent-soft/50")}>
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="text-sm font-medium">{n.title}</span>
                        <span className="shrink-0 text-xs text-muted">{shortTime(n.created_at)}</span>
                      </span>
                      {n.body && <span className="mt-0.5 line-clamp-2 block text-sm text-foreground/70">{n.body}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/account/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm text-accent hover:bg-foreground/[0.03]">
              Усі сповіщення
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type Stats = {
  users: number;
  blocked_users: number;
  active_listings: number;
  pending_listings: number;
  total_views: number;
  open_reports: number;
};

export default async function AdminOverview() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_stats");
  if (error) console.error("[admin] stats failed:", error.message);
  const s = data as Stats | null;

  if (!s) return <p className="text-muted">Не вдалося завантажити статистику.</p>;

  const cards = [
    { label: "Користувачів", value: s.users, href: "/admin/users" },
    { label: "Заблоковано", value: s.blocked_users, href: "/admin/users" },
    { label: "Активних оголошень", value: s.active_listings, href: "/admin/listings?status=active" },
    { label: "Чекають модерації", value: s.pending_listings, href: "/admin/listings?status=pending", accent: s.pending_listings > 0 },
    { label: "Усього переглядів", value: s.total_views, href: "/admin/listings" },
    { label: "Відкритих скарг", value: s.open_reports, href: "/admin/reports", accent: s.open_reports > 0 },
  ];

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-3">
      {cards.map((c) => (
        <Link key={c.label} href={c.href} className="group block border-t border-line pt-5">
          <dt className="text-sm text-muted">{c.label}</dt>
          <dd className={`mt-2 font-serif text-5xl transition-colors group-hover:text-accent ${c.accent ? "text-accent" : ""}`}>{c.value}</dd>
        </Link>
      ))}
    </dl>
  );
}

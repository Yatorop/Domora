import { redirect } from "next/navigation";
import { getAccount, isPublisher } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";
import { plural } from "@/lib/utils";

export const metadata = { title: "Статистика" };

type Stats = { views_count: number; favorites_count: number };
type Row = { id: string; title: string; status: string; property_stats: Stats | Stats[] | null };

export default async function StatsPage() {
  const account = await getAccount();
  if (!isPublisher(account.profile.role)) redirect("/account/profile");

  const supabase = await createClient();
  const { data: props, error } = await supabase
    .from("properties")
    .select("id, title, status, property_stats(views_count, favorites_count)")
    .eq("owner_id", account.userId);
  if (error) console.error("[stats] load failed:", error.message);

  const rows = ((props ?? []) as unknown as Row[]).map((r) => ({
    ...r,
    stats: (Array.isArray(r.property_stats) ? r.property_stats[0] : r.property_stats) ?? { views_count: 0, favorites_count: 0 },
  }));
  const ids = rows.map((r) => r.id);

  // Перегляди за 30 днів: власник бачить рядки property_views своїх оголошень (RLS)
  const since = new Date(Date.now() - 30 * 86_400_000);
  const { data: views } = ids.length
    ? await supabase.from("property_views").select("created_at").in("property_id", ids).gte("created_at", since.toISOString()).limit(10000)
    : { data: [] };

  const perDay = new Map<string, number>();
  for (let i = 29; i >= 0; i--) perDay.set(new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10), 0);
  ((views ?? []) as { created_at: string }[]).forEach((v) => {
    const day = v.created_at.slice(0, 10);
    if (perDay.has(day)) perDay.set(day, (perDay.get(day) ?? 0) + 1);
  });
  const days = [...perDay.entries()];
  const max = Math.max(1, ...days.map(([, n]) => n));
  const week = days.slice(-7).reduce((s, [, n]) => s + n, 0);

  const totalViews = rows.reduce((s, r) => s + r.stats.views_count, 0);
  const totalFavs = rows.reduce((s, r) => s + r.stats.favorites_count, 0);
  const active = rows.filter((r) => r.status === "active").length;

  const kpis = [
    { label: "Усього переглядів", value: totalViews },
    { label: "За 7 днів", value: week },
    { label: "Додавань в обране", value: totalFavs },
    { label: "Активних оголошень", value: active },
  ];

  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Статистика</h1>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-8 border-y border-line py-8 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label}>
            <dt className="text-sm text-muted">{k.label}</dt>
            <dd className="mt-1 font-serif text-4xl">{k.value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10" aria-label="Перегляди за 30 днів">
        <h2 className="font-serif text-2xl">Перегляди за 30 днів</h2>
        <div className="mt-6 flex h-40 items-end gap-1" role="img" aria-label={`Перегляди за 30 днів: ${days.reduce((s, [, n]) => s + n, 0)}`}>
          {days.map(([day, n]) => (
            <div key={day} title={`${day}: ${n} ${plural(n, ["перегляд", "перегляди", "переглядів"])}`} className="flex flex-1 items-end">
              <div className="w-full rounded-t bg-accent/80 transition-colors hover:bg-accent" style={{ height: `${Math.max((n / max) * 100, n ? 4 : 1)}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-xs text-muted">
          <span>{days[0]?.[0]}</span>
          <span>{days[days.length - 1]?.[0]}</span>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl">За оголошеннями</h2>
        {rows.length === 0 ? (
          <p className="mt-4 text-muted">Статистика з'явиться після створення першого оголошення.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[28rem] text-left text-sm">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-3 pr-4 font-normal">Оголошення</th>
                  <th className="px-4 py-3 text-right font-normal">Перегляди</th>
                  <th className="py-3 pl-4 text-right font-normal">Обране</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="max-w-xs truncate py-3 pr-4">{r.title}</td>
                    <td className="px-4 py-3 text-right">{r.stats.views_count}</td>
                    <td className="py-3 pl-4 text-right">{r.stats.favorites_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

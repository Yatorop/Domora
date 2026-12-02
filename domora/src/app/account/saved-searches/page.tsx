import Link from "next/link";
import { SavedSearchActions } from "@/components/account/saved-search-actions";
import { buttonStyles } from "@/components/ui/button";
import { getAccount } from "@/lib/data/account";
import { describeSearch } from "@/lib/search/saved";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Збережені пошуки" };

type Row = { id: string; name: string; filters: Record<string, unknown>; notify_frequency: string; created_at: string };

export default async function SavedSearchesPage() {
  const { userId } = await getAccount();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_searches")
    .select("id, name, filters, notify_frequency, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) console.error("[saved-searches] load failed:", error.message);
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Збережені пошуки</h1>
      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="font-serif text-2xl">Збережених пошуків немає</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">Налаштуйте фільтри в каталозі й натисніть «Зберегти пошук», щоб отримувати сповіщення про нові оголошення.</p>
          <Link href="/catalog" className={buttonStyles({ className: "mt-6" })}>
            До каталогу
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <li key={r.id} className="py-6">
              <h2 className="text-lg font-medium">{r.name}</h2>
              <p className="mt-0.5 text-sm text-muted">
                {describeSearch(r.filters)} · збережено {formatDate(r.created_at)}
              </p>
              <div className="mt-4">
                <SavedSearchActions id={r.id} query={typeof r.filters.query === "string" ? r.filters.query : ""} frequency={r.notify_frequency} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

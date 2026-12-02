import Link from "next/link";
import { PropertyCard } from "@/components/property/property-card";
import { buttonStyles } from "@/components/ui/button";
import { EMBEDDED_SELECT, embeddedToCard, getAccount, type EmbeddedProperty } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Історія переглядів" };

export default async function HistoryPage() {
  const { userId } = await getAccount();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_views")
    .select(`property_id, created_at, properties(${EMBEDDED_SELECT})`)
    .eq("viewer_id", userId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) console.error("[history] load failed:", error.message);

  const seen = new Set<string>();
  const items = ((data ?? []) as unknown as { property_id: string; properties: EmbeddedProperty | null }[])
    .filter((r) => r.properties && !seen.has(r.property_id) && seen.add(r.property_id))
    .slice(0, 24)
    .map((r) => embeddedToCard(r.properties as EmbeddedProperty));

  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Історія переглядів</h1>
      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="font-serif text-2xl">Ви ще нічого не переглядали</p>
          <Link href="/catalog" className={buttonStyles({ className: "mt-6" })}>
            До каталогу
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <PropertyCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}

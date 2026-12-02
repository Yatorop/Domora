import Link from "next/link";
import { RemoveFavorite } from "@/components/account/remove-favorite";
import { PropertyCard } from "@/components/property/property-card";
import { buttonStyles } from "@/components/ui/button";
import { EMBEDDED_SELECT, embeddedToCard, getAccount, type EmbeddedProperty } from "@/lib/data/account";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Обране" };

export default async function FavoritesPage() {
  const { userId } = await getAccount();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("favorites")
    .select(`property_id, created_at, properties(${EMBEDDED_SELECT})`)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) console.error("[favorites] load failed:", error.message);

  // Знімні з публікації оголошення приховані RLS (properties = null)
  const items = ((data ?? []) as unknown as { property_id: string; properties: EmbeddedProperty | null }[])
    .filter((r) => r.properties)
    .map((r) => ({ id: r.property_id, card: embeddedToCard(r.properties as EmbeddedProperty) }));

  return (
    <div>
      <h1 className="mb-8 font-serif text-4xl tracking-tight">Обране</h1>
      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="font-serif text-2xl">Тут поки порожньо</p>
          <p className="mt-2 text-sm text-muted">Натискайте «В обране» на сторінці оголошення, щоб повернутися до нього пізніше.</p>
          <Link href="/catalog" className={buttonStyles({ className: "mt-6" })}>
            До каталогу
          </Link>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ id, card }) => (
            <div key={id}>
              <PropertyCard item={card} />
              <RemoveFavorite userId={userId} propertyId={id} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

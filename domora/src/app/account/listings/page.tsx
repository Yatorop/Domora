import Image from "next/image";
import Link from "next/link";
import { Eye, Heart, Home } from "lucide-react";
import { ListingActions } from "@/components/account/listing-actions";
import { buttonStyles } from "@/components/ui/button";
import { coverPath, getAccount, isPublisher } from "@/lib/data/account";
import { storageUrl } from "@/lib/data/properties";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/utils";
import { redirect } from "next/navigation";

export const metadata = { title: "Мої оголошення" };

const STATUS: Record<string, { label: string; className: string }> = {
  draft: { label: "Чернетка", className: "bg-foreground/10 text-foreground/70" },
  pending: { label: "На модерації", className: "bg-amber-100 text-amber-900" },
  active: { label: "Опубліковано", className: "bg-accent-soft text-accent" },
  rejected: { label: "Відхилено", className: "bg-red-100 text-red-700" },
  archived: { label: "В архіві", className: "bg-foreground/10 text-foreground/70" },
  rented: { label: "Здано", className: "bg-sky-100 text-sky-800" },
};

type Row = {
  id: string;
  title: string;
  status: string;
  city: string;
  district: string | null;
  price_uah: number;
  moderation_note: string | null;
  updated_at: string;
  property_images: { storage_path: string; position: number; is_cover: boolean }[];
  property_stats: { views_count: number; favorites_count: number } | { views_count: number; favorites_count: number }[] | null;
};

export default async function MyListingsPage() {
  const account = await getAccount();
  if (!isPublisher(account.profile.role)) redirect("/account/profile");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("id, title, status, city, district, price_uah, moderation_note, updated_at, property_images(storage_path, position, is_cover), property_stats(views_count, favorites_count)")
    .eq("owner_id", account.userId)
    .order("updated_at", { ascending: false });
  if (error) console.error("[listings] load failed:", error.message);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-serif text-4xl tracking-tight">Мої оголошення</h1>
        <Link href="/account/listings/new" className={buttonStyles()}>
          Створити оголошення
        </Link>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
          <p className="font-serif text-2xl">У вас ще немає оголошень</p>
          <p className="mt-2 text-sm text-muted">Створення займає кілька хвилин: 8 простих кроків.</p>
          <Link href="/account/listings/new" className={buttonStyles({ className: "mt-6" })}>
            Створити перше оголошення
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((r) => {
            const stats = Array.isArray(r.property_stats) ? r.property_stats[0] : r.property_stats;
            const cover = storageUrl(coverPath(r.property_images));
            const badge = STATUS[r.status] ?? STATUS.draft;
            return (
              <li key={r.id} className="grid gap-5 py-6 sm:grid-cols-[11rem_1fr]">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent-soft">
                  {cover ? (
                    <Image src={cover} alt="" fill sizes="176px" className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-accent/40">
                      <Home className="size-8" strokeWidth={1.25} aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${badge.className}`}>{badge.label}</span>
                    <span className="text-xs text-muted">Оновлено {formatDate(r.updated_at)}</span>
                  </div>
                  <h2 className="mt-2 truncate text-lg font-medium">{r.title}</h2>
                  <p className="mt-0.5 text-sm text-muted">
                    {[r.district, r.city].filter(Boolean).join(", ")} · {formatPrice(r.price_uah)} / міс
                  </p>
                  {stats && (
                    <p className="mt-2 flex gap-4 text-sm text-foreground/70">
                      <span className="inline-flex items-center gap-1.5"><Eye className="size-4" aria-hidden="true" /> {stats.views_count}</span>
                      <span className="inline-flex items-center gap-1.5"><Heart className="size-4" aria-hidden="true" /> {stats.favorites_count}</span>
                    </p>
                  )}
                  {r.status === "rejected" && r.moderation_note && (
                    <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">Причина відхилення: {r.moderation_note}</p>
                  )}
                  <div className="mt-4">
                    <ListingActions id={r.id} status={r.status} photoPaths={r.property_images.map((i) => i.storage_path)} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

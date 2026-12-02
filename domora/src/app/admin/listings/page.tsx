import Link from "next/link";
import { ModerationActions } from "@/components/admin/moderation-actions";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";

export const metadata = { title: "Модерація оголошень" };

const TABS = [
  { value: "pending", label: "На модерації" },
  { value: "active", label: "Активні" },
  { value: "rejected", label: "Відхилені" },
  { value: "archived", label: "Архів" },
  { value: "all", label: "Усі" },
];

type Row = {
  id: string;
  title: string;
  status: string;
  city: string;
  price_uah: number;
  created_at: string;
  moderation_note: string | null;
  profiles: { full_name: string } | null;
  property_images: { storage_path: string }[];
};

export default async function AdminListings({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = TABS.some((t) => t.value === raw) ? (raw as string) : "pending";

  const supabase = await createClient();
  let query = supabase
    .from("properties")
    .select("id, title, status, city, price_uah, created_at, moderation_note, profiles!properties_owner_id_fkey(full_name), property_images(storage_path)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status !== "all") query = query.eq("status", status);
  const { data, error } = await query;
  if (error) console.error("[admin] listings failed:", error.message);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/admin/listings?status=${t.value}`}
            aria-current={status === t.value ? "page" : undefined}
            className={cn("rounded-full border px-4 py-2 text-sm transition-colors", status === t.value ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-foreground/30")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line px-6 py-14 text-center text-muted">Тут нічого немає</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <li key={r.id} className="py-6">
              <p className="text-sm text-muted">
                {r.profiles?.full_name || "Без імені"} · {formatDate(r.created_at)} · {r.status}
              </p>
              <h2 className="mt-1 text-lg font-medium">{r.title}</h2>
              <p className="text-sm text-foreground/70">
                {r.city} · {formatPrice(r.price_uah)} / міс · фото: {r.property_images.length}
              </p>
              {r.moderation_note && <p className="mt-2 text-sm text-muted">Примітка: {r.moderation_note}</p>}
              <div className="mt-4">
                <ModerationActions id={r.id} status={r.status} photoPaths={r.property_images.map((i) => i.storage_path)} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

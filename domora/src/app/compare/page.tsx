import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Home, X } from "lucide-react";
import { CompareRemove } from "@/components/compare/compare-remove";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { coverPath } from "@/lib/data/account";
import { storageUrl } from "@/lib/data/properties";
import type { PropertyDetail } from "@/lib/data/property";
import { HEATING_LABEL, PROPERTY_TYPE_LABEL } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatPrice } from "@/lib/utils";

export const metadata: Metadata = { title: "Порівняння оголошень", robots: { index: false } };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const Bool = ({ v }: { v: boolean }) =>
  v ? <Check className="mx-auto size-4 text-accent" aria-label="Так" /> : <X className="mx-auto size-4 text-muted" aria-label="Ні" />;

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const { ids: raw } = await searchParams;
  const ids = [...new Set((raw ?? "").split(",").filter((x) => UUID_RE.test(x)))].slice(0, 4);

  let items: PropertyDetail[] = [];
  if (ids.length) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .select("*, property_images(id, storage_path, position, is_cover)")
      .in("id", ids)
      .eq("status", "active");
    if (error) console.error("[compare] load failed:", error.message);
    const byId = new Map(((data ?? []) as PropertyDetail[]).map((p) => [p.id, p]));
    items = ids.map((id) => byId.get(id)).filter((p): p is PropertyDetail => Boolean(p));
  }

  if (items.length === 0) {
    return (
      <Container className="py-16 text-center">
        <h1 className="font-serif text-4xl">Порівняння оголошень</h1>
        <p className="mx-auto mt-4 max-w-md text-foreground/70">Додайте до 4 оголошень кнопкою з терезами в каталозі або на сторінці оголошення.</p>
        <Link href="/catalog" className={buttonStyles({ size: "lg", className: "mt-8" })}>
          До каталогу
        </Link>
      </Container>
    );
  }

  const minPrice = Math.min(...items.map((p) => p.price_uah));
  const maxArea = Math.max(...items.map((p) => Number(p.area_total)));
  const keep = items.map((p) => p.id);

  type Row = { label: string; cell: (p: PropertyDetail) => React.ReactNode; center?: boolean };
  const rows: Row[] = [
    {
      label: "Ціна / міс",
      cell: (p) => <span className={`font-serif text-xl ${p.price_uah === minPrice && items.length > 1 ? "text-accent" : ""}`}>{formatPrice(p.price_uah)}</span>,
    },
    { label: "Тип", cell: (p) => PROPERTY_TYPE_LABEL[p.property_type] ?? "—" },
    { label: "Місто, район", cell: (p) => [p.district, p.city].filter(Boolean).join(", ") },
    { label: "Кімнат", cell: (p) => p.rooms },
    {
      label: "Площа",
      cell: (p) => <span className={Number(p.area_total) === maxArea && items.length > 1 ? "font-medium text-accent" : ""}>{Number(p.area_total)} м²</span>,
    },
    { label: "Поверх", cell: (p) => (p.floor != null ? `${p.floor}${p.total_floors ? ` з ${p.total_floors}` : ""}` : "—") },
    { label: "Санвузлів", cell: (p) => p.bathrooms },
    { label: "Меблі", cell: (p) => <Bool v={p.furnished} />, center: true },
    { label: "Техніка", cell: (p) => <Bool v={p.has_appliances} />, center: true },
    { label: "Балкон", cell: (p) => <Bool v={p.has_balcony} />, center: true },
    { label: "Паркінг", cell: (p) => <Bool v={p.has_parking} />, center: true },
    { label: "З тваринами", cell: (p) => <Bool v={p.pets_allowed} />, center: true },
    { label: "З дітьми", cell: (p) => <Bool v={p.children_allowed} />, center: true },
    { label: "Опалення", cell: (p) => (p.heating ? (HEATING_LABEL[p.heating] ?? p.heating) : "—") },
    { label: "Депозит", cell: (p) => (p.deposit_uah ? formatPrice(p.deposit_uah) : "Без депозиту") },
    { label: "Комунальні", cell: (p) => (p.utilities_included ? "Включені" : "Окремо") },
    { label: "Мін. термін", cell: (p) => `${p.min_lease_months} міс.` },
    { label: "Доступно з", cell: (p) => (p.available_from ? formatDate(p.available_from) : "Одразу") },
  ];

  return (
    <Container className="py-8 md:py-12">
      <h1 className="mb-8 font-serif text-4xl tracking-tight md:text-5xl">Порівняння</h1>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <caption className="sr-only">Порівняння характеристик оголошень</caption>
          <thead>
            <tr>
              <th scope="col" className="w-36 p-3" />
              {items.map((p) => {
                const cover = storageUrl(coverPath(p.property_images));
                return (
                  <th key={p.id} scope="col" className="min-w-52 p-3 align-top font-normal">
                    <div className="flex justify-end pb-2">
                      <CompareRemove id={p.id} ids={keep} />
                    </div>
                    <Link href={`/property/${p.id}`} className="group block">
                      <span className="relative block aspect-[4/3] overflow-hidden rounded-2xl bg-accent-soft">
                        {cover ? (
                          <Image src={cover} alt="" fill sizes="240px" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                        ) : (
                          <span className="flex h-full items-center justify-center text-accent/40">
                            <Home className="size-8" aria-hidden="true" />
                          </span>
                        )}
                      </span>
                      <span className="mt-3 line-clamp-2 block font-medium group-hover:text-accent">{p.title}</span>
                    </Link>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-line">
                <th scope="row" className="p-3 font-normal text-muted">
                  {r.label}
                </th>
                {items.map((p) => (
                  <td key={p.id} className={`p-3 ${r.center ? "text-center" : ""}`}>
                    {r.cell(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {items.length > 1 && <p className="mt-6 text-sm text-muted">Зеленим виділено найнижчу ціну та найбільшу площу.</p>}
    </Container>
  );
}

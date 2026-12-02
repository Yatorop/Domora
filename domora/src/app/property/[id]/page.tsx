import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BadgeCheck, BedDouble, Bath, Building2, Check, Layers, Maximize2, X } from "lucide-react";
import { CompareToggle } from "@/components/compare/compare-toggle";
import { LocationMap } from "@/components/map/location-map";
import { ContactBox } from "@/components/property/contact-box";
import { FavoriteButton } from "@/components/property/favorite-button";
import { Gallery } from "@/components/property/gallery";
import { PropertyCard } from "@/components/property/property-card";
import { ReportButton } from "@/components/property/report-button";
import { ViewTracker } from "@/components/property/view-tracker";
import { Container } from "@/components/ui/container";
import { getOwner, getProperty, getSimilar } from "@/lib/data/property";
import { storageUrl } from "@/lib/data/properties";
import { createClient } from "@/lib/supabase/server";
import { HEATING_LABEL, PROPERTY_TYPE_LABEL } from "@/lib/constants";
import { formatDate, formatPrice } from "@/lib/utils";

type Params = { params: Promise<{ id: string }> };

const STATUS_LABEL: Record<string, string> = {
  draft: "Чернетка",
  pending: "На модерації",
  rejected: "Відхилено модератором",
  archived: "В архіві",
  rented: "Здано",
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const p = await getProperty(id);
  if (!p || p.status !== "active") return { title: "Оголошення", robots: { index: false } };
  const cover = [...p.property_images].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position)[0];
  const image = storageUrl(cover?.storage_path ?? null);
  return {
    title: p.title,
    description: p.description.slice(0, 160) || `${p.title}. ${formatPrice(p.price_uah)} / міс, ${p.city}`,
    alternates: { canonical: `/property/${p.id}` },
    openGraph: { title: p.title, description: `${formatPrice(p.price_uah)} / міс · ${p.city}`, images: image ? [image] : undefined },
  };
}

function Yes({ value }: { value: boolean }) {
  return value ? (
    <span className="inline-flex items-center gap-1.5 text-accent">
      <Check className="size-4" aria-hidden="true" /> Так
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-muted">
      <X className="size-4" aria-hidden="true" /> Ні
    </span>
  );
}

export default async function PropertyPage({ params }: Params) {
  const { id } = await params;
  const p = await getProperty(id);
  if (!p) notFound();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [owner, favorite, similar, location] = await Promise.all([
    getOwner(p.owner_id),
    user
      ? supabase.from("favorites").select("property_id").eq("user_id", user.id).eq("property_id", p.id).maybeSingle()
      : Promise.resolve({ data: null }),
    getSimilar(p),
    supabase.rpc("get_property_location", { p_property_id: p.id }),
  ]);
  const coords = ((location.data ?? []) as { lat: number; lng: number }[])[0] ?? null;

  const isActive = p.status === "active";
  const isOwner = user?.id === p.owner_id;
  const stats = Array.isArray(p.property_stats) ? p.property_stats[0] : p.property_stats;
  const images = [...p.property_images]
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position)
    .map((i) => storageUrl(i.storage_path))
    .filter((u): u is string => Boolean(u));
  const address = [p.street, p.district, p.city].filter(Boolean).join(", ");

  const facts = [
    { icon: BedDouble, label: "Кімнат", value: p.rooms },
    { icon: Maximize2, label: "Площа", value: `${Number(p.area_total)} м²` },
    { icon: Layers, label: "Поверх", value: p.floor != null ? `${p.floor}${p.total_floors ? ` з ${p.total_floors}` : ""}` : "—" },
    { icon: Bath, label: "Санвузлів", value: p.bathrooms },
  ];
  const amenities = [
    p.furnished && "Меблі",
    p.has_appliances && "Побутова техніка",
    p.has_balcony && "Балкон",
    p.has_parking && "Паркінг",
    ...p.amenities,
  ].filter((a): a is string => Boolean(a));

  return (
    <Container className="py-8 md:py-12">
      {isActive && <ViewTracker propertyId={p.id} />}

      {!isActive && (
        <p className="mb-6 rounded-2xl bg-amber-100 px-5 py-3 text-sm text-amber-900">
          Це оголошення не опубліковане: {STATUS_LABEL[p.status] ?? p.status}. Його бачите лише ви та модератори.
        </p>
      )}

      <Gallery images={images} title={p.title} />

      <div className="mt-10 grid gap-12 lg:grid-cols-[1fr_22rem]">
        <div>
          <p className="text-sm font-medium text-accent">{PROPERTY_TYPE_LABEL[p.property_type] ?? "Житло"}</p>
          <h1 className="mt-2 font-serif text-4xl leading-tight tracking-tight text-balance md:text-5xl">{p.title}</h1>
          <p className="mt-3 text-lg text-foreground/70">{address}</p>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            <FavoriteButton propertyId={p.id} userId={user?.id ?? null} initial={Boolean(favorite.data)} />
            <CompareToggle id={p.id} variant="button" />
            {stats && <p className="text-sm text-muted">{stats.views_count} переглядів · {stats.favorites_count} в обраному</p>}
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-y-8 border-y border-line py-8 sm:grid-cols-4">
            {facts.map(({ icon: Icon, label, value }) => (
              <div key={label}>
                <dt className="flex items-center gap-2 text-sm text-muted">
                  <Icon className="size-4" aria-hidden="true" /> {label}
                </dt>
                <dd className="mt-1 font-serif text-2xl">{value}</dd>
              </div>
            ))}
          </dl>

          {p.description && (
            <section className="mt-10">
              <h2 className="font-serif text-2xl">Опис</h2>
              <p className="mt-4 whitespace-pre-line leading-relaxed text-foreground/80">{p.description}</p>
            </section>
          )}

          {amenities.length > 0 && (
            <section className="mt-10">
              <h2 className="font-serif text-2xl">Зручності</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {amenities.map((a) => (
                  <li key={a} className="rounded-full bg-accent-soft px-4 py-2 text-sm text-accent">
                    {a}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <h2 className="font-serif text-2xl">Умови оренди</h2>
            <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
              {[
                ["Доступно з", p.available_from ? formatDate(p.available_from) : "Одразу"],
                ["Мінімальний термін", `${p.min_lease_months} міс.`],
                ["Депозит", p.deposit_uah ? formatPrice(p.deposit_uah) : "Без депозиту"],
                ["Комунальні", p.utilities_included ? "Включені в ціну" : "Окремо"],
                ["Опалення", p.heating ? (HEATING_LABEL[p.heating] ?? p.heating) : "Не вказано"],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-6 py-3.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-6 py-3.5">
                <dt className="text-muted">Можна з тваринами</dt>
                <dd className="font-medium"><Yes value={p.pets_allowed} /></dd>
              </div>
              <div className="flex justify-between gap-6 py-3.5">
                <dt className="text-muted">Можна з дітьми</dt>
                <dd className="font-medium"><Yes value={p.children_allowed} /></dd>
              </div>
            </dl>
          </section>

          {coords && (
            <section className="mt-10">
              <h2 className="mb-4 font-serif text-2xl">Розташування</h2>
              <LocationMap lat={coords.lat} lng={coords.lng} />
            </section>
          )}

          {owner && (
            <section className="mt-10 flex items-center gap-4 rounded-3xl bg-accent-soft/60 p-6">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-2xl uppercase text-white">
                {owner.full_name.charAt(0) || "?"}
              </span>
              <div>
                <p className="flex items-center gap-2 font-medium">
                  {owner.full_name || "Власник"}
                  {owner.is_verified && <BadgeCheck className="size-5 text-accent" aria-label="Верифікований власник" />}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                  {p.owner_type === "agency" && <Building2 className="size-4" aria-hidden="true" />}
                  {p.owner_type === "agency" ? (owner.agency_name ?? "Агентство") : "Власник"} · на платформі з{" "}
                  {new Date(owner.created_at).getFullYear()}
                </p>
              </div>
            </section>
          )}

          <div className="mt-8">
            <ReportButton propertyId={p.id} userId={user?.id ?? null} />
          </div>
        </div>

        <aside className="lg:sticky lg:top-28 lg:self-start">
          <ContactBox propertyId={p.id} price={p.price_uah} userId={user?.id ?? null} isOwner={isOwner} isActive={isActive} />
        </aside>
      </div>

      {similar.length > 0 && (
        <section className="mt-20">
          <h2 className="font-serif text-3xl tracking-tight md:text-4xl">Схожі оголошення</h2>
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <PropertyCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </Container>
  );
}

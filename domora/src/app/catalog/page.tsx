import type { Metadata } from "next";
import Link from "next/link";
import { FilterPanel } from "@/components/catalog/filter-panel";
import { Pagination } from "@/components/catalog/pagination";
import { SaveSearch } from "@/components/catalog/save-search";
import { Toolbar } from "@/components/catalog/toolbar";
import { CatalogMap } from "@/components/map/catalog-map";
import { PropertyCard } from "@/components/property/property-card";
import { buttonStyles } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { searchCatalog } from "@/lib/data/catalog";
import { PAGE_SIZE, parseFilters, toQuery } from "@/lib/search/filters";
import { plural } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const f = parseFilters(await searchParams);
  return {
    title: f.city ? `Оренда житла: ${f.city}` : "Каталог житла",
    description: "Квартири, будинки та кімнати для довгострокової оренди з фільтрами, картою та сортуванням.",
    alternates: { canonical: "/catalog" },
  };
}

export default async function CatalogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const filters = parseFilters(await searchParams);
  const { items, total, configured, failed } = await searchCatalog(filters);
  const query = toQuery(filters);
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const isMap = filters.view === "map";

  return (
    <Container className="py-8 md:py-12">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl tracking-tight md:text-5xl">
            {filters.city ? `Оренда житла · ${filters.city}` : "Оренда житла"}
          </h1>
          <p className="mt-2 text-muted" aria-live="polite">
            {total} {plural(total, ["оголошення", "оголошення", "оголошень"])}
          </p>
        </div>
        <SaveSearch key={query} filters={filters} />
      </header>

      <div className="grid gap-8 lg:grid-cols-[18rem_1fr] lg:gap-12">
        <div>
          <FilterPanel key={query} initialQuery={query} />
        </div>

        <section aria-label="Результати пошуку" className="min-w-0">
          <div className="mb-6 flex justify-end">
            <Toolbar query={query} sort={filters.sort} view={filters.view} />
          </div>

          {isMap ? (
            <CatalogMap query={toQuery(filters, { page: 1 })} />
          ) : items.length > 0 ? (
            <div className={filters.view === "list" ? "grid gap-8" : "grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3"}>
              {items.map((item, i) => (
                <PropertyCard key={item.id} item={item} priority={i < 3} layout={filters.view === "list" ? "list" : "grid"} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-line px-6 py-16 text-center">
              <p className="font-serif text-2xl">
                {failed ? "Не вдалося завантажити оголошення" : !configured ? "Supabase ще не підключено" : "Нічого не знайдено"}
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted">
                {failed
                  ? "Спробуйте оновити сторінку трохи пізніше."
                  : !configured
                    ? "Додайте змінні NEXT_PUBLIC_SUPABASE_URL і NEXT_PUBLIC_SUPABASE_ANON_KEY у .env.local."
                    : "Спробуйте змінити або скинути фільтри."}
              </p>
              {configured && !failed && (
                <Link href="/catalog" className={buttonStyles({ variant: "secondary", className: "mt-6" })}>
                  Скинути фільтри
                </Link>
              )}
            </div>
          )}

          {!isMap && <Pagination filters={filters} totalPages={totalPages} />}
        </section>
      </div>
    </Container>
  );
}

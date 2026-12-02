import { toQuery, type CatalogFilters } from "@/lib/search/filters";

/**
 * Що зберігаємо в saved_searches.filters (jsonb). Ключі city, district, property_type, price_*, rooms_*
 * читає SQL-тригер notify_saved_search_matches; query дозволяє відкрити пошук у каталозі точно як було.
 */
export function savedSearchFilters(f: CatalogFilters): Record<string, string | number> {
  const out: Record<string, string | number> = { query: toQuery(f, { page: 1, view: "grid" }) };
  if (f.city) out.city = f.city;
  if (f.district) out.district = f.district;
  if (f.priceMin !== undefined) out.price_min = f.priceMin;
  if (f.priceMax !== undefined) out.price_max = f.priceMax;
  if (f.rooms.length) {
    out.rooms_min = Math.min(...f.rooms);
    if (!f.rooms.includes(4)) out.rooms_max = Math.max(...f.rooms); // 4 означає «4 і більше»
  }
  if (f.types.length === 1) out.property_type = f.types[0];
  return out;
}

export function defaultSearchName(f: CatalogFilters): string {
  const parts = [
    f.city ?? "Усі міста",
    f.rooms.length ? `${f.rooms.map((r) => (r === 4 ? "4+" : r)).join("/")} кім.` : null,
    f.priceMax !== undefined ? `до ${f.priceMax} ₴` : null,
  ].filter(Boolean);
  return parts.join(", ").slice(0, 80);
}

type Saved = Record<string, unknown>;

export function describeSearch(filters: Saved): string {
  const n = (k: string) => (typeof filters[k] === "number" ? (filters[k] as number) : undefined);
  const parts: string[] = [];
  if (typeof filters.city === "string") parts.push(filters.city);
  if (typeof filters.district === "string") parts.push(filters.district);
  const [min, max] = [n("rooms_min"), n("rooms_max")];
  if (min !== undefined) parts.push(max === undefined ? `від ${min} кім.` : min === max ? `${min} кім.` : `${min}–${max} кім.`);
  const [pmin, pmax] = [n("price_min"), n("price_max")];
  if (pmin !== undefined || pmax !== undefined) parts.push(`${pmin ?? 0}–${pmax ?? "…"} ₴`);
  return parts.join(" · ") || "Без обмежень";
}

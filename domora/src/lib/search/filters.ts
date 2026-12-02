import { HEATING, PROPERTY_TYPES, SORT_OPTIONS } from "@/lib/constants";

export const PAGE_SIZE = 12;

export type SortKey = (typeof SORT_OPTIONS)[number]["value"];
type SP = Record<string, string | string[] | undefined>;

export type CatalogFilters = {
  city?: string;
  district?: string;
  q?: string;
  priceMin?: number;
  priceMax?: number;
  rooms: number[];
  types: string[];
  areaMin?: number;
  areaMax?: number;
  bathrooms?: number;
  floorMin?: number;
  floorMax?: number;
  totalFloorsMin?: number;
  furnished: boolean;
  appliances: boolean;
  balcony: boolean;
  parking: boolean;
  pets: boolean;
  children: boolean;
  heating?: string;
  owner?: "owner" | "agency";
  sinceDays?: number;
  sort: SortKey;
  page: number;
  view: "grid" | "list" | "map";
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

function num(v: string | string[] | undefined, min: number, max: number): number | undefined {
  const s = first(v);
  if (!s) return undefined;
  const n = Number(s);
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
}

function text(v: string | string[] | undefined, max = 80): string | undefined {
  const s = first(v)?.trim();
  return s ? s.slice(0, max) : undefined;
}

const list = (v: string | string[] | undefined) =>
  (first(v) ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Єдине місце розбору й валідації параметрів URL каталогу (на сервері) */
export function parseFilters(sp: SP): CatalogFilters {
  const typeValues: string[] = PROPERTY_TYPES.map((t) => t.value);
  const heatingValues: string[] = HEATING.map((h) => h.value);
  const sortValues: string[] = SORT_OPTIONS.map((s) => s.value);
  const sort = first(sp.sort);
  const heating = first(sp.heating);
  const owner = first(sp.owner);

  return {
    city: text(sp.city),
    district: text(sp.district),
    q: text(sp.q, 100),
    priceMin: num(sp.price_min, 0, 10_000_000),
    priceMax: num(sp.price_max, 0, 10_000_000),
    rooms: list(sp.rooms)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 4),
    types: list(sp.type).filter((t) => typeValues.includes(t)),
    areaMin: num(sp.area_min, 0, 2000),
    areaMax: num(sp.area_max, 0, 2000),
    bathrooms: num(sp.baths, 1, 10),
    floorMin: num(sp.floor_min, -2, 100),
    floorMax: num(sp.floor_max, -2, 100),
    totalFloorsMin: num(sp.tf_min, 1, 100),
    furnished: first(sp.furnished) === "1",
    appliances: first(sp.appliances) === "1",
    balcony: first(sp.balcony) === "1",
    parking: first(sp.parking) === "1",
    pets: first(sp.pets) === "1",
    children: first(sp.children) === "1",
    heating: heating && heatingValues.includes(heating) ? heating : undefined,
    owner: owner === "owner" || owner === "agency" ? owner : undefined,
    sinceDays: [1, 7, 30].includes(Number(first(sp.since))) ? Number(first(sp.since)) : undefined,
    sort: (sort && sortValues.includes(sort) ? sort : "newest") as SortKey,
    page: num(sp.page, 1, 1000) ?? 1,
    view: first(sp.view) === "list" ? "list" : first(sp.view) === "map" ? "map" : "grid",
  };
}

/** Фільтри → рядок запиту для URL (без значень за замовчуванням) */
export function toQuery(f: CatalogFilters, overrides: Partial<CatalogFilters> = {}): string {
  const x = { ...f, ...overrides };
  const p = new URLSearchParams();
  const set = (k: string, v: string | number | undefined) => v !== undefined && v !== "" && p.set(k, String(v));
  set("city", x.city);
  set("district", x.district);
  set("q", x.q);
  set("price_min", x.priceMin);
  set("price_max", x.priceMax);
  if (x.rooms.length) p.set("rooms", x.rooms.join(","));
  if (x.types.length) p.set("type", x.types.join(","));
  set("area_min", x.areaMin);
  set("area_max", x.areaMax);
  set("baths", x.bathrooms);
  set("floor_min", x.floorMin);
  set("floor_max", x.floorMax);
  set("tf_min", x.totalFloorsMin);
  (["furnished", "appliances", "balcony", "parking", "pets", "children"] as const).forEach((k) => x[k] && p.set(k, "1"));
  set("heating", x.heating);
  set("owner", x.owner);
  set("since", x.sinceDays);
  if (x.sort !== "newest") p.set("sort", x.sort);
  if (x.view !== "grid") p.set("view", x.view);
  if (x.page > 1) p.set("page", String(x.page));
  return p.toString();
}

/** Фільтри → параметри RPC search_properties */
export function toRpcParams(f: CatalogFilters) {
  return {
    p_city: f.city ?? null,
    p_district: f.district ?? null,
    p_query: f.q ?? null,
    p_price_min: f.priceMin ?? null,
    p_price_max: f.priceMax ?? null,
    p_rooms: f.rooms.length ? f.rooms : null,
    p_types: f.types.length ? f.types : null,
    p_area_min: f.areaMin ?? null,
    p_area_max: f.areaMax ?? null,
    p_bathrooms_min: f.bathrooms ?? null,
    p_floor_min: f.floorMin ?? null,
    p_floor_max: f.floorMax ?? null,
    p_total_floors_min: f.totalFloorsMin ?? null,
    p_furnished: f.furnished || null,
    p_appliances: f.appliances || null,
    p_balcony: f.balcony || null,
    p_parking: f.parking || null,
    p_pets: f.pets || null,
    p_children: f.children || null,
    p_heating: f.heating ?? null,
    p_owner_type: f.owner ?? null,
    p_published_since: f.sinceDays ? new Date(Date.now() - f.sinceDays * 86_400_000).toISOString() : null,
    p_sort: f.sort,
    p_limit: PAGE_SIZE,
    p_offset: (f.page - 1) * PAGE_SIZE,
  };
}

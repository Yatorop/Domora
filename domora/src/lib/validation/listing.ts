import { z } from "zod";
import { CITIES } from "@/lib/constants";
import type { PropertyDetail } from "@/lib/data/property";

const blank = (v: string) => v.trim() === "";
const toNum = (v: string) => Number(v.replace(",", "."));

const int = (min: number, max: number, msg: string) =>
  z.string().refine((v) => !blank(v) && Number.isInteger(toNum(v)) && toNum(v) >= min && toNum(v) <= max, msg);
const optInt = (min: number, max: number, msg: string) =>
  z.string().refine((v) => blank(v) || (Number.isInteger(toNum(v)) && toNum(v) >= min && toNum(v) <= max), msg);
const dec = (min: number, max: number, msg: string) =>
  z.string().refine((v) => !blank(v) && Number.isFinite(toNum(v)) && toNum(v) >= min && toNum(v) <= max, msg);

// Числа тримаємо рядками (так працюють <input>), у число перетворює toPayload()
export const listingSchema = z
  .object({
    propertyType: z.enum(["apartment", "house", "room", "studio", "townhouse"]),
    ownerType: z.enum(["owner", "agency"]),
    city: z.string().refine((v) => (CITIES as readonly string[]).includes(v), "Оберіть місто зі списку"),
    district: z.string().trim().max(80, "Занадто довго"),
    street: z.string().trim().min(2, "Вкажіть вулицю").max(120, "Занадто довго"),
    houseNumber: z.string().trim().max(20, "Занадто довго"),
    lat: z.string().refine((v) => v === "" || (Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 90), "Некоректна широта"),
    lng: z.string().refine((v) => v === "" || (Number.isFinite(Number(v)) && Math.abs(Number(v)) <= 180), "Некоректна довгота"),
    rooms: int(1, 20, "Від 1 до 20"),
    areaTotal: dec(5, 2000, "Від 5 до 2000 м²"),
    bathrooms: int(0, 10, "Від 0 до 10"),
    floor: optInt(-2, 100, "Від -2 до 100"),
    totalFloors: optInt(1, 100, "Від 1 до 100"),
    furnished: z.boolean(),
    hasAppliances: z.boolean(),
    hasBalcony: z.boolean(),
    hasParking: z.boolean(),
    petsAllowed: z.boolean(),
    childrenAllowed: z.boolean(),
    heating: z.enum(["", "central", "individual_gas", "electric", "autonomous", "none"]),
    amenities: z.string().max(800, "Занадто довго"),
    priceUah: int(500, 10_000_000, "Від 500 ₴"),
    depositUah: optInt(0, 10_000_000, "Некоректна сума"),
    utilitiesIncluded: z.boolean(),
    minLeaseMonths: int(1, 120, "Від 1 до 120 міс."),
    availableFrom: z.string().refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Некоректна дата"),
    title: z.string().trim().min(10, "Щонайменше 10 символів").max(140, "Не більше 140 символів"),
    description: z.string().trim().min(30, "Опишіть житло детальніше (від 30 символів)").max(5000, "Не більше 5000 символів"),
  })
  .refine((v) => blank(v.floor) || blank(v.totalFloors) || toNum(v.floor) <= toNum(v.totalFloors), {
    message: "Поверх не може бути більшим за поверховість",
    path: ["floor"],
  });

export type ListingForm = z.infer<typeof listingSchema>;

export const STEPS = ["Тип", "Адреса", "Характеристики", "Ціна й умови", "Опис", "Фото", "Перегляд", "Публікація"] as const;

export const STEP_FIELDS: (keyof ListingForm)[][] = [
  ["propertyType", "ownerType"],
  ["city", "district", "street", "houseNumber", "lat", "lng"],
  ["rooms", "areaTotal", "bathrooms", "floor", "totalFloors", "heating", "amenities"],
  ["priceUah", "depositUah", "minLeaseMonths", "availableFrom"],
  ["title", "description"],
  [],
  [],
  [],
];

export function floorProblem(v: ListingForm): boolean {
  return !blank(v.floor) && !blank(v.totalFloors) && toNum(v.floor) > toNum(v.totalFloors);
}

export function parseTags(s: string): string[] {
  return [...new Set(s.split(",").map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
}

export function defaultListingValues(ownerType: "owner" | "agency" = "owner"): ListingForm {
  return {
    propertyType: "apartment",
    ownerType,
    city: "",
    district: "",
    street: "",
    houseNumber: "",
    lat: "",
    lng: "",
    rooms: "1",
    areaTotal: "",
    bathrooms: "1",
    floor: "",
    totalFloors: "",
    furnished: false,
    hasAppliances: false,
    hasBalcony: false,
    hasParking: false,
    petsAllowed: false,
    childrenAllowed: true,
    heating: "",
    amenities: "",
    priceUah: "",
    depositUah: "",
    utilitiesIncluded: false,
    minLeaseMonths: "6",
    availableFrom: "",
    title: "",
    description: "",
  };
}

export function propertyToForm(p: PropertyDetail, coords?: { lat: number; lng: number } | null): ListingForm {
  const s = (v: number | string | null | undefined) => (v === null || v === undefined ? "" : String(v));
  return {
    propertyType: p.property_type as ListingForm["propertyType"],
    ownerType: p.owner_type as ListingForm["ownerType"],
    city: p.city,
    district: p.district ?? "",
    street: p.street ?? "",
    houseNumber: p.house_number ?? "",
    lat: coords ? String(coords.lat) : "",
    lng: coords ? String(coords.lng) : "",
    rooms: s(p.rooms),
    areaTotal: s(Number(p.area_total)),
    bathrooms: s(p.bathrooms),
    floor: s(p.floor),
    totalFloors: s(p.total_floors),
    furnished: p.furnished,
    hasAppliances: p.has_appliances,
    hasBalcony: p.has_balcony,
    hasParking: p.has_parking,
    petsAllowed: p.pets_allowed,
    childrenAllowed: p.children_allowed,
    heating: (p.heating ?? "") as ListingForm["heating"],
    amenities: p.amenities.join(", "),
    priceUah: s(p.price_uah),
    depositUah: s(p.deposit_uah),
    utilitiesIncluded: p.utilities_included,
    minLeaseMonths: s(p.min_lease_months),
    availableFrom: p.available_from ?? "",
    title: p.title,
    description: p.description,
  };
}

/** Значення форми → колонки таблиці properties (лише ті, на які є GRANT для authenticated) */
export function toPayload(v: ListingForm) {
  const opt = (x: string) => (blank(x) ? null : toNum(x));
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    property_type: v.propertyType,
    owner_type: v.ownerType,
    city: v.city,
    district: v.district.trim() || null,
    street: v.street.trim(),
    house_number: v.houseNumber.trim() || null,
    // EWKT: PostgREST приводить до geography. Тригер БД заокруглює до ~165 м.
    location: !blank(v.lat) && !blank(v.lng) ? `SRID=4326;POINT(${toNum(v.lng)} ${toNum(v.lat)})` : null,
    rooms: toNum(v.rooms),
    area_total: toNum(v.areaTotal),
    bathrooms: toNum(v.bathrooms),
    floor: opt(v.floor),
    total_floors: opt(v.totalFloors),
    price_uah: toNum(v.priceUah),
    deposit_uah: opt(v.depositUah),
    utilities_included: v.utilitiesIncluded,
    min_lease_months: toNum(v.minLeaseMonths),
    available_from: v.availableFrom || null,
    furnished: v.furnished,
    has_appliances: v.hasAppliances,
    has_balcony: v.hasBalcony,
    has_parking: v.hasParking,
    pets_allowed: v.petsAllowed,
    children_allowed: v.childrenAllowed,
    heating: v.heating || null,
    amenities: parseTags(v.amenities),
  };
}

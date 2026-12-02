import { describe, expect, it } from "vitest";
import { defaultListingValues, floorProblem, listingSchema, parseTags, toPayload, type ListingForm } from "./listing";

const valid = (over: Partial<ListingForm> = {}): ListingForm => ({
  ...defaultListingValues(),
  city: "Львів",
  street: "Шевченка",
  areaTotal: "54,5",
  priceUah: "15000",
  title: "Світла двокімнатна біля парку",
  description: "Окрема спальня, свіжий ремонт, поряд парк і зупинка громадського транспорту.",
  ...over,
});
const fails = (over: Partial<ListingForm>) => listingSchema.safeParse(valid(over)).success === false;

describe("listingSchema", () => {
  it("приймає коректну форму", () => {
    expect(listingSchema.safeParse(valid()).success).toBe(true);
  });
  it("відхиляє некоректні значення", () => {
    expect(fails({ priceUah: "100" })).toBe(true);
    expect(fails({ priceUah: "" })).toBe(true);
    expect(fails({ title: "Коротко" })).toBe(true);
    expect(fails({ description: "Замало тексту" })).toBe(true);
    expect(fails({ city: "Лондон" })).toBe(true);
    expect(fails({ areaTotal: "abc" })).toBe(true);
    expect(fails({ rooms: "0" })).toBe(true);
    expect(fails({ rooms: "2.5" })).toBe(true);
    expect(fails({ lat: "95", lng: "24" })).toBe(true);
    expect(fails({ availableFrom: "завтра" })).toBe(true);
  });
  it("не дозволяє поверх більший за поверховість", () => {
    expect(fails({ floor: "9", totalFloors: "5" })).toBe(true);
    expect(floorProblem(valid({ floor: "9", totalFloors: "5" }))).toBe(true);
    expect(floorProblem(valid({ floor: "3", totalFloors: "5" }))).toBe(false);
    expect(floorProblem(valid({ floor: "3", totalFloors: "" }))).toBe(false);
  });
  it("необов'язкові поля можуть бути порожніми", () => {
    expect(listingSchema.safeParse(valid({ floor: "", totalFloors: "", depositUah: "", lat: "", lng: "", heating: "" })).success).toBe(true);
  });
});

describe("toPayload", () => {
  it("перетворює рядки на числа й порожні необов'язкові на null", () => {
    const p = toPayload(valid({ title: "  Світла двокімнатна біля парку  " }));
    expect(p.area_total).toBe(54.5);
    expect(p.price_uah).toBe(15000);
    expect(p.deposit_uah).toBeNull();
    expect(p.floor).toBeNull();
    expect(p.available_from).toBeNull();
    expect(p.heating).toBeNull();
    expect(p.location).toBeNull();
    expect(p.title).toBe("Світла двокімнатна біля парку");
  });
  it("формує EWKT для координат (довгота першою)", () => {
    expect(toPayload(valid({ lat: "49.84", lng: "24.03" })).location).toBe("SRID=4326;POINT(24.03 49.84)");
  });
  it("не передає службових колонок, на які немає GRANT", () => {
    const keys = Object.keys(toPayload(valid()));
    for (const forbidden of ["id", "owner_id", "status", "is_featured", "boosted_until", "moderation_note", "published_at"]) {
      expect(keys).not.toContain(forbidden);
    }
  });
});

describe("parseTags", () => {
  it("прибирає дублі, порожні елементи, обмежує кількість і довжину", () => {
    expect(parseTags("wifi, wifi , кондиціонер,, ")).toEqual(["wifi", "кондиціонер"]);
    expect(parseTags(Array.from({ length: 30 }, (_, i) => `t${i}`).join(","))).toHaveLength(20);
    expect(parseTags("а".repeat(100))[0]).toHaveLength(40);
  });
});

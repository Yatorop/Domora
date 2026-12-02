import { describe, expect, it } from "vitest";
import { parseFilters } from "./filters";
import { defaultSearchName, describeSearch, savedSearchFilters } from "./saved";

describe("savedSearchFilters", () => {
  it("зберігає ключі, які читає SQL-тригер", () => {
    const s = savedSearchFilters(parseFilters({ city: "Львів", rooms: "1,2", price_max: "20000", type: "apartment" }));
    expect(s.city).toBe("Львів");
    expect(s.rooms_min).toBe(1);
    expect(s.rooms_max).toBe(2);
    expect(s.price_max).toBe(20000);
    expect(s.property_type).toBe("apartment");
  });

  it("'4' означає «4 і більше»: верхньої межі немає", () => {
    const s = savedSearchFilters(parseFilters({ rooms: "2,4" }));
    expect(s.rooms_min).toBe(2);
    expect("rooms_max" in s).toBe(false);
  });

  it("кілька типів не звужують сповіщення до одного", () => {
    expect("property_type" in savedSearchFilters(parseFilters({ type: "apartment,house" }))).toBe(false);
  });

  it("query не містить сторінки й режиму перегляду", () => {
    const q = String(savedSearchFilters(parseFilters({ city: "Київ", page: "3", view: "list" })).query);
    expect(q).toContain("city=");
    expect(q).not.toContain("page=");
    expect(q).not.toContain("view=");
  });
});

describe("describeSearch / defaultSearchName", () => {
  it("описує збережений пошук", () => {
    expect(describeSearch({ city: "Львів", rooms_min: 2, rooms_max: 2, price_max: 15000 })).toBe("Львів · 2 кім. · 0–15000 ₴");
    expect(describeSearch({ rooms_min: 3 })).toBe("від 3 кім.");
    expect(describeSearch({})).toBe("Без обмежень");
  });

  it("формує назву за замовчуванням", () => {
    expect(defaultSearchName(parseFilters({}))).toBe("Усі міста");
    expect(defaultSearchName(parseFilters({ city: "Київ", rooms: "2,4", price_max: "20000" }))).toBe("Київ, 2/4+ кім., до 20000 ₴");
    expect(defaultSearchName(parseFilters({ city: "а".repeat(80), rooms: "1" })).length <= 80).toBe(true);
  });
});

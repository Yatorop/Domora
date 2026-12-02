import { describe, expect, it } from "vitest";
import { PAGE_SIZE, parseFilters, toQuery, toRpcParams } from "./filters";

describe("parseFilters", () => {
  it("повертає значення за замовчуванням для порожнього URL", () => {
    const f = parseFilters({});
    expect(f.city).toBeUndefined();
    expect(f.rooms).toEqual([]);
    expect(f.types).toEqual([]);
    expect(f.furnished).toBe(false);
    expect(f.sort).toBe("newest");
    expect(f.page).toBe(1);
    expect(f.view).toBe("grid");
  });

  it("відкидає некоректні числа й виходи за межі", () => {
    expect(parseFilters({ price_min: "-5" }).priceMin).toBeUndefined();
    expect(parseFilters({ price_min: "abc" }).priceMin).toBeUndefined();
    expect(parseFilters({ price_max: "99999999999" }).priceMax).toBeUndefined();
    expect(parseFilters({ price_min: "15000", price_max: "30000" }).priceMin).toBe(15000);
    expect(parseFilters({ baths: "11" }).bathrooms).toBeUndefined();
  });

  it("залишає лише допустимі кімнати (1–4)", () => {
    expect(parseFilters({ rooms: "1,2,9,x,4,0" }).rooms).toEqual([1, 2, 4]);
  });

  it("пропускає лише відомі типи нерухомості", () => {
    expect(parseFilters({ type: "apartment,evil,house" }).types).toEqual(["apartment", "house"]);
  });

  it("валідує опалення, сортування, власника, період", () => {
    expect(parseFilters({ heating: "lava" }).heating).toBeUndefined();
    expect(parseFilters({ heating: "central" }).heating).toBe("central");
    expect(parseFilters({ sort: "'; drop table properties;--" }).sort).toBe("newest");
    expect(parseFilters({ sort: "price_asc" }).sort).toBe("price_asc");
    expect(parseFilters({ owner: "agency" }).owner).toBe("agency");
    expect(parseFilters({ owner: "x" }).owner).toBeUndefined();
    expect(parseFilters({ since: "7" }).sinceDays).toBe(7);
    expect(parseFilters({ since: "5" }).sinceDays).toBeUndefined();
  });

  it("обмежує сторінку й перемикач вигляду", () => {
    expect(parseFilters({ page: "0" }).page).toBe(1);
    expect(parseFilters({ page: "7" }).page).toBe(7);
    expect(parseFilters({ page: "99999" }).page).toBe(1);
    expect(parseFilters({ view: "map" }).view).toBe("map");
    expect(parseFilters({ view: "xxx" }).view).toBe("grid");
  });

  it("бере перше значення, якщо параметр повторюється, і обрізає довгий текст", () => {
    expect(parseFilters({ city: ["Київ", "Львів"] }).city).toBe("Київ");
    expect(parseFilters({ q: "а".repeat(500) }).q).toHaveLength(100);
  });

  it("прапорці приймають лише '1'", () => {
    expect(parseFilters({ furnished: "1" }).furnished).toBe(true);
    expect(parseFilters({ furnished: "true" }).furnished).toBe(false);
  });
});

describe("toQuery", () => {
  it("не додає значень за замовчуванням", () => {
    expect(toQuery(parseFilters({}))).toBe("");
  });

  it("робить round-trip: parse(toQuery(f)) повертає ті самі фільтри", () => {
    const f = parseFilters({
      city: "Київ", rooms: "2,3", type: "apartment", price_max: "25000", pets: "1", sort: "price_desc", page: "3", view: "list",
    });
    const again = parseFilters(Object.fromEntries(new URLSearchParams(toQuery(f))));
    expect(again).toEqual(f);
  });

  it("override page: 1 прибирає параметр page", () => {
    const f = parseFilters({ page: "4", city: "Львів" });
    expect(toQuery(f, { page: 1 })).toBe("city=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2");
  });
});

describe("toRpcParams", () => {
  it("порожні фільтри перетворює на null", () => {
    const p = toRpcParams(parseFilters({}));
    expect(p.p_city).toBeNull();
    expect(p.p_rooms).toBeNull();
    expect(p.p_types).toBeNull();
    expect(p.p_furnished).toBeNull();
    expect(p.p_published_since).toBeNull();
    expect(p.p_limit).toBe(PAGE_SIZE);
    expect(p.p_offset).toBe(0);
    expect(p.p_sort).toBe("newest");
  });

  it("рахує зсув пагінації", () => {
    expect(toRpcParams(parseFilters({ page: "3" })).p_offset).toBe(2 * PAGE_SIZE);
  });

  it("передає кімнати, прапорці та дату публікації", () => {
    const p = toRpcParams(parseFilters({ rooms: "2,3", furnished: "1", since: "7" }));
    expect(p.p_rooms).toEqual([2, 3]);
    expect(p.p_furnished).toBe(true);
    const days = (Date.now() - new Date(p.p_published_since as string).getTime()) / 86_400_000;
    expect(days).toBeGreaterThan(6.99);
    expect(days).toBeLessThan(7.01);
  });
});

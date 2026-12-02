import { describe, expect, it } from "vitest";
import { formatPrice, plural, safeNext } from "./utils";

describe("safeNext (захист від open redirect)", () => {
  it("пропускає внутрішні шляхи", () => {
    expect(safeNext("/account/profile")).toBe("/account/profile");
    expect(safeNext("/catalog?city=Київ")).toBe("/catalog?city=Київ");
  });
  it("блокує зовнішні адреси й обхідні прийоми", () => {
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext("javascript:alert(1)")).toBe("/");
    expect(safeNext(null)).toBe("/");
    expect(safeNext(undefined)).toBe("/");
    expect(safeNext("")).toBe("/");
  });
});

describe("plural (українська множина)", () => {
  const f: [string, string, string] = ["квартира", "квартири", "квартир"];
  it.each([
    [0, "квартир"], [1, "квартира"], [2, "квартири"], [4, "квартири"], [5, "квартир"],
    [11, "квартир"], [12, "квартир"], [14, "квартир"], [21, "квартира"], [22, "квартири"],
    [101, "квартира"], [111, "квартир"], [112, "квартир"],
  ])("%i → %s", (n, word) => {
    expect(plural(n, f)).toBe(word);
  });
});

describe("formatPrice", () => {
  it("форматує гривні з розділювачем тисяч", () => {
    expect(formatPrice(15000)).toMatch(/^15\s000 ₴$/);
    expect(formatPrice(500)).toBe("500 ₴");
  });
});

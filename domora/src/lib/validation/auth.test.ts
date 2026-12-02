import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema, resetSchema } from "./auth";

const reg = (over: Record<string, unknown> = {}) => ({
  fullName: "Олена Коваль",
  email: "olena@example.com",
  password: "Secret123",
  accountType: "tenant",
  ...over,
});

describe("registerSchema", () => {
  it("приймає коректні дані", () => {
    expect(registerSchema.safeParse(reg()).success).toBe(true);
  });
  it("не дозволяє зареєструватися як admin (захист від ескалації прав)", () => {
    expect(registerSchema.safeParse(reg({ accountType: "admin" })).success).toBe(false);
    expect(registerSchema.safeParse(reg({ accountType: "owner" })).success).toBe(true);
    expect(registerSchema.safeParse(reg({ accountType: "realtor" })).success).toBe(true);
  });
  it("перевіряє складність пароля", () => {
    expect(registerSchema.safeParse(reg({ password: "short1" })).success).toBe(false);
    expect(registerSchema.safeParse(reg({ password: "onlyletters" })).success).toBe(false);
    expect(registerSchema.safeParse(reg({ password: "12345678" })).success).toBe(false);
    expect(registerSchema.safeParse(reg({ password: "a1".repeat(40) })).success).toBe(false);
  });
  it("нормалізує email", () => {
    const r = registerSchema.safeParse(reg({ email: "  Olena@Example.COM " }));
    expect(r.success && r.data.email).toBe("olena@example.com");
    expect(registerSchema.safeParse(reg({ email: "not-an-email" })).success).toBe(false);
  });
});

describe("loginSchema / resetSchema", () => {
  it("вимагає пароль", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
  it("перевіряє збіг паролів", () => {
    const bad = resetSchema.safeParse({ password: "Secret123", confirm: "Secret124" });
    expect(bad.success).toBe(false);
    expect(resetSchema.safeParse({ password: "Secret123", confirm: "Secret123" }).success).toBe(true);
  });
});

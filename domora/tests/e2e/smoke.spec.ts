import { expect, test } from "@playwright/test";

// Димові тести: не потребують тестових даних, лише запущеного застосунку з .env.local.

test.describe("публічні сторінки", () => {
  test("головна завантажується, мова uk, є skip-link", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("lang", "uk");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Житло");
    await expect(page.getByRole("link", { name: "Перейти до вмісту" })).toBeAttached();
  });

  test("пошук на головній веде в каталог із параметрами", async ({ page }) => {
    await page.goto("/");
    await page.getByLabel("Місто").selectOption("Львів");
    await page.getByRole("button", { name: "Знайти" }).click();
    await expect(page).toHaveURL(/\/catalog\?city=%D0%9B%D1%8C%D0%B2%D1%96%D0%B2/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Львів");
  });

  test("каталог відкривається, перемикання вигляду працює", async ({ page }) => {
    await page.goto("/catalog");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Оренда житла");
    await page.getByRole("button", { name: "Список" }).click();
    await expect(page).toHaveURL(/view=list/);
  });

  test("некоректні параметри каталогу не ламають сторінку", async ({ page }) => {
    const res = await page.goto("/catalog?price_min=abc&sort=';drop&page=-5&rooms=99&type=evil");
    expect(res?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("неіснуюче оголошення дає 404", async ({ page }) => {
    const res = await page.goto("/property/not-a-uuid");
    expect(res?.status()).toBe(404);
    await expect(page.getByText("Сторінку не знайдено")).toBeVisible();
  });

  test("robots.txt і sitemap.xml доступні", async ({ request }) => {
    expect((await request.get("/robots.txt")).status()).toBe(200);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
  });
});

test.describe("захист маршрутів", () => {
  for (const path of ["/account/profile", "/account/listings/new", "/account/messages", "/admin"]) {
    test(`гість на ${path} потрапляє на вхід`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
    });
  }
});

test.describe("форми авторизації", () => {
  test("вхід: порожня форма показує помилки", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Увійти" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
  });

  test("реєстрація: слабкий пароль відхиляється, admin недоступний у виборі", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByText("Адмін", { exact: true })).toHaveCount(0);
    await page.getByLabel("Ім'я").fill("Тест Користувач");
    await page.getByLabel("Email").fill("test@example.com");
    await page.getByLabel("Пароль").fill("abc");
    await page.getByRole("button", { name: "Зареєструватися" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "щонайменше 8 символів" })).toBeVisible();
  });

  test("open redirect: next на зовнішній сайт ігнорується", async ({ page }) => {
    await page.goto("/login?next=https://evil.example");
    await expect(page.getByRole("heading", { name: "Вхід" })).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("мобільна навігація", () => {
  test("меню відкривається й закривається клавішею Escape", async ({ page, isMobile }) => {
    test.skip(!isMobile, "лише для мобільного профілю");
    await page.goto("/");
    await page.getByRole("button", { name: "Відкрити меню" }).click();
    await expect(page.getByRole("link", { name: "Каталог" }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Відкрити меню" })).toBeVisible();
  });
});

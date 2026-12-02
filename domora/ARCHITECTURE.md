# DOMORA — Архітектура (Етап 1)

## 1. Ключові рішення

| Тема | Рішення | Чому |
|---|---|---|
| Рендеринг | Next.js App Router, Server Components за замовчуванням, `"use client"` лише для інтерактиву | SEO, менше JS |
| Дані | Supabase JS (`@supabase/ssr`) + RPC `search_properties` | Фільтрація в БД, не на клієнті |
| Права | RLS + права на колонки + `security definer` RPC | Права перевіряє БД, а не інтерфейс |
| Адмін | Лише через `admin_*` RPC з перевіркою `is_admin()` | Ролі на сервері |
| Приватність адреси | У БД лише приблизна точка (округлена сервером до ~150 м) | Точні координати не витікають |
| Контакти власника | RPC `get_owner_contact`, лише для авторизованих | Захист від скрейпінгу |
| Чат | Supabase Realtime на `messages`, RLS фільтрує доступ | Чужі діалоги недоступні |
| Карта | MapLibre GL + тайли OpenStreetMap-сумісного провайдера (MapTiler/Stadia) | Без прив'язки до Mapbox-токена; PostGIS bbox-запити |
| Анти-спам | Ліміт 30 повідомлень/хв у БД; rate limit на server actions (Upstash Redis) | Критичні операції захищені |

## 2. Стек і залежності

```bash
npx create-next-app@latest domora --typescript --tailwind --app --src-dir --eslint
cd domora
npx shadcn@latest init
npm i @supabase/supabase-js @supabase/ssr zod react-hook-form @hookform/resolvers \
      @tanstack/react-query motion lucide-react maplibre-gl react-map-gl \
      @upstash/ratelimit @upstash/redis lenis clsx tailwind-merge sonner
npm i -D supabase vitest @playwright/test
```

## 3. Структура папок

```
src/
  app/
    (public)/
      page.tsx                    # головна
      catalog/page.tsx            # каталог (фільтри в URL, Grid/List/Map)
      property/[id]/page.tsx      # сторінка оголошення
    (auth)/
      login/ register/ forgot-password/ reset-password/
      auth/callback/route.ts      # OAuth + підтвердження email
    (account)/                    # захищено middleware
      account/profile/ favorites/ history/ messages/[id]/ saved-searches/
      account/listings/ listings/new/ listings/[id]/edit/ stats/
    admin/                        # захищено middleware + перевірка ролі на сервері
      users/ listings/ reports/ page.tsx (статистика)
    sitemap.ts  robots.ts  not-found.tsx  error.tsx
  components/
    ui/            # shadcn, кастомізовані
    layout/        # Header, Footer, MobileNav
    property/      # PropertyCard, Gallery, FilterPanel, MapView, ContactBox
    forms/         # multi-step wizard, поля
    chat/          # ConversationList, MessageThread
    motion/        # Reveal, PageTransition
  lib/
    supabase/ (client.ts, server.ts, middleware.ts, admin.ts*)
    validation/    # Zod-схеми (спільні для клієнта і server actions)
    search/        # parse/serialize фільтрів ↔ URL
    errors.ts  logger.ts  rate-limit.ts  utils.ts
  actions/         # server actions: auth, listings, favorites, chat, reports, admin
  types/database.ts  # генерується: supabase gen types
  middleware.ts
supabase/
  migrations/  seed.sql  config.toml
```
`*admin.ts` з service role використовується лише на сервері; ключ ніколи не потрапляє у `NEXT_PUBLIC_*`.

## 4. Маршрути та доступ

| Маршрут | Доступ |
|---|---|
| `/`, `/catalog`, `/property/[id]` | публічно |
| `/login`, `/register`, `/forgot-password` | лише гості |
| `/account/*` | авторизовані |
| `/account/listings/*`, `/account/stats` | owner / realtor |
| `/admin/*` | admin (middleware + `is_admin()` у кожному server action) |

## 5. Модель даних (скорочено, повний SQL у міграціях)

```
auth.users 1─1 profiles ─┬─< properties ─┬─< property_images
                         │               ├─1 property_stats (views, favorites)
                         │               ├─< property_views
                         │               ├─< reports
                         │               └─< conversations ─< messages
                         ├─< favorites >─ properties
                         ├─< saved_searches
                         └─< notifications
```

## 6. Модель безпеки

1. **Колонки**: користувач не може змінити `role`, `is_blocked`, `is_verified`, `is_featured`, `boosted_until`, лічильники — немає `GRANT UPDATE` на ці колонки.
2. **Модерація**: тригер `properties_guard` не дозволяє власнику виставити `active`; кожна правка власника повертає оголошення в `pending`.
3. **Адмін**: роль `admin` призначається лише вручну через SQL (див. нижче). Реєстрація з metadata не може створити адміна.
4. **Чат**: `messages` читаються лише учасниками діалогу; оновити можна лише `read_at` чужих повідомлень.
5. **Файли**: bucket-и з лімітом розміру та MIME; запис лише у папку `<user_id>/`.
6. **Заблоковані**: `is_active_user()` блокує запис (оголошення, повідомлення, скарги, обране, файли).

## 7. Що налаштовуєш ти (без цього застосунок не запрацює)

1. Створи проєкт на supabase.com, скопіюй `Project URL` та `anon key` у `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...        # лише сервер, без NEXT_PUBLIC
   NEXT_PUBLIC_MAP_STYLE_URL=...        # ключ MapTiler/Stadia
   UPSTASH_REDIS_REST_URL=... UPSTASH_REDIS_REST_TOKEN=...
   ```
2. SQL Editor → виконай `0001_schema.sql`, потім `0002_rls_and_functions.sql`.
3. Authentication → Providers → Google: створи OAuth Client у Google Cloud Console, redirect URL — з Supabase.
4. Authentication → URL Configuration: Site URL і Redirect URLs (`/auth/callback`).
5. Першого адміна призначь вручну: `update public.profiles set role = 'admin' where id = '<твій uuid>';`
6. Згенеруй типи: `npx supabase gen types typescript --project-id <id> > src/types/database.ts`.

## 8. Відомі обмеження v1 (свідомо)

- Денні дайджести збережених пошуків (`notify_frequency = 'daily'`) потребують Edge Function + cron: схема готова, функція — Етап 4.
- Email-сповіщення — Етап 4 (Resend або Supabase SMTP).
- Верифікація власника документами — Етап 4: поле `is_verified` і адмін-RPC вже є.

## 9. План етапів

| Етап | Зміст | Статус |
|---|---|---|
| 1 | Архітектура, БД, RLS, пошук | ✅ цей файл + 2 міграції |
| 2 | Scaffold, дизайн-система, Header/Footer, головна | далі |
| 3 | Auth, каталог + фільтри + карта, сторінка оголошення, wizard, кабінети, seed | |
| 4 | Чат, обране, порівняння, адмінка, сповіщення | |
| 5 | Тести (RLS, форми, e2e), доступність, продуктивність | |

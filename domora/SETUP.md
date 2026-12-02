# DOMORA: запуск проєкту

Цей архів містить усе, що створено на Етапах 1–2. Розпакуй його у папку `domora`
(поверх проєкту з `create-next-app`) і погодься замінити файли.

## 1. Залежності
```powershell
npm i @supabase/supabase-js @supabase/ssr motion lucide-react clsx tailwind-merge zod react-hook-form @hookform/resolvers maplibre-gl
```

## 2. База даних (Supabase)
1. Створи проєкт на supabase.com.
2. SQL Editor: виконай по черзі `supabase/migrations/0001_schema.sql`, `0002_rls_and_functions.sql`, `0003_grant_property_id.sql` і `0004_map.sql`.

## 3. Змінні середовища
Скопіюй `.env.local.example` як `.env.local` і встав Project URL та anon key
(Project Settings → API). `SUPABASE_SERVICE_ROLE_KEY` не публікуй і не додавай у git.

## 4. Запуск
```powershell
npm run dev
```
Відкрий http://localhost:3000. Своє фото для головної поклади у `public/hero.jpg`.

## Тестові дані
Виконайте `supabase/seed.sql` у SQL Editor (після реєстрації акаунта власника): з'явиться 12 оголошень.
Тести: див. `TESTING.md`.

## Налаштування авторизації (Етап 3A)
1. Supabase → Authentication → URL Configuration: Site URL `http://localhost:3000`, Redirect URLs `http://localhost:3000/auth/callback`.
2. Для Google: Authentication → Providers → Google (Client ID і Secret з Google Cloud Console).
3. Для швидких тестів без пошти можна вимкнути «Confirm email» у Providers → Email.
4. Файл `src/proxy.ts` працює в Next.js 16. У Next.js 15 перейменуй його на `middleware.ts`, а функцію `proxy` на `middleware`.

## Що вже є / що далі
- Етап 1: архітектура (`ARCHITECTURE.md`), БД, RLS, пошук.
- Етап 2: дизайн-система, Header/Footer, головна.
- Етап 3A: авторизація, каталог з фільтрами, сторінка оголошення, обране, скарги, sitemap/robots.
- Етап 3B: створення й редагування оголошень (8 кроків, фото в Storage), кабінет: профіль, мої оголошення, обране, історія, статистика.
- Етап 4A: чат у реальному часі, сповіщення (дзвіночок і сторінка), адмін-панель (огляд, модерація, скарги, користувачі).
- Етап 4B: карта (каталог, сторінка оголошення, вибір точки у формі), порівняння до 4 квартир, збережені пошуки зі сповіщеннями.
- Етап 5: SQL-тести безпеки, юніт- та E2E-тести, seed-дані, чек-лист (`TESTING.md`).

## Карта
Без налаштувань працює на тайлах OpenStreetMap (лише для розробки). Для продакшену створіть ключ MapTiler або Stadia і вкажіть `NEXT_PUBLIC_MAP_STYLE_URL` у `.env.local`.

## Перший адмін
SQL Editor: `update public.profiles set role = 'admin' where id = '<uuid з Authentication → Users>';`

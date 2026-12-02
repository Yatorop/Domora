-- DOMORA · Міграція 0003
-- Форма створення оголошення генерує UUID на клієнті (щоб завантажити фото у папку оголошення),
-- тому authenticated потрібне право вставляти колонку id.
grant insert (id) on public.properties to authenticated;

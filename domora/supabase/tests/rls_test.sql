-- ════════════════════════════════════════════════════════════════════════════
-- DOMORA · Тести безпеки: RLS, права на колонки, RPC, Storage
--
-- Як запустити: Supabase → SQL Editor → вставити весь файл → Run.
-- Скрипт створює тимчасових користувачів, імітує їхні сесії (ролі anon / authenticated)
-- і перевіряє, що заборонене справді заборонене.
--
-- УВАГА: наприкінці скрипт НАВМИСНО завершується помилкою "ЗВІТ ТЕСТІВ БЕЗПЕКИ".
-- Це потрібно, щоб відкотити всі тестові дані: у вашій базі нічого не залишається.
-- Звіт дивіться в тексті цієї помилки: рядки "ok" пройшли, "FAIL" треба розібрати.
-- ════════════════════════════════════════════════════════════════════════════
begin;

create table zz_results (id bigserial primary key, ok boolean not null, label text not null, detail text);
grant all on zz_results to public;
grant all on sequence zz_results_id_seq to public;

create function zz_reset() returns void language plpgsql as $$
begin
  execute 'reset role';
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;

create function zz_act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
  execute 'set local role authenticated';
end $$;

create function zz_anon() returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true);
  perform set_config('request.jwt.claim.sub', '', true);
  execute 'set local role anon';
end $$;

create function zz_check(p_label text, p_cond boolean) returns void language plpgsql as $$
begin
  insert into zz_results (ok, label) values (coalesce(p_cond, false), p_label);
end $$;

-- Очікуємо ПОМИЛКУ (заборонена дія має бути відхилена)
create function zz_fails(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    insert into zz_results (ok, label, detail) values (true, p_label, sqlstate || ' ' || sqlerrm);
    return;
  end;
  insert into zz_results (ok, label, detail) values (false, p_label, 'дія виконалась, хоча мала бути заборонена');
end $$;

-- Очікуємо УСПІХ (дозволена дія має працювати)
create function zz_ok(p_label text, p_sql text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    insert into zz_results (ok, label, detail) values (false, p_label, sqlstate || ' ' || sqlerrm);
    return;
  end;
  insert into zz_results (ok, label) values (true, p_label);
end $$;

create function zz_count(p_sql text) returns bigint language plpgsql as $$
declare n bigint;
begin
  execute p_sql into n;
  return n;
end $$;

do $$
declare
  alice constant uuid := '00000000-0000-0000-0000-0000000000a1';  -- власник
  bob   constant uuid := '00000000-0000-0000-0000-0000000000b2';  -- орендар
  carol constant uuid := '00000000-0000-0000-0000-0000000000c3';  -- орендар (стороння особа)
  dave  constant uuid := '00000000-0000-0000-0000-0000000000d4';  -- адмін
  p1    constant uuid := '00000000-0000-0000-0000-00000000f001';
  p2    constant uuid := '00000000-0000-0000-0000-00000000f002';
  ins   constant text := 'insert into public.properties (id, owner_id, title, property_type, status, city, street, rooms, area_total, price_uah) values (%L, %L, ''Тестова квартира для перевірки'', ''apartment'', %L, ''Львів'', ''Тестова'', 2, 50, 12000)';
  conv uuid;
  rid uuid;
  report text;
begin
  -- ───────── 0. Підготовка (від імені postgres) ─────────
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  select u.id, '00000000-0000-0000-0000-000000000000'::uuid, 'authenticated', 'authenticated', u.email, u.meta::jsonb, now(), now()
  from (values
    (alice, 'alice@test.local', '{"account_type":"owner","full_name":"Alice"}'),
    (bob,   'bob@test.local',   '{"account_type":"tenant","full_name":"Bob"}'),
    (carol, 'carol@test.local', '{"full_name":"Carol"}'),
    (dave,  'dave@test.local',  '{"account_type":"admin","full_name":"Dave"}')
  ) as u(id, email, meta);

  perform zz_check('профілі створюються автоматично при реєстрації', (select count(*) from public.profiles where id in (alice, bob, carol, dave)) = 4);
  perform zz_check('account_type=owner дає роль owner', (select role::text from public.profiles where id = alice) = 'owner');
  perform zz_check('account_type=admin у metadata НЕ дає роль admin (ескалація прав)', (select role::text from public.profiles where id = dave) = 'tenant');
  perform zz_check('без account_type роль tenant', (select role::text from public.profiles where id = carol) = 'tenant');
  update public.profiles set role = 'admin' where id = dave;  -- адміна призначають лише так

  -- ───────── 1. Оголошення: створення і модерація ─────────
  perform zz_act_as(bob);
  perform zz_fails('орендар не може створити оголошення', format(ins, p1, bob, 'draft'));

  perform zz_act_as(alice);
  perform zz_fails('власник не може одразу створити оголошення зі статусом active', format(ins, p1, alice, 'active'));
  perform zz_fails('власник не може створити оголошення від чужого імені', format(ins, p1, bob, 'draft'));
  perform zz_ok('власник створює чернетку', format(ins, p1, alice, 'draft'));
  execute format('update public.properties set status = ''active'' where id = %L', p1);
  perform zz_check('власник не може сам опублікувати: статус стає pending', (select status::text from public.properties where id = p1) = 'pending');
  perform zz_fails('is_featured змінити не можна', format('update public.properties set is_featured = true where id = %L', p1));
  perform zz_fails('boosted_until змінити не можна', format('update public.properties set boosted_until = now() + interval ''30 days'' where id = %L', p1));
  perform zz_fails('moderation_note змінити не можна', format('update public.properties set moderation_note = ''ok'' where id = %L', p1));
  perform zz_fails('owner_id змінити не можна', format('update public.properties set owner_id = %L where id = %L', bob, p1));
  perform zz_fails('лічильники переглядів накрутити не можна', format('update public.property_stats set views_count = 999999 where property_id = %L', p1));
  perform zz_ok('власник додає фото до свого оголошення', format('insert into public.property_images (property_id, storage_path, position, is_cover) values (%L, ''x/y.jpg'', 0, true)', p1));
  perform zz_ok('власник створює другу чернетку', format(ins, p2, alice, 'draft'));

  perform zz_act_as(bob);
  perform zz_check('чужа неопублікована чернетка невидима для орендаря', zz_count(format('select count(*) from public.properties where id = %L', p1)) = 0);
  perform zz_fails('чужі фото додавати не можна', format('insert into public.property_images (property_id, storage_path) values (%L, ''hack/y.jpg'')', p1));
  perform zz_fails('не-адмін не може модерувати', format('select public.admin_moderate_property(%L, ''active'', null)', p1));
  perform zz_fails('не-адмін не бачить admin_stats', 'select public.admin_stats()');
  perform zz_anon();
  perform zz_check('чужа неопублікована чернетка невидима для гостя', zz_count(format('select count(*) from public.properties where id = %L', p1)) = 0);
  perform zz_act_as(alice);
  perform zz_check('власник бачить свою чернетку', zz_count(format('select count(*) from public.properties where id = %L', p1)) = 1);
  perform zz_fails('власник не може сам себе промодерувати', format('select public.admin_moderate_property(%L, ''active'', null)', p1));

  perform zz_act_as(dave);
  perform zz_ok('адмін схвалює оголошення', format('select public.admin_moderate_property(%L, ''active'', null)', p1));
  perform zz_ok('admin_stats працює для адміна', 'select public.admin_stats()');
  perform zz_check('після схвалення статус active', (select status::text from public.properties where id = p1) = 'active');
  perform zz_check('після схвалення виставлено published_at', (select published_at from public.properties where id = p1) is not null);
  perform zz_anon();
  perform zz_check('активне оголошення видиме гостю', zz_count(format('select count(*) from public.properties where id = %L', p1)) = 1);
  perform zz_reset();
  perform zz_check('власник отримав сповіщення про схвалення', (select count(*) from public.notifications where user_id = alice and type = 'listing_approved') = 1);

  perform zz_act_as(alice);
  execute format('update public.properties set title = ''Оновлений заголовок оголошення'' where id = %L', p1);
  perform zz_check('редагування активного оголошення повертає його на модерацію', (select status::text from public.properties where id = p1) = 'pending');
  perform zz_act_as(dave);
  perform zz_ok('адмін схвалює повторно', format('select public.admin_moderate_property(%L, ''active'', null)', p1));

  perform zz_act_as(bob);
  perform zz_check('чужі оголошення не оновлюються (0 рядків)', zz_count(format('with u as (update public.properties set title = ''Зламано чужим користувачем'' where id = %L returning 1) select count(*) from u', p1)) = 0);
  perform zz_check('чужі оголошення не видаляються (0 рядків)', zz_count(format('with d as (delete from public.properties where id = %L returning 1) select count(*) from d', p1)) = 0);

  -- ───────── 2. Профілі ─────────
  perform zz_act_as(bob);
  perform zz_fails('role змінити не можна', format('update public.profiles set role = ''admin'' where id = %L', bob));
  perform zz_fails('is_verified змінити не можна', format('update public.profiles set is_verified = true where id = %L', bob));
  perform zz_fails('is_blocked змінити не можна', format('update public.profiles set is_blocked = false where id = %L', bob));
  perform zz_fails('профіль видалити не можна', format('delete from public.profiles where id = %L', bob));
  perform zz_check('чужий профіль (з телефоном) напряму недоступний', zz_count(format('select count(*) from public.profiles where id = %L', alice)) = 0);
  perform zz_check('public_profiles показує безпечну проєкцію чужого профілю', zz_count(format('select count(*) from public.public_profiles where id = %L', alice)) = 1);
  perform zz_fails('телефон не входить до public_profiles', 'select phone from public.public_profiles limit 1');
  perform zz_check('власний профіль видно', zz_count(format('select count(*) from public.profiles where id = %L', bob)) = 1);
  perform zz_ok('користувач змінює власне імя', format('update public.profiles set full_name = ''Bob Test'' where id = %L', bob));
  perform zz_check('чужий профіль змінити не можна (0 рядків)', zz_count(format('with u as (update public.profiles set full_name = ''X'' where id = %L returning 1) select count(*) from u', alice)) = 0);
  perform zz_fails('set_account_type не дозволяє стати admin', 'select public.set_account_type(''admin'')');
  perform zz_ok('set_account_type дозволяє стати realtor', 'select public.set_account_type(''realtor'')');
  perform zz_check('роль змінилась на realtor', (select role::text from public.profiles where id = bob) = 'realtor');
  perform zz_ok('set_account_type повертає tenant', 'select public.set_account_type(''tenant'')');
  perform zz_act_as(dave);
  perform zz_check('адмін бачить чужі профілі', zz_count('select count(*) from public.profiles') >= 4);

  perform zz_anon();
  perform zz_check('гість не отримує контакти власника', zz_count(format('select count(*) from public.get_owner_contact(%L)', p1)) = 0);
  perform zz_act_as(bob);
  perform zz_check('авторизований отримує контакт власника', zz_count(format('select count(*) from public.get_owner_contact(%L)', p1)) = 1);

  -- ───────── 3. Обране ─────────
  perform zz_ok('орендар додає активне оголошення в обране', format('insert into public.favorites (user_id, property_id) values (%L, %L)', bob, p1));
  perform zz_fails('не можна додати в обране від чужого імені', format('insert into public.favorites (user_id, property_id) values (%L, %L)', carol, p1));
  perform zz_fails('не можна додати в обране неопубліковане оголошення', format('insert into public.favorites (user_id, property_id) values (%L, %L)', bob, p2));
  perform zz_act_as(carol);
  perform zz_check('чуже обране не видно', zz_count('select count(*) from public.favorites') = 0);
  perform zz_reset();
  perform zz_check('лічильник favorites_count = 1', (select favorites_count from public.property_stats where property_id = p1) = 1);
  perform zz_act_as(bob);
  execute format('delete from public.favorites where user_id = %L and property_id = %L', bob, p1);
  perform zz_reset();
  perform zz_check('лічильник favorites_count повертається до 0', (select favorites_count from public.property_stats where property_id = p1) = 0);

  -- ───────── 4. Чат ─────────
  perform zz_act_as(bob);
  conv := public.start_conversation(p1);
  perform zz_check('діалог створюється', conv is not null);
  perform zz_check('start_conversation ідемпотентний', public.start_conversation(p1) = conv);
  perform zz_fails('не можна почати діалог по неактивному оголошенню', format('select public.start_conversation(%L)', p2));
  perform zz_fails('діалог не можна створити напряму в обхід RPC', format('insert into public.conversations (property_id, tenant_id, owner_id) values (%L, %L, %L)', p1, bob, alice));
  perform zz_ok('учасник надсилає повідомлення', format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, ''Добрий день!'')', conv, bob));
  perform zz_fails('не можна писати від імені іншого', format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, ''підробка'')', conv, alice));

  perform zz_act_as(alice);
  perform zz_fails('власник не може почати діалог зі своїм оголошенням', format('select public.start_conversation(%L)', p1));
  perform zz_check('власник бачить діалог', zz_count(format('select count(*) from public.conversations where id = %L', conv)) = 1);
  perform zz_check('власник бачить повідомлення', zz_count(format('select count(*) from public.messages where conversation_id = %L', conv)) = 1);
  perform zz_fails('текст повідомлення змінити не можна', format('update public.messages set body = ''змінено'' where conversation_id = %L', conv));
  perform zz_check('отримувач позначає повідомлення прочитаним', zz_count(format('with u as (update public.messages set read_at = now() where conversation_id = %L returning 1) select count(*) from u', conv)) = 1);

  perform zz_act_as(bob);
  perform zz_check('автор не може позначити власне повідомлення прочитаним', zz_count(format('with u as (update public.messages set read_at = null where conversation_id = %L and sender_id = %L returning 1) select count(*) from u', conv, bob)) = 0);

  perform zz_act_as(carol);
  perform zz_check('стороння особа не бачить діалогу', zz_count(format('select count(*) from public.conversations where id = %L', conv)) = 0);
  perform zz_check('стороння особа не бачить повідомлень', zz_count(format('select count(*) from public.messages where conversation_id = %L', conv)) = 0);
  perform zz_fails('стороння особа не може писати в чужий діалог', format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, ''вторгнення'')', conv, carol));
  perform zz_anon();
  perform zz_check('гість не бачить повідомлень', zz_count('select count(*) from public.messages') = 0);

  -- ───────── 5. Сповіщення ─────────
  perform zz_reset();
  perform zz_check('нове повідомлення створило сповіщення власнику', (select count(*) from public.notifications where user_id = alice and type = 'new_message') = 1);
  perform zz_act_as(bob);
  perform zz_check('чужих сповіщень не видно', zz_count(format('select count(*) from public.notifications where user_id = %L', alice)) = 0);
  perform zz_fails('сповіщення не можна створити з клієнта', format('insert into public.notifications (user_id, type, title) values (%L, ''system'', ''x'')', bob));

  -- ───────── 6. Rate limit повідомлень (30 на хвилину) ─────────
  perform zz_act_as(bob);
  for i in 1..29 loop
    insert into public.messages (conversation_id, sender_id, body) values (conv, bob, 'тест ' || i);
  end loop;
  perform zz_fails('31-ше повідомлення за хвилину блокується (rate limit)', format('insert into public.messages (conversation_id, sender_id, body) values (%L, %L, ''спам'')', conv, bob));

  -- ───────── 7. Перегляди ─────────
  perform zz_act_as(bob);
  perform public.record_property_view(p1, null);
  perform public.record_property_view(p1, null);          -- дубль за 24 год не рахується
  perform zz_act_as(alice);
  perform public.record_property_view(p1, null);          -- перегляд власником не рахується
  perform zz_anon();
  perform public.record_property_view(p1, 'test-session-12345');
  perform public.record_property_view(p1, 'test-session-12345');
  perform public.record_property_view(p1, 'x');           -- занадто короткий session id ігнорується
  perform zz_reset();
  perform zz_check('перегляди: 1 від bob + 1 від гостя, без дублів і самоперегляду', (select views_count from public.property_stats where property_id = p1) = 2);
  perform zz_act_as(bob);
  perform zz_fails('property_views не пишуться напряму', format('insert into public.property_views (property_id, viewer_id) values (%L, %L)', p1, bob));
  perform zz_check('користувач бачить власну історію переглядів', zz_count('select count(*) from public.property_views') = 1);
  perform zz_act_as(carol);
  perform zz_check('чужих переглядів не видно', zz_count('select count(*) from public.property_views') = 0);
  perform zz_act_as(alice);
  perform zz_check('власник бачить перегляди свого оголошення', zz_count('select count(*) from public.property_views') = 2);

  -- ───────── 8. Скарги ─────────
  perform zz_act_as(bob);
  perform zz_ok('скарга створюється', format('insert into public.reports (property_id, reporter_id, reason) values (%L, %L, ''fraud'')', p1, bob));
  perform zz_fails('повторна скарга на те саме оголошення блокується', format('insert into public.reports (property_id, reporter_id, reason) values (%L, %L, ''fraud'')', p1, bob));
  perform zz_fails('скаргу не можна подати від чужого імені', format('insert into public.reports (property_id, reporter_id, reason) values (%L, %L, ''other'')', p1, carol));
  perform zz_fails('скаргу не можна створити одразу вирішеною', format('insert into public.reports (property_id, reporter_id, reason, status) values (%L, %L, ''other'', ''resolved'')', p2, bob));
  perform zz_fails('скаргу не можна змінити напряму', 'update public.reports set status = ''dismissed''');
  perform zz_act_as(carol);
  perform zz_check('чужих скарг не видно', zz_count('select count(*) from public.reports') = 0);
  perform zz_act_as(dave);
  select id into rid from public.reports where reporter_id = bob and property_id = p1;
  perform zz_check('адмін бачить скаргу', rid is not null);
  perform zz_act_as(bob);
  perform zz_fails('не-адмін не вирішує скарги', format('select public.admin_resolve_report(%L, ''resolved'')', rid));
  perform zz_act_as(dave);
  perform zz_ok('адмін вирішує скаргу', format('select public.admin_resolve_report(%L, ''resolved'')', rid));
  perform zz_check('скарга позначена вирішеною', (select status::text from public.reports where id = rid) = 'resolved');

  -- ───────── 9. Блокування ─────────
  perform zz_act_as(dave);
  perform public.admin_set_user_blocked(carol, true);
  perform zz_act_as(carol);
  perform zz_fails('заблокований не може додавати в обране', format('insert into public.favorites (user_id, property_id) values (%L, %L)', carol, p1));
  perform zz_fails('заблокований не може скаржитись', format('insert into public.reports (property_id, reporter_id, reason) values (%L, %L, ''other'')', p1, carol));
  perform zz_fails('заблокований не може почати діалог', format('select public.start_conversation(%L)', p1));
  perform zz_act_as(bob);
  perform zz_fails('не-адмін не може блокувати користувачів', format('select public.admin_set_user_blocked(%L, false)', carol));
  perform zz_act_as(dave);
  perform public.admin_set_user_blocked(dave, true);
  perform zz_check('адміністратора заблокувати не можна', (select is_blocked from public.profiles where id = dave) = false);

  -- ───────── 10. Пошук ─────────
  perform zz_anon();
  perform zz_check('пошук: гість бачить активне оголошення', zz_count(format('select count(*) from public.search_properties(p_city => %L) s where s.id = %L', 'Львів', p1)) = 1);
  perform zz_check('пошук: фільтр за містом працює', zz_count('select count(*) from public.search_properties(p_city => ''Нетакемісто'')') = 0);
  perform zz_check('пошук: неактивні оголошення не повертаються', zz_count(format('select count(*) from public.search_properties() s where s.id = %L', p2)) = 0);
  perform zz_check('пошук: фільтр ціни відсікає дорожче', zz_count(format('select count(*) from public.search_properties(p_price_max => 100) s where s.id = %L', p1)) = 0);
  perform zz_check('пошук: фільтр ціни пропускає в діапазоні', zz_count(format('select count(*) from public.search_properties(p_price_min => 10000, p_price_max => 13000) s where s.id = %L', p1)) = 1);
  perform zz_check('пошук: текст з SQL-ін''єкцією безпечно трактується як значення', zz_count('select count(*) from public.search_properties(p_query => ''x'''' or 1=1 --'')') = 0);

  -- ───────── 11. Storage ─────────
  perform zz_act_as(bob);
  perform zz_fails('не можна завантажити файл у чужу папку', format('insert into storage.objects (bucket_id, name) values (''property-images'', %L)', alice::text || '/hack.jpg'));
  perform zz_ok('можна завантажити файл у власну папку', format('insert into storage.objects (bucket_id, name) values (''property-images'', %L)', bob::text || '/ok.jpg'));
  perform zz_anon();
  perform zz_fails('гість не може завантажувати файли', format('insert into storage.objects (bucket_id, name) values (''property-images'', %L)', 'guest/hack.jpg'));

  -- ───────── Звіт ─────────
  perform zz_reset();
  select format(E'\n\n=== ЗВІТ ТЕСТІВ БЕЗПЕКИ DOMORA ===\nУспішно: %s · Провалено: %s\n\n%s\n\n(Ця помилка навмисна: вона відкочує всі тестові дані.)\n',
           count(*) filter (where ok),
           count(*) filter (where not ok),
           string_agg(case when ok then '  ok    ' else '  FAIL  ' end || label || case when not ok then '  <-- ' || coalesce(detail, '') else '' end, E'\n' order by id))
    into report
  from zz_results;
  raise exception '%', report;
end $$;

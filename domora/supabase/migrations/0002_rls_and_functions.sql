-- DOMORA · Міграція 0002 · RLS, права на колонки, RPC, Storage, пошук
-- Принцип: все закрито за замовчуванням; доступ відкривається політиками.

alter table public.profiles       enable row level security;
alter table public.properties     enable row level security;
alter table public.property_stats enable row level security;
alter table public.property_images enable row level security;
alter table public.favorites      enable row level security;
alter table public.conversations  enable row level security;
alter table public.messages       enable row level security;
alter table public.property_views enable row level security;
alter table public.reports        enable row level security;
alter table public.notifications  enable row level security;
alter table public.saved_searches enable row level security;

-- ───────────── Права на рівні колонок (захист від зміни role, is_verified тощо) ─────────────
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone, avatar_url, agency_name) on public.profiles to authenticated;

revoke insert, update on public.properties from anon, authenticated;
grant insert (owner_id, title, description, property_type, status, owner_type, city, district, street,
  house_number, location, rooms, area_total, bathrooms, floor, total_floors, price_uah, deposit_uah,
  utilities_included, min_lease_months, available_from, furnished, has_appliances, has_balcony,
  has_parking, pets_allowed, children_allowed, heating, amenities) on public.properties to authenticated;
grant update (title, description, property_type, status, owner_type, city, district, street,
  house_number, location, rooms, area_total, bathrooms, floor, total_floors, price_uah, deposit_uah,
  utilities_included, min_lease_months, available_from, furnished, has_appliances, has_balcony,
  has_parking, pets_allowed, children_allowed, heating, amenities) on public.properties to authenticated;

revoke insert, update, delete on public.property_stats, public.property_views from anon, authenticated;
revoke insert on public.conversations from anon, authenticated;
revoke update on public.conversations from anon, authenticated;
revoke update on public.messages from anon, authenticated;
grant update (read_at) on public.messages to authenticated;
revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;
revoke update on public.reports from anon, authenticated;

-- ───────────── profiles ─────────────
create policy profiles_select_own on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = auth.uid() and not is_blocked) with check (id = auth.uid());

-- ───────────── properties ─────────────
create policy properties_select on public.properties for select
  using (status = 'active' or owner_id = auth.uid() or public.is_admin());
create policy properties_insert on public.properties for insert to authenticated
  with check (owner_id = auth.uid() and public.can_publish() and status in ('draft', 'pending'));
create policy properties_update on public.properties for update to authenticated
  using ((owner_id = auth.uid() and public.can_publish()) or public.is_admin())
  with check ((owner_id = auth.uid() and public.can_publish()) or public.is_admin());
create policy properties_delete on public.properties for delete to authenticated
  using ((owner_id = auth.uid() and public.can_publish()) or public.is_admin());

create policy stats_select on public.property_stats for select using (true);

-- ───────────── property_images ─────────────
create policy images_select on public.property_images for select
  using (exists (select 1 from public.properties p where p.id = property_id));
create policy images_write on public.property_images for all to authenticated
  using (exists (select 1 from public.properties p
                 where p.id = property_id and (p.owner_id = auth.uid() or public.is_admin())))
  with check (exists (select 1 from public.properties p
                      where p.id = property_id and (p.owner_id = auth.uid() or public.is_admin())));

-- ───────────── favorites ─────────────
create policy favorites_select on public.favorites for select to authenticated using (user_id = auth.uid());
create policy favorites_insert on public.favorites for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_user()
              and exists (select 1 from public.properties p where p.id = property_id and p.status = 'active'));
create policy favorites_delete on public.favorites for delete to authenticated using (user_id = auth.uid());

-- ───────────── conversations / messages ─────────────
create function public.is_conversation_member(p_conversation_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id and auth.uid() in (c.tenant_id, c.owner_id)
  )
$$;

create policy conversations_select on public.conversations for select to authenticated
  using (auth.uid() in (tenant_id, owner_id) or public.is_admin());

create policy messages_select on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_active_user()
              and public.is_conversation_member(conversation_id));
-- Прочитати можна лише ЧУЖІ повідомлення (колонка read_at — єдина дозволена до оновлення)
create policy messages_mark_read on public.messages for update to authenticated
  using (public.is_conversation_member(conversation_id) and sender_id <> auth.uid());

-- Atomic get-or-create діалогу: перевіряє, що оголошення активне і це не власник
create function public.start_conversation(p_property_id uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
  v_id uuid;
begin
  if auth.uid() is null or not public.is_active_user() then raise exception 'not allowed'; end if;
  select owner_id into v_owner from public.properties where id = p_property_id and status = 'active';
  if v_owner is null then raise exception 'listing not available'; end if;
  if v_owner = auth.uid() then raise exception 'cannot message yourself'; end if;
  insert into public.conversations (property_id, tenant_id, owner_id)
  values (p_property_id, auth.uid(), v_owner)
  on conflict (property_id, tenant_id) do nothing;
  select id into v_id from public.conversations
  where property_id = p_property_id and tenant_id = auth.uid();
  return v_id;
end $$;

-- ───────────── property_views ─────────────
create policy views_select on public.property_views for select to authenticated
  using (viewer_id = auth.uid()
         or exists (select 1 from public.properties p where p.id = property_id and p.owner_id = auth.uid())
         or public.is_admin());

-- ───────────── reports ─────────────
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open' and public.is_active_user());
create policy reports_select on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());

-- ───────────── notifications ─────────────
create policy notifications_select on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated using (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated using (user_id = auth.uid());

-- ───────────── saved_searches ─────────────
create policy saved_searches_all on public.saved_searches for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────────── Контакти власника: лише для авторизованих (проти скрейпінгу) ─────────────
create function public.get_owner_contact(p_property_id uuid)
returns table (full_name text, phone text) language sql stable security definer set search_path = public as $$
  select pr.full_name, pr.phone
  from public.properties p join public.profiles pr on pr.id = p.owner_id
  where p.id = p_property_id and p.status = 'active' and auth.uid() is not null and not pr.is_blocked
$$;

-- ───────────── Адмін-RPC: кожна функція перевіряє роль НА СЕРВЕРІ ─────────────
create function public.admin_moderate_property(p_id uuid, p_status public.listing_status, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_status not in ('active', 'rejected', 'archived') then raise exception 'invalid status'; end if;
  update public.properties set status = p_status, moderation_note = p_note
  where id = p_id returning owner_id into v_owner;
  if v_owner is null then raise exception 'not found'; end if;
  if p_status in ('active', 'rejected') then
    insert into public.notifications (user_id, type, title, body, data)
    values (v_owner,
      case when p_status = 'active' then 'listing_approved' else 'listing_rejected' end::public.notification_type,
      case when p_status = 'active' then 'Оголошення опубліковано' else 'Оголошення відхилено' end,
      p_note, jsonb_build_object('property_id', p_id));
  end if;
end $$;

create function public.admin_set_user_blocked(p_user uuid, p_blocked boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.profiles set is_blocked = p_blocked where id = p_user and role <> 'admin';
end $$;

create function public.admin_set_user_verified(p_user uuid, p_verified boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.profiles set is_verified = p_verified where id = p_user;
end $$;

create function public.admin_resolve_report(p_id uuid, p_status public.report_status) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_status = 'open' then raise exception 'invalid status'; end if;
  update public.reports set status = p_status, resolved_by = auth.uid(), resolved_at = now() where id = p_id;
end $$;

create function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users',            (select count(*) from public.profiles),
    'blocked_users',    (select count(*) from public.profiles where is_blocked),
    'active_listings',  (select count(*) from public.properties where status = 'active'),
    'pending_listings', (select count(*) from public.properties where status = 'pending'),
    'total_views',      (select coalesce(sum(views_count), 0) from public.property_stats),
    'open_reports',     (select count(*) from public.reports where status = 'open')
  );
end $$;

-- ───────────── Пошук (все фільтрується в БД, на клієнт іде лише одна сторінка) ─────────────
create function public.search_properties(
  p_city text default null,
  p_district text default null,
  p_query text default null,
  p_price_min int default null,
  p_price_max int default null,
  p_rooms int[] default null,
  p_types public.property_type[] default null,
  p_area_min numeric default null,
  p_area_max numeric default null,
  p_bathrooms_min int default null,
  p_floor_min int default null,
  p_floor_max int default null,
  p_total_floors_min int default null,
  p_furnished boolean default null,
  p_appliances boolean default null,
  p_balcony boolean default null,
  p_parking boolean default null,
  p_pets boolean default null,
  p_children boolean default null,
  p_heating public.heating_type default null,
  p_owner_type public.owner_type default null,
  p_published_since timestamptz default null,
  p_bbox double precision[] default null,   -- [min_lng, min_lat, max_lng, max_lat]
  p_sort text default 'newest',             -- newest | price_asc | price_desc | popular
  p_limit int default 24,
  p_offset int default 0
)
returns table (
  id uuid, title text, city text, district text, street text, property_type public.property_type,
  price_uah int, rooms smallint, area_total numeric, floor smallint, total_floors smallint,
  furnished boolean, pets_allowed boolean, is_featured boolean, published_at timestamptz,
  cover_path text, lat double precision, lng double precision,
  views_count int, favorites_count int, total_count bigint
)
language sql stable set search_path = public, extensions as $$
  select
    p.id, p.title, p.city, p.district, p.street, p.property_type,
    p.price_uah, p.rooms, p.area_total, p.floor, p.total_floors,
    p.furnished, p.pets_allowed, p.is_featured, p.published_at,
    (select i.storage_path from public.property_images i
      where i.property_id = p.id order by i.is_cover desc, i.position limit 1),
    st_y(p.location::geometry), st_x(p.location::geometry),
    s.views_count, s.favorites_count,
    count(*) over ()
  from public.properties p
  join public.property_stats s on s.property_id = p.id
  where p.status = 'active'
    and (p_city is null or lower(p.city) = lower(p_city))
    and (p_district is null or lower(p.district) = lower(p_district))
    and (p_query is null or p_query = ''
         or p.search_tsv @@ plainto_tsquery('simple', p_query)
         or p.title ilike '%' || p_query || '%'
         or p.street ilike '%' || p_query || '%')
    and (p_price_min is null or p.price_uah >= p_price_min)
    and (p_price_max is null or p.price_uah <= p_price_max)
    and (p_rooms is null or p.rooms = any (p_rooms) or (4 = any (p_rooms) and p.rooms >= 4))
    and (p_types is null or p.property_type = any (p_types))
    and (p_area_min is null or p.area_total >= p_area_min)
    and (p_area_max is null or p.area_total <= p_area_max)
    and (p_bathrooms_min is null or p.bathrooms >= p_bathrooms_min)
    and (p_floor_min is null or p.floor >= p_floor_min)
    and (p_floor_max is null or p.floor <= p_floor_max)
    and (p_total_floors_min is null or p.total_floors >= p_total_floors_min)
    and (not coalesce(p_furnished, false) or p.furnished)
    and (not coalesce(p_appliances, false) or p.has_appliances)
    and (not coalesce(p_balcony, false) or p.has_balcony)
    and (not coalesce(p_parking, false) or p.has_parking)
    and (not coalesce(p_pets, false) or p.pets_allowed)
    and (not coalesce(p_children, false) or p.children_allowed)
    and (p_heating is null or p.heating = p_heating)
    and (p_owner_type is null or p.owner_type = p_owner_type)
    and (p_published_since is null or p.published_at >= p_published_since)
    and (p_bbox is null or p.location && st_makeenvelope(p_bbox[1], p_bbox[2], p_bbox[3], p_bbox[4], 4326)::geography)
  order by
    case when p_sort = 'newest' and p.boosted_until > now() then 0 else 1 end,
    case when p_sort = 'price_asc'  then p.price_uah end asc nulls last,
    case when p_sort = 'price_desc' then p.price_uah end desc nulls last,
    case when p_sort = 'popular'    then s.views_count + s.favorites_count * 5 end desc nulls last,
    p.published_at desc nulls last,
    p.id
  limit least(greatest(p_limit, 1), 100)
  offset greatest(p_offset, 0)
$$;

-- ───────────── Storage ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('property-images', 'property-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars',         'avatars',         true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Файли лежать у папці <user_id>/..., писати можна лише у власну
create policy storage_public_read on storage.objects for select
  using (bucket_id in ('property-images', 'avatars'));
create policy storage_own_insert on storage.objects for insert to authenticated
  with check (bucket_id in ('property-images', 'avatars')
              and (storage.foldername(name))[1] = auth.uid()::text and public.is_active_user());
create policy storage_own_update on storage.objects for update to authenticated
  using (bucket_id in ('property-images', 'avatars') and (storage.foldername(name))[1] = auth.uid()::text);
create policy storage_own_delete on storage.objects for delete to authenticated
  using (bucket_id in ('property-images', 'avatars')
         and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- DOMORA · Міграція 0001 · Схема БД
-- Запуск: supabase db push (або SQL Editor у Supabase Dashboard)

create extension if not exists postgis with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- ───────────── ENUM-и ─────────────
create type public.user_role as enum ('tenant', 'owner', 'realtor', 'admin');
create type public.property_type as enum ('apartment', 'house', 'room', 'studio', 'townhouse');
create type public.listing_status as enum ('draft', 'pending', 'active', 'rejected', 'archived', 'rented');
create type public.heating_type as enum ('central', 'individual_gas', 'electric', 'autonomous', 'none');
create type public.owner_type as enum ('owner', 'agency');
create type public.report_reason as enum ('fraud', 'wrong_info', 'duplicate', 'unavailable', 'inappropriate', 'other');
create type public.report_status as enum ('open', 'resolved', 'dismissed');
create type public.notification_type as enum ('new_match', 'new_message', 'listing_approved', 'listing_rejected', 'report_update', 'system');
create type public.notify_frequency as enum ('instant', 'daily', 'off');

-- ───────────── Службові функції ─────────────
create function public.set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────── profiles ─────────────
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  role        public.user_role not null default 'tenant',
  full_name   text not null default '' check (char_length(full_name) <= 120),
  phone       text check (phone is null or phone ~ '^\+?[0-9]{9,15}$'),
  avatar_url  text,
  agency_name text check (char_length(agency_name) <= 160),
  is_verified boolean not null default false,
  is_blocked  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index profiles_role_idx on public.profiles (role);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Хелпери для RLS (security definer, щоб уникнути рекурсії політик)
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and not is_blocked
  )
$$;

create function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and not is_blocked
  )
$$;

create function public.can_publish() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('owner', 'realtor', 'admin') and not is_blocked
  )
$$;

-- Автостворення профілю. Роль admin через metadata вказати НЕМОЖЛИВО.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  requested text := new.raw_user_meta_data ->> 'account_type';
begin
  insert into public.profiles (id, role, full_name, avatar_url)
  values (
    new.id,
    case when requested in ('owner', 'realtor') then requested::public.user_role else 'tenant' end,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Зміна типу акаунта (потрібна для Google OAuth). Admin недоступний.
create function public.set_account_type(p_role public.user_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if p_role not in ('tenant', 'owner', 'realtor') then raise exception 'role not allowed'; end if;
  update public.profiles set role = p_role
  where id = auth.uid() and role <> 'admin' and not is_blocked;
end $$;

-- Публічна проєкція профілю (без телефону та службових полів)
create view public.public_profiles with (security_invoker = false) as
  select id, full_name, avatar_url, role, agency_name, is_verified, created_at
  from public.profiles
  where not is_blocked;

-- ───────────── properties ─────────────
create table public.properties (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null references public.profiles (id) on delete cascade,
  title              text not null check (char_length(title) between 10 and 140),
  description        text not null default '' check (char_length(description) <= 5000),
  property_type      public.property_type not null,
  status             public.listing_status not null default 'draft',
  owner_type         public.owner_type not null default 'owner',

  -- Адреса. location — ЛИШЕ приблизна точка (округлена сервером до ~150 м).
  -- Точні координати в публічній таблиці не зберігаються.
  city               text not null check (char_length(city) between 2 and 80),
  district           text check (char_length(district) <= 80),
  street             text check (char_length(street) <= 120),
  house_number       text check (char_length(house_number) <= 20),
  location           extensions.geography (Point, 4326),

  rooms              smallint not null check (rooms between 1 and 20),
  area_total         numeric(6, 1) not null check (area_total between 5 and 2000),
  bathrooms          smallint not null default 1 check (bathrooms between 0 and 10),
  floor              smallint check (floor between -2 and 100),
  total_floors       smallint check (total_floors between 1 and 100),

  price_uah          integer not null check (price_uah between 500 and 10000000),
  deposit_uah        integer check (deposit_uah >= 0),
  utilities_included boolean not null default false,
  min_lease_months   smallint not null default 6 check (min_lease_months between 1 and 120),
  available_from     date,

  furnished          boolean not null default false,
  has_appliances     boolean not null default false,
  has_balcony        boolean not null default false,
  has_parking        boolean not null default false,
  pets_allowed       boolean not null default false,
  children_allowed   boolean not null default true,
  heating            public.heating_type,
  amenities          text[] not null default '{}',

  is_featured        boolean not null default false,
  boosted_until      timestamptz,
  moderation_note    text,
  published_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),

  search_tsv tsvector generated always as (
    to_tsvector('simple',
      coalesce(title, '') || ' ' || coalesce(city, '') || ' ' ||
      coalesce(district, '') || ' ' || coalesce(street, ''))
  ) stored,

  constraint floor_le_total check (floor is null or total_floors is null or floor <= total_floors)
);

create index properties_listing_idx   on public.properties (status, city, published_at desc);
create index properties_district_idx  on public.properties (city, district) where status = 'active';
create index properties_price_idx     on public.properties (price_uah) where status = 'active';
create index properties_rooms_idx     on public.properties (rooms) where status = 'active';
create index properties_area_idx      on public.properties (area_total) where status = 'active';
create index properties_owner_idx     on public.properties (owner_id, status);
create index properties_location_idx  on public.properties using gist (location);
create index properties_tsv_idx       on public.properties using gin (search_tsv);
create index properties_title_trgm    on public.properties using gin (title extensions.gin_trgm_ops);
create index properties_amenities_idx on public.properties using gin (amenities);

create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

-- Захист модерації: власник не може сам зробити оголошення активним.
-- Будь-яка правка власника повертає оголошення на повторну модерацію.
create function public.properties_guard() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and auth.uid() is not null and not public.is_admin() then
    if new.status = 'active' then
      new.status := 'pending';
    end if;
  end if;
  if new.status = 'active' and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end $$;

create trigger properties_guard_trg before update on public.properties
  for each row execute function public.properties_guard();

-- Лічильники — окремо, змінюються лише security definer-функціями
create table public.property_stats (
  property_id     uuid primary key references public.properties (id) on delete cascade,
  views_count     integer not null default 0,
  favorites_count integer not null default 0
);

create function public.create_property_stats() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.property_stats (property_id) values (new.id);
  return new;
end $$;
create trigger properties_stats_trg after insert on public.properties
  for each row execute function public.create_property_stats();

-- ───────────── property_images ─────────────
create table public.property_images (
  id           uuid primary key default gen_random_uuid(),
  property_id  uuid not null references public.properties (id) on delete cascade,
  storage_path text not null,
  position     smallint not null default 0,
  is_cover     boolean not null default false,
  created_at   timestamptz not null default now()
);
create index property_images_property_idx on public.property_images (property_id, position);
create unique index property_images_one_cover on public.property_images (property_id) where is_cover;

-- ───────────── favorites ─────────────
create table public.favorites (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  property_id uuid not null references public.properties (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, property_id)
);
create index favorites_property_idx on public.favorites (property_id);

create function public.favorites_counter() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update public.property_stats set favorites_count = favorites_count + 1 where property_id = new.property_id;
  else
    update public.property_stats set favorites_count = greatest(favorites_count - 1, 0) where property_id = old.property_id;
  end if;
  return null;
end $$;
create trigger favorites_counter_trg after insert or delete on public.favorites
  for each row execute function public.favorites_counter();

-- ───────────── conversations / messages ─────────────
create table public.conversations (
  id              uuid primary key default gen_random_uuid(),
  property_id     uuid not null references public.properties (id) on delete cascade,
  tenant_id       uuid not null references public.profiles (id) on delete cascade,
  owner_id        uuid not null references public.profiles (id) on delete cascade,
  last_message_at timestamptz not null default now(),
  created_at      timestamptz not null default now(),
  unique (property_id, tenant_id),
  check (tenant_id <> owner_id)
);
create index conversations_tenant_idx on public.conversations (tenant_id, last_message_at desc);
create index conversations_owner_idx  on public.conversations (owner_id, last_message_at desc);

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 4000),
  read_at         timestamptz,
  created_at      timestamptz not null default now()
);
create index messages_conversation_idx on public.messages (conversation_id, created_at);
create index messages_unread_idx on public.messages (conversation_id) where read_at is null;

-- Ліміт: не більше 30 повідомлень на хвилину від одного користувача
create function public.messages_rate_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.messages
      where sender_id = new.sender_id and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate limit exceeded' using errcode = '54000';
  end if;
  return new;
end $$;
create trigger messages_rate_limit_trg before insert on public.messages
  for each row execute function public.messages_rate_limit();

-- Після нового повідомлення: оновити діалог і створити сповіщення співрозмовнику
create function public.messages_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  c public.conversations;
begin
  select * into c from public.conversations where id = new.conversation_id;
  update public.conversations set last_message_at = new.created_at where id = c.id;
  insert into public.notifications (user_id, type, title, body, data)
  values (
    case when new.sender_id = c.tenant_id then c.owner_id else c.tenant_id end,
    'new_message', 'Нове повідомлення', left(new.body, 140),
    jsonb_build_object('conversation_id', c.id)
  );
  return new;
end $$;

-- ───────────── property_views ─────────────
create table public.property_views (
  id          uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  viewer_id   uuid references public.profiles (id) on delete set null,
  session_id  text check (session_id is null or char_length(session_id) between 8 and 64),
  created_at  timestamptz not null default now()
);
create index property_views_property_idx on public.property_views (property_id, created_at desc);
create index property_views_viewer_idx   on public.property_views (viewer_id, created_at desc);

-- Єдиний шлях запису перегляду: без дублів за 24 год, без самоперегляду власника
create function public.record_property_view(p_property_id uuid, p_session text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
begin
  select owner_id into v_owner from public.properties where id = p_property_id and status = 'active';
  if v_owner is null or v_owner = v_uid then return; end if;
  if v_uid is null and (p_session is null or char_length(p_session) not between 8 and 64) then return; end if;

  if exists (
    select 1 from public.property_views
    where property_id = p_property_id
      and created_at > now() - interval '24 hours'
      and ((v_uid is not null and viewer_id = v_uid) or (v_uid is null and session_id = p_session))
  ) then return; end if;

  insert into public.property_views (property_id, viewer_id, session_id)
  values (p_property_id, v_uid, case when v_uid is null then p_session end);
  update public.property_stats set views_count = views_count + 1 where property_id = p_property_id;
end $$;

-- ───────────── reports ─────────────
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      public.report_reason not null,
  details     text check (char_length(details) <= 2000),
  status      public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (property_id, reporter_id)
);
create index reports_status_idx on public.reports (status, created_at desc);

-- ───────────── notifications ─────────────
create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       public.notification_type not null,
  title      text not null,
  body       text,
  data       jsonb not null default '{}',
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create trigger messages_after_insert_trg after insert on public.messages
  for each row execute function public.messages_after_insert();

-- ───────────── saved_searches ─────────────
create table public.saved_searches (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles (id) on delete cascade,
  name             text not null check (char_length(name) between 1 and 80),
  filters          jsonb not null default '{}',
  notify_frequency public.notify_frequency not null default 'instant',
  last_notified_at timestamptz,
  created_at       timestamptz not null default now()
);
create index saved_searches_user_idx on public.saved_searches (user_id);
create index saved_searches_instant_idx on public.saved_searches (notify_frequency) where notify_frequency = 'instant';

-- Миттєві сповіщення: коли оголошення стає активним — шукаємо збережені пошуки.
-- Ключі filters: city, district, property_type, price_min, price_max, rooms_min, rooms_max
create function public.notify_saved_search_matches() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'active' and old.status is distinct from 'active' then
    insert into public.notifications (user_id, type, title, body, data)
    select ss.user_id, 'new_match', 'Нове оголошення за вашим пошуком', new.title,
           jsonb_build_object('property_id', new.id, 'saved_search_id', ss.id)
    from public.saved_searches ss
    where ss.notify_frequency = 'instant'
      and ss.user_id <> new.owner_id
      and (ss.filters ->> 'city' is null or lower(ss.filters ->> 'city') = lower(new.city))
      and (ss.filters ->> 'district' is null or lower(ss.filters ->> 'district') = lower(coalesce(new.district, '')))
      and (ss.filters ->> 'property_type' is null or ss.filters ->> 'property_type' = new.property_type::text)
      and (ss.filters ->> 'price_min' is null or new.price_uah >= (ss.filters ->> 'price_min')::int)
      and (ss.filters ->> 'price_max' is null or new.price_uah <= (ss.filters ->> 'price_max')::int)
      and (ss.filters ->> 'rooms_min' is null or new.rooms >= (ss.filters ->> 'rooms_min')::int)
      and (ss.filters ->> 'rooms_max' is null or new.rooms <= (ss.filters ->> 'rooms_max')::int);
  end if;
  return new;
end $$;
create trigger properties_notify_trg after update of status on public.properties
  for each row execute function public.notify_saved_search_matches();

-- ───────────── Realtime ─────────────
alter publication supabase_realtime add table public.messages, public.notifications;

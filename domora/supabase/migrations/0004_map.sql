-- DOMORA · Міграція 0004 · Карта
-- 1) Координати завжди заокруглюються на сервері (~165 м), навіть якщо клієнт надішле точні.
-- 2) Функція для читання координат оголошення (geography не віддається клієнту як числа).

create function public.round_property_location() returns trigger
language plpgsql set search_path = public, extensions as $$
begin
  if new.location is not null then
    new.location := st_snaptogrid(new.location::geometry, 0.0015)::geography;
  end if;
  return new;
end $$;

create trigger properties_round_location_trg
  before insert or update of location on public.properties
  for each row execute function public.round_property_location();

-- security invoker: діє RLS (активні бачать усі, чернетки лише власник/адмін)
create function public.get_property_location(p_property_id uuid)
returns table (lat double precision, lng double precision)
language sql stable set search_path = public, extensions as $$
  select st_y(location::geometry), st_x(location::geometry)
  from public.properties
  where id = p_property_id and location is not null
$$;

-- DOMORA · Тестові дані: 12 активних оголошень у різних містах
-- Запуск: Supabase → SQL Editor → вставити → Run (після міграцій 0001-0004).
-- Оголошення створюються від імені першого власника/рієлтора/адміна з таблиці profiles,
-- тож спершу зареєструйте акаунт власника. Повторний запуск дублікатів не створює.
-- Фото не додаються (потрібні файли в Storage): завантажте їх через форму редагування.

do $$
declare
  owner uuid;
begin
  perform set_config('search_path', 'public, extensions', true);

  select id into owner
  from public.profiles
  where role in ('owner', 'realtor', 'admin') and not is_blocked
  order by (role = 'admin'), created_at
  limit 1;

  if owner is null then
    raise exception 'Немає жодного акаунта власника. Зареєструйтесь у застосунку як «Власник» і запустіть seed ще раз.';
  end if;

  insert into public.properties (
    owner_id, title, description, property_type, status, owner_type, city, district, street, location,
    rooms, area_total, bathrooms, floor, total_floors, price_uah, deposit_uah, utilities_included,
    min_lease_months, furnished, has_appliances, has_balcony, has_parking, pets_allowed, children_allowed,
    heating, amenities
  )
  select
    owner, v.title, v.descr, v.ptype::public.property_type, 'active'::public.listing_status, 'owner'::public.owner_type, v.city, v.district, v.street,
    st_setsrid(st_makepoint(v.lng, v.lat), 4326)::geography,
    v.rooms, v.area, v.baths, v.floor, v.tfloors, v.price, v.deposit, v.utilities,
    v.minlease, v.furnished, v.appliances, v.balcony, v.parking, v.pets, v.children,
    v.heating::public.heating_type, v.amenities
  from (values
    ('Світла 1-кімнатна квартира біля Золотих Воріт', 'Квартира після ремонту в історичному центрі. Є вся необхідна техніка, тиха вулиця, поряд метро.', 'apartment', 'Київ', 'Шевченківський', 'вул. Ярославів Вал', 50.4486, 30.5139, 1, 38.0, 1, 4, 5, 17000, 17000, false, 6, true, true, false, false, false, true, 'central', array['Wi-Fi','Кондиціонер']),
    ('Простора 2-кімнатна на Подолі з балконом', 'Окрема спальня й вітальня, великий балкон з видом на двір. Поруч набережна та кав''ярні.', 'apartment', 'Київ', 'Подільський', 'вул. Притисько-Микільська', 50.4665, 30.5152, 2, 62.5, 1, 3, 9, 24000, 24000, false, 12, true, true, true, true, true, true, 'central', array['Посудомийна машина','Wi-Fi']),
    ('Сучасна студія на Лук''янівці', 'Компактна студія з якісними меблями та технікою, є паркінг у дворі.', 'studio', 'Київ', 'Шевченківський', 'вул. Дегтярівська', 50.4617, 30.4801, 1, 28.0, 1, 7, 16, 15500, 15500, true, 6, true, true, true, true, false, false, 'individual_gas', array['Консьєрж']),
    ('3-кімнатна для родини біля парку Шевченка', 'Три ізольовані кімнати, два санвузли, поряд школа та дитячий садок.', 'apartment', 'Київ', 'Солом''янський', 'просп. Повітрофлотський', 50.4402, 30.4689, 3, 84.0, 2, 5, 9, 32000, 32000, false, 12, true, true, true, true, true, true, 'central', array['Комора','Wi-Fi']),
    ('Затишна 2-кімнатна у центрі Львова', 'Австрійський будинок, високі стелі, повністю мебльована. Пішки до площі Ринок.', 'apartment', 'Львів', 'Галицький', 'вул. Руська', 49.8420, 24.0322, 2, 55.0, 1, 2, 4, 21000, 21000, false, 6, true, true, false, false, true, true, 'individual_gas', array['Wi-Fi','Піч']),
    ('Нова 1-кімнатна на Сихові', 'Сучасний ЖК, поряд зупинка та супермаркет. Є паркомісце у дворі.', 'apartment', 'Львів', 'Сихівський', 'вул. Стрийська', 49.7957, 24.0498, 1, 36.0, 1, 9, 16, 11500, 11500, false, 6, true, true, true, true, false, true, 'individual_gas', array['Лічильники']),
    ('Будинок з садом у Винниках', 'Окремий будинок із подвір''ям, гаражем та камінним залом. Спокійний район поруч із лісом.', 'house', 'Львів', 'Франківський', 'вул. Лісна', 49.8205, 24.0112, 4, 140.0, 2, 1, 2, 38000, 38000, false, 12, true, true, true, true, true, true, 'autonomous', array['Камін','Гараж','Сад']),
    ('Кімната в сталінці біля Політеху', 'Окрема кімната в квартирі з двома студентами, всі зручності, швидкий інтернет.', 'room', 'Львів', 'Шевченківський', 'вул. Степана Бандери', 49.8355, 24.0132, 1, 16.0, 1, 3, 5, 5500, 5500, true, 3, true, false, false, false, false, false, 'central', array['Wi-Fi']),
    ('2-кімнатна з видом на Дніпро', 'Панорамні вікна, нова техніка, консьєрж та підземний паркінг.', 'apartment', 'Дніпро', 'Центральний', 'просп. Дмитра Яворницького', 48.4647, 35.0462, 2, 60.0, 1, 12, 20, 19500, 19500, false, 6, true, true, true, true, true, true, 'individual_gas', array['Кондиціонер','Консьєрж']),
    ('Квартира біля моря в Одесі', 'Три хвилини до Аркадії, свіжий ремонт, є кондиціонер та балкон.', 'apartment', 'Одеса', 'Приморський', 'вул. Гагарінське плато', 46.4339, 30.7627, 2, 58.0, 1, 6, 10, 22000, 22000, false, 6, true, true, true, false, false, true, 'individual_gas', array['Кондиціонер','Wi-Fi']),
    ('1-кімнатна на Салтівці, недорого', 'Простий, але охайний варіант для спокійного життя, поряд метро та ринок.', 'apartment', 'Харків', 'Салтівський', 'просп. Тракторобудівників', 49.9935, 36.2304, 1, 33.0, 1, 5, 9, 7500, 7500, false, 6, false, true, false, false, true, true, 'central', array[]::text[]),
    ('Затишна квартира-таунхаус у Вінниці', 'Двоповерховий таунхаус із гаражем, окремий вхід і двір. Підійде родині.', 'townhouse', 'Вінниця', 'Замостя', 'вул. Пирогова', 49.2328, 28.4682, 3, 96.0, 2, 1, 2, 20000, 20000, false, 12, true, true, true, true, true, true, 'autonomous', array['Гараж','Двір'])
  ) as v(title, descr, ptype, city, district, street, lat, lng, rooms, area, baths, floor, tfloors, price, deposit, utilities, minlease, furnished, appliances, balcony, parking, pets, children, heating, amenities)
  where not exists (select 1 from public.properties p where p.title = v.title);

  -- Різні дати публікації та популярність, щоб сортування мало на чому працювати
  update public.properties
  set published_at = now() - (random() * 20 || ' days')::interval
  where owner_id = owner and published_at > now() - interval '1 minute';

  update public.property_stats s
  set views_count = floor(random() * 250)::int, favorites_count = floor(random() * 15)::int
  from public.properties p
  where p.id = s.property_id and p.owner_id = owner and s.views_count = 0;

  raise notice 'Готово: додано тестові оголошення для власника %', owner;
end $$;

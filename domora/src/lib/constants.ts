// Міста для швидкого вибору. Форма створення оголошення (Етап 3) теж використовує
// цей список, щоб назви міст у БД збігалися з фільтрами.
export const CITIES = [
  "Київ",
  "Львів",
  "Харків",
  "Одеса",
  "Дніпро",
  "Запоріжжя",
  "Вінниця",
  "Івано-Франківськ",
] as const;

// Значення відповідають enum public.property_type у БД
export const PROPERTY_TYPES = [
  { value: "apartment", label: "Квартира" },
  { value: "house", label: "Будинок" },
  { value: "room", label: "Кімната" },
  { value: "studio", label: "Студія" },
  { value: "townhouse", label: "Таунхаус" },
] as const;

export const PROPERTY_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  PROPERTY_TYPES.map((t) => [t.value, t.label]),
);

export const HEATING = [
  { value: "central", label: "Центральне" },
  { value: "individual_gas", label: "Індивідуальне газове" },
  { value: "electric", label: "Електричне" },
  { value: "autonomous", label: "Автономне" },
  { value: "none", label: "Немає" },
] as const;

export const HEATING_LABEL: Record<string, string> = Object.fromEntries(HEATING.map((h) => [h.value, h.label]));

export const SORT_OPTIONS = [
  { value: "newest", label: "Спочатку нові" },
  { value: "price_asc", label: "Дешевші" },
  { value: "price_desc", label: "Дорожчі" },
  { value: "popular", label: "Популярні" },
] as const;

export const REPORT_REASONS = [
  { value: "fraud", label: "Шахрайство" },
  { value: "wrong_info", label: "Неправдива інформація" },
  { value: "duplicate", label: "Дублікат оголошення" },
  { value: "unavailable", label: "Житло вже не доступне" },
  { value: "inappropriate", label: "Неприйнятний вміст" },
  { value: "other", label: "Інше" },
] as const;

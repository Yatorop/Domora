"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES, HEATING, PROPERTY_TYPES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Draft = Record<string, string>;
const NON_FILTER_KEYS = ["sort", "view", "page"];
const input =
  "h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm outline-none transition-colors focus:border-accent focus:ring-2 focus:ring-accent/20";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="border-b border-line py-5 first:pt-0">
      <legend className="mb-3 text-sm font-medium">{title}</legend>
      {children}
    </fieldset>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-4 py-2 text-sm transition-colors",
        active ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-foreground/30",
      )}
    >
      {children}
    </button>
  );
}

/** initialQuery = поточні фільтри з URL. Компонент перемонтовується через key при зміні URL. */
export function FilterPanel({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft>(() => Object.fromEntries(new URLSearchParams(initialQuery)));
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = (k: string, v: string) =>
    setDraft((d) => {
      const n = { ...d };
      if (v === "") delete n[k];
      else n[k] = v;
      return n;
    });
  const toggleList = (k: string, v: string) => {
    const cur = (draft[k] ?? "").split(",").filter(Boolean);
    set(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(","));
  };
  const has = (k: string, v: string) => (draft[k] ?? "").split(",").includes(v);
  const activeCount = Object.keys(draft).filter((k) => !NON_FILTER_KEYS.includes(k)).length;

  function apply() {
    const params = new URLSearchParams(draft);
    params.delete("page");
    const qs = params.toString();
    setOpen(false);
    startTransition(() => router.push(qs ? `/catalog?${qs}` : "/catalog"));
  }

  const num = (key: string, placeholder: string) => (
    <input
      type="number"
      inputMode="numeric"
      min={0}
      placeholder={placeholder}
      aria-label={placeholder}
      value={draft[key] ?? ""}
      onChange={(e) => set(key, e.target.value)}
      className={input}
    />
  );
  const check = (key: string, label: string) => (
    <label key={key} className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
      <input
        type="checkbox"
        checked={draft[key] === "1"}
        onChange={(e) => set(key, e.target.checked ? "1" : "")}
        className="size-5 rounded border-line accent-[var(--accent)]"
      />
      {label}
    </label>
  );

  const fields = (
    <div>
      <Group title="Місто">
        <select value={draft.city ?? ""} onChange={(e) => set("city", e.target.value)} className={input}>
          <option value="">Усі міста</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Район"
          aria-label="Район"
          value={draft.district ?? ""}
          onChange={(e) => set("district", e.target.value)}
          className={cn(input, "mt-2")}
        />
        <input
          type="search"
          placeholder="Вулиця або ключове слово"
          aria-label="Вулиця або ключове слово"
          value={draft.q ?? ""}
          onChange={(e) => set("q", e.target.value)}
          className={cn(input, "mt-2")}
        />
      </Group>
      <Group title="Ціна, ₴ / міс">
        <div className="grid grid-cols-2 gap-2">
          {num("price_min", "Від")}
          {num("price_max", "До")}
        </div>
      </Group>
      <Group title="Кімнати">
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((n) => (
            <Chip key={n} active={has("rooms", String(n))} onClick={() => toggleList("rooms", String(n))}>
              {n === 4 ? "4+" : n}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Тип нерухомості">
        <div className="flex flex-wrap gap-2">
          {PROPERTY_TYPES.map((t) => (
            <Chip key={t.value} active={has("type", t.value)} onClick={() => toggleList("type", t.value)}>
              {t.label}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Площа, м²">
        <div className="grid grid-cols-2 gap-2">
          {num("area_min", "Від")}
          {num("area_max", "До")}
        </div>
      </Group>
      <Group title="Поверх">
        <div className="grid grid-cols-2 gap-2">
          {num("floor_min", "Від")}
          {num("floor_max", "До")}
        </div>
        <div className="mt-2">{num("tf_min", "Поверховість будинку від")}</div>
      </Group>
      <Group title="Санвузли">
        <div className="flex gap-2">
          {[1, 2, 3].map((n) => (
            <Chip key={n} active={draft.baths === String(n)} onClick={() => set("baths", draft.baths === String(n) ? "" : String(n))}>
              {n === 3 ? "3+" : `від ${n}`}
            </Chip>
          ))}
        </div>
      </Group>
      <Group title="Умови та зручності">
        {check("furnished", "Є меблі")}
        {check("appliances", "Є побутова техніка")}
        {check("balcony", "Є балкон")}
        {check("parking", "Є паркінг")}
        {check("pets", "Можна з тваринами")}
        {check("children", "Можна з дітьми")}
      </Group>
      <Group title="Опалення">
        <select value={draft.heating ?? ""} onChange={(e) => set("heating", e.target.value)} className={input}>
          <option value="">Будь-яке</option>
          {HEATING.map((h) => (
            <option key={h.value} value={h.value}>
              {h.label}
            </option>
          ))}
        </select>
      </Group>
      <Group title="Хто здає">
        <select value={draft.owner ?? ""} onChange={(e) => set("owner", e.target.value)} className={input}>
          <option value="">Власник або агентство</option>
          <option value="owner">Власник</option>
          <option value="agency">Агентство</option>
        </select>
      </Group>
      <Group title="Дата публікації">
        <select value={draft.since ?? ""} onChange={(e) => set("since", e.target.value)} className={input}>
          <option value="">За весь час</option>
          <option value="1">За останню добу</option>
          <option value="7">За тиждень</option>
          <option value="30">За місяць</option>
        </select>
      </Group>
    </div>
  );

  const actions = (
    <div className="flex items-center gap-3 border-t border-line bg-background pt-4">
      <Button type="button" onClick={apply} disabled={pending} className="flex-1">
        {pending ? "Шукаємо…" : "Показати"}
      </Button>
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          startTransition(() => router.push("/catalog"));
        }}
        className="text-sm text-muted underline-offset-4 hover:text-foreground hover:underline"
      >
        Скинути все
      </button>
    </div>
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-5 text-sm font-medium lg:hidden"
      >
        <SlidersHorizontal className="size-4" aria-hidden="true" />
        Фільтри{activeCount > 0 && <span className="rounded-full bg-accent px-2 text-xs text-white">{activeCount}</span>}
      </button>

      <aside aria-label="Фільтри" className="sticky top-24 hidden max-h-[calc(100dvh-7rem)] flex-col overflow-hidden lg:flex">
        <div className="-mr-2 flex-1 overflow-y-auto pr-2">{fields}</div>
        {actions}
      </aside>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-[60] flex flex-col bg-background px-5 pb-5 pt-4 lg:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "tween", duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label="Фільтри"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl">Фільтри</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Закрити" className="inline-flex size-11 items-center justify-center rounded-full hover:bg-foreground/5">
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{fields}</div>
            {actions}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

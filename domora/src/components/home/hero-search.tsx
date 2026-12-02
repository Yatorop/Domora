"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ChevronDown, Home, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CITIES, PROPERTY_TYPES } from "@/lib/constants";

const field =
  "w-full appearance-none bg-transparent pr-6 text-base font-medium text-foreground outline-none";

export function HeroSearch() {
  const router = useRouter();
  const [city, setCity] = useState("");
  const [type, setType] = useState("");

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (city) params.set("city", city);
    if (type) params.set("type", type);
    const qs = params.toString();
    router.push(qs ? `/catalog?${qs}` : "/catalog");
  }

  return (
    <form
      onSubmit={onSubmit}
      role="search"
      aria-label="Пошук нерухомості"
      className="grid gap-2 rounded-[1.75rem] border border-line bg-surface p-2 shadow-soft sm:grid-cols-[1fr_1fr_auto]"
    >
      <label className="relative flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-foreground/[0.03] focus-within:bg-foreground/[0.03]">
        <MapPin className="size-5 shrink-0 text-accent" aria-hidden="true" />
        <span className="flex-1">
          <span className="block text-xs text-muted">Місто</span>
          <select value={city} onChange={(e) => setCity(e.target.value)} className={field}>
            <option value="">Усі міста</option>
            {CITIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </span>
        <ChevronDown className="pointer-events-none absolute right-4 size-4 text-muted" aria-hidden="true" />
      </label>

      <label className="relative flex cursor-pointer items-center gap-3 rounded-2xl px-4 py-3 transition-colors hover:bg-foreground/[0.03] focus-within:bg-foreground/[0.03]">
        <Home className="size-5 shrink-0 text-accent" aria-hidden="true" />
        <span className="flex-1">
          <span className="block text-xs text-muted">Тип житла</span>
          <select value={type} onChange={(e) => setType(e.target.value)} className={field}>
            <option value="">Будь-який</option>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </span>
        <ChevronDown className="pointer-events-none absolute right-4 size-4 text-muted" aria-hidden="true" />
      </label>

      <Button type="submit" size="lg" className="h-auto min-h-14 sm:px-8">
        <Search className="size-5" aria-hidden="true" />
        Знайти
      </Button>
    </form>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { LayoutGrid, List, Map as MapIcon } from "lucide-react";
import { SORT_OPTIONS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type Props = { query: string; sort: string; view: "grid" | "list" | "map" };

export function Toolbar({ query, sort, view }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function update(key: string, value: string, defaultValue: string) {
    const p = new URLSearchParams(query);
    if (value === defaultValue) p.delete(key);
    else p.set(key, value);
    p.delete("page");
    const qs = p.toString();
    startTransition(() => router.push(qs ? `/catalog?${qs}` : "/catalog"));
  }

  return (
    <div className={cn("flex items-center gap-3 transition-opacity", pending && "opacity-60")}>
      <label className="flex items-center gap-2 text-sm">
        <span className="sr-only sm:not-sr-only text-muted">Сортування</span>
        <select
          value={sort}
          onChange={(e) => update("sort", e.target.value, "newest")}
          className="h-11 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-accent"
        >
          {SORT_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
      <div role="group" aria-label="Вигляд" className="flex rounded-full border border-line bg-surface p-1">
        {(
          [
            ["grid", LayoutGrid, "Плитка"],
            ["list", List, "Список"],
            ["map", MapIcon, "Карта"],
          ] as const
        ).map(([value, Icon, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            aria-label={label}
            onClick={() => update("view", value, "grid")}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-full transition-colors",
              view === value ? "bg-accent text-white" : "text-muted hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
          </button>
        ))}
      </div>
    </div>
  );
}

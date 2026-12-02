"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Scale, X } from "lucide-react";
import { MAX_COMPARE, useCompare } from "@/lib/compare/store";

/** Плаваюча панель: з'являється, коли обрано хоча б одне оголошення */
export function CompareBar() {
  const { ids, clear } = useCompare();
  const pathname = usePathname();
  if (ids.length === 0 || pathname.startsWith("/compare")) return null;

  return (
    <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
      <div role="region" aria-label="Порівняння" className="flex items-center gap-2 rounded-full border border-line bg-graphite py-2 pl-5 pr-2 text-white shadow-soft">
        <Scale className="size-4 text-emerald-300" aria-hidden="true" />
        <span className="text-sm">
          Порівняння: {ids.length}/{MAX_COMPARE}
        </span>
        <Link
          href={`/compare?ids=${ids.join(",")}`}
          aria-disabled={ids.length < 2}
          className={`ml-2 inline-flex h-9 items-center rounded-full px-4 text-sm font-medium ${ids.length < 2 ? "pointer-events-none bg-white/20 text-white/50" : "bg-white text-accent hover:bg-accent-soft"}`}
        >
          {ids.length < 2 ? "Додайте ще одне" : "Порівняти"}
        </Link>
        <button type="button" onClick={clear} aria-label="Очистити порівняння" className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/10">
          <X className="size-4" />
        </button>
      </div>
    </div>
  );
}

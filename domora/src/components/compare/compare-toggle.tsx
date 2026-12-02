"use client";

import { useState } from "react";
import { Scale } from "lucide-react";
import { MAX_COMPARE, useCompare } from "@/lib/compare/store";
import { cn } from "@/lib/utils";

type Props = { id: string; variant?: "overlay" | "button"; className?: string };

export function CompareToggle({ id, variant = "overlay", className }: Props) {
  const { ids, toggle } = useCompare();
  const [notice, setNotice] = useState(false);
  const active = ids.includes(id);

  function onClick() {
    const result = toggle(id);
    setNotice(result === "full");
    if (result === "full") setTimeout(() => setNotice(false), 2500);
  }

  if (variant === "button") {
    return (
      <div>
        <button
          type="button"
          onClick={onClick}
          aria-pressed={active}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-all active:scale-95",
            active ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface hover:border-foreground/30",
            className,
          )}
        >
          <Scale className="size-4" aria-hidden="true" />
          {active ? "В порівнянні" : "Порівняти"}
        </button>
        {notice && (
          <p role="status" className="mt-2 text-sm text-red-600">
            Можна порівнювати не більше {MAX_COMPARE} оголошень
          </p>
        )}
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      aria-label={active ? "Прибрати з порівняння" : "Додати до порівняння"}
      title={notice ? `Не більше ${MAX_COMPARE} оголошень` : active ? "В порівнянні" : "Порівняти"}
      className={cn(
        "absolute right-3 top-3 z-10 inline-flex size-9 items-center justify-center rounded-full backdrop-blur transition-colors",
        active ? "bg-accent text-white" : "bg-white/85 text-foreground hover:bg-white",
        notice && "ring-2 ring-red-500",
        className,
      )}
    >
      <Scale className="size-4" aria-hidden="true" />
    </button>
  );
}

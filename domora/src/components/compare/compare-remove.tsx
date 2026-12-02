"use client";

import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useCompare } from "@/lib/compare/store";

export function CompareRemove({ id, ids }: { id: string; ids: string[] }) {
  const router = useRouter();
  const { remove } = useCompare();
  return (
    <button
      type="button"
      aria-label="Прибрати з порівняння"
      onClick={() => {
        remove(id);
        const rest = ids.filter((x) => x !== id);
        router.replace(rest.length ? `/compare?ids=${rest.join(",")}` : "/compare");
      }}
      className="inline-flex size-8 items-center justify-center rounded-full bg-foreground/5 hover:bg-foreground/10"
    >
      <X className="size-4" />
    </button>
  );
}

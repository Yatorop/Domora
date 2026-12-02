"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Heart } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

type Props = { propertyId: string; userId: string | null; initial: boolean };

export function FavoriteButton({ propertyId, userId, initial }: Props) {
  const router = useRouter();
  const [active, setActive] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (!userId) return router.push(`/login?next=${encodeURIComponent(`/property/${propertyId}`)}`);
    const next = !active;
    setActive(next); // оптимістично
    setError(null);
    startTransition(async () => {
      const supabase = createClient();
      const { error: err } = next
        ? await supabase.from("favorites").insert({ user_id: userId, property_id: propertyId })
        : await supabase.from("favorites").delete().eq("user_id", userId).eq("property_id", propertyId);
      if (err && err.code !== "23505") {
        setActive(!next);
        setError("Не вдалося зберегти. Спробуйте ще раз.");
      }
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        aria-pressed={active}
        className={cn(
          "inline-flex h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-all active:scale-95",
          active ? "border-accent bg-accent-soft text-accent" : "border-line bg-surface hover:border-foreground/30",
        )}
      >
        <Heart className={cn("size-4 transition-transform", active && "scale-110 fill-current")} aria-hidden="true" />
        {active ? "В обраному" : "В обране"}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

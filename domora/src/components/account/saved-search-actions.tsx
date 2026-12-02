"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = { id: string; query: string; frequency: string };
const small = "h-9 px-4 text-sm";

export function SavedSearchActions({ id, query, frequency }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: () => PromiseLike<{ error: unknown }>) =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await fn();
      if (err) return setError("Не вдалося виконати дію.");
      router.refresh();
    });

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Link href={query ? `/catalog?${query}` : "/catalog"} className={buttonStyles({ className: small })}>
          Відкрити
        </Link>
        <label className="flex items-center gap-2 text-sm">
          <span className="sr-only">Сповіщення</span>
          <select
            value={frequency === "off" ? "off" : "instant"}
            disabled={pending}
            onChange={(e) => run(() => createClient().from("saved_searches").update({ notify_frequency: e.target.value }).eq("id", id))}
            className="h-9 rounded-full border border-line bg-surface px-3 text-sm"
          >
            <option value="instant">Сповіщати одразу</option>
            <option value="off">Без сповіщень</option>
          </select>
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (window.confirm("Видалити збережений пошук?")) run(() => createClient().from("saved_searches").delete().eq("id", id));
          }}
          className={buttonStyles({ variant: "ghost", className: `${small} text-red-600 hover:bg-red-50` })}
        >
          Видалити
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { BellPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { defaultSearchName, savedSearchFilters } from "@/lib/search/saved";
import { toQuery, type CatalogFilters } from "@/lib/search/filters";

export function SaveSearch({ filters }: { filters: CatalogFilters }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState(() => defaultSearchName(filters));
  const [frequency, setFrequency] = useState<"instant" | "off">("instant");
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  async function open() {
    const { data } = await createClient().auth.getUser();
    if (!data.user) {
      const q = toQuery(filters);
      return router.push(`/login?next=${encodeURIComponent(q ? `/catalog?${q}` : "/catalog")}`);
    }
    setStatus(null);
    dialog.current?.showModal();
  }

  function save() {
    const trimmed = name.trim();
    if (!trimmed) return setStatus({ kind: "error", text: "Вкажіть назву пошуку" });
    startTransition(async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return setStatus({ kind: "error", text: "Увійдіть, щоб зберегти пошук" });
      const { error } = await supabase.from("saved_searches").insert({
        user_id: user.id,
        name: trimmed.slice(0, 80),
        filters: savedSearchFilters(filters),
        notify_frequency: frequency,
      });
      setStatus(error ? { kind: "error", text: "Не вдалося зберегти пошук." } : { kind: "success", text: "Пошук збережено" });
    });
  }

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => void open()}>
        <BellPlus className="size-4" aria-hidden="true" />
        Зберегти пошук
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="save-search-title"
        className="m-auto w-[min(92vw,26rem)] rounded-3xl border border-line bg-surface p-6 text-foreground backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        <h2 id="save-search-title" className="font-serif text-2xl">
          Зберегти пошук
        </h2>
        <label className="mt-5 block text-sm">
          <span className="mb-1.5 block font-medium">Назва</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} className="h-11 w-full rounded-xl border border-line bg-surface px-3 outline-none focus:border-accent" />
        </label>
        <fieldset className="mt-4">
          <legend className="mb-1.5 text-sm font-medium">Сповіщення про нові оголошення</legend>
          <div className="flex gap-2">
            {(
              [
                ["instant", "Одразу"],
                ["off", "Вимкнено"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="cursor-pointer">
                <input type="radio" name="freq" value={value} checked={frequency === value} onChange={() => setFrequency(value)} className="peer sr-only" />
                <span className="block rounded-full border border-line px-4 py-2 text-sm peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:outline-2 peer-focus-visible:outline-accent">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {status && (
          <p role={status.kind === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status.kind === "error" ? "text-red-600" : "text-accent"}`}>
            {status.text}{" "}
            {status.kind === "success" && (
              <Link href="/account/saved-searches" className="underline underline-offset-4">
                Мої пошуки
              </Link>
            )}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => dialog.current?.close()}>
            Закрити
          </Button>
          <Button onClick={save} disabled={pending || status?.kind === "success"}>
            {pending ? "Зберігаємо…" : "Зберегти"}
          </Button>
        </div>
      </dialog>
    </>
  );
}

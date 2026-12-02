"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = { id: string; status: string; photoPaths: string[] };
const small = "h-9 px-4 text-sm";

/** Права перевіряє БД: RPC admin_moderate_property виконується лише для admin */
export function ModerationActions({ id, status, photoPaths }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const moderate = (next: "active" | "rejected" | "archived", reason: string | null) =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await createClient().rpc("admin_moderate_property", { p_id: id, p_status: next, p_note: reason });
      if (err) return setError("Не вдалося виконати дію.");
      setRejecting(false);
      setNote("");
      router.refresh();
    });

  const remove = () => {
    if (!window.confirm("Видалити оголошення назавжди?")) return;
    startTransition(async () => {
      setError(null);
      const supabase = createClient();
      if (photoPaths.length) await supabase.storage.from("property-images").remove(photoPaths);
      const { error: err } = await supabase.from("properties").delete().eq("id", id);
      if (err) return setError("Не вдалося видалити оголошення.");
      router.refresh();
    });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/property/${id}`} className={buttonStyles({ variant: "secondary", className: small })}>
          Переглянути
        </Link>
        {status !== "active" && (
          <button type="button" disabled={pending} onClick={() => moderate("active", null)} className={buttonStyles({ className: small })}>
            Схвалити
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" disabled={pending} onClick={() => setRejecting((v) => !v)} className={buttonStyles({ variant: "secondary", className: small })}>
            Відхилити
          </button>
        )}
        {status === "active" && (
          <button type="button" disabled={pending} onClick={() => moderate("archived", null)} className={buttonStyles({ variant: "ghost", className: small })}>
            Зняти з публікації
          </button>
        )}
        <button type="button" disabled={pending} onClick={remove} className={buttonStyles({ variant: "ghost", className: `${small} text-red-600 hover:bg-red-50` })}>
          Видалити
        </button>
      </div>
      {rejecting && (
        <div className="mt-3 flex max-w-lg flex-col gap-2 sm:flex-row">
          <input
            value={note}
            onChange={(e) => setNote(e.target.value.slice(0, 300))}
            placeholder="Причина для власника"
            aria-label="Причина відхилення"
            className="h-9 flex-1 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-accent"
          />
          <button type="button" disabled={pending || note.trim().length < 3} onClick={() => moderate("rejected", note.trim())} className={buttonStyles({ className: small })}>
            Підтвердити
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

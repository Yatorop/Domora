"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = { id: string; status: string; photoPaths: string[] };

const TRANSITIONS: Record<string, { to: string; label: string }[]> = {
  draft: [{ to: "pending", label: "Відправити на модерацію" }],
  rejected: [{ to: "pending", label: "Надіслати повторно" }],
  active: [
    { to: "rented", label: "Позначити як здане" },
    { to: "archived", label: "Зняти з публікації" },
  ],
  archived: [{ to: "pending", label: "Опублікувати знову" }],
  rented: [{ to: "pending", label: "Опублікувати знову" }],
};

export function ListingActions({ id, status, photoPaths }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const change = (to: string) =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await createClient().from("properties").update({ status: to }).eq("id", id);
      if (err) return setError("Не вдалося змінити статус.");
      router.refresh();
    });

  const remove = () => {
    if (!window.confirm("Видалити оголошення назавжди? Цю дію не можна скасувати.")) return;
    startTransition(async () => {
      setError(null);
      const supabase = createClient();
      if (photoPaths.length) await supabase.storage.from("property-images").remove(photoPaths);
      const { error: err } = await supabase.from("properties").delete().eq("id", id);
      if (err) return setError("Не вдалося видалити оголошення.");
      router.refresh();
    });
  };

  const small = "h-9 px-4 text-sm";
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Link href={`/property/${id}`} className={buttonStyles({ variant: "secondary", className: small })}>
          Переглянути
        </Link>
        <Link href={`/account/listings/${id}/edit`} className={buttonStyles({ variant: "secondary", className: small })}>
          Редагувати
        </Link>
        {(TRANSITIONS[status] ?? []).map((t) => (
          <button key={t.to} type="button" disabled={pending} onClick={() => change(t.to)} className={buttonStyles({ variant: "ghost", className: small })}>
            {t.label}
          </button>
        ))}
        <button type="button" disabled={pending} onClick={remove} className={buttonStyles({ variant: "ghost", className: `${small} text-red-600 hover:bg-red-50` })}>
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MessageSquare, Phone } from "lucide-react";
import { Button, buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { formatPrice } from "@/lib/utils";

type Props = { propertyId: string; price: number; userId: string | null; isOwner: boolean; isActive: boolean };

export function ContactBox({ propertyId, price, userId, isOwner, isActive }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [phone, setPhone] = useState<string | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const loginUrl = `/login?next=${encodeURIComponent(`/property/${propertyId}`)}`;

  function message() {
    if (!userId) return router.push(loginUrl);
    setError(null);
    startTransition(async () => {
      const { data, error: err } = await createClient().rpc("start_conversation", { p_property_id: propertyId });
      if (err || !data) {
        console.error("[contact] start_conversation:", err?.message);
        return setError("Не вдалося почати діалог. Спробуйте ще раз.");
      }
      router.push(`/account/messages/${data as string}`);
    });
  }

  function showPhone() {
    if (!userId) return router.push(loginUrl);
    setError(null);
    startTransition(async () => {
      const { data, error: err } = await createClient().rpc("get_owner_contact", { p_property_id: propertyId });
      if (err) return setError("Не вдалося отримати контакт.");
      const row = (data as { phone: string | null }[] | null)?.[0];
      setPhone(row?.phone ?? null);
    });
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-6 shadow-soft">
      <p className="font-serif text-4xl">
        {formatPrice(price)}
        <span className="ml-1 font-sans text-base text-muted">/ міс</span>
      </p>

      <div className="mt-6 grid gap-3">
        {isOwner ? (
          <>
            <p className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent">Це ваше оголошення</p>
            <Link href={`/account/listings/${propertyId}/edit`} className={buttonStyles({ size: "lg", className: "w-full" })}>
              Редагувати
            </Link>
          </>
        ) : !isActive ? (
          <p className="rounded-xl bg-foreground/5 px-4 py-3 text-sm text-muted">Оголошення зараз недоступне для зв'язку</p>
        ) : (
          <>
            <Button size="lg" onClick={message} disabled={pending} className="w-full">
              <MessageSquare className="size-5" aria-hidden="true" />
              Написати власнику
            </Button>
            {phone ? (
              <a href={`tel:${phone}`} className={buttonStyles({ variant: "secondary", size: "lg", className: "w-full" })}>
                <Phone className="size-5" aria-hidden="true" />
                {phone}
              </a>
            ) : phone === null ? (
              <p className="text-center text-sm text-muted">Власник не вказав телефон. Напишіть у чат.</p>
            ) : (
              <Button variant="secondary" size="lg" onClick={showPhone} disabled={pending} className="w-full">
                <Phone className="size-5" aria-hidden="true" />
                Показати телефон
              </Button>
            )}
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
      {!userId && !isOwner && isActive && (
        <p className="mt-4 text-center text-xs text-muted">Для зв'язку з власником потрібно увійти в акаунт</p>
      )}
    </div>
  );
}

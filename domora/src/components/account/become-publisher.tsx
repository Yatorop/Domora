"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

/** Перемикання типу акаунта (RPC set_account_type; роль admin недоступна) */
export function BecomePublisher() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function choose(role: "owner" | "realtor") {
    setError(null);
    startTransition(async () => {
      const { error: err } = await createClient().rpc("set_account_type", { p_role: role });
      if (err) return setError("Не вдалося змінити тип акаунта.");
      router.refresh();
    });
  }

  return (
    <div className="rounded-3xl border border-line bg-surface p-8">
      <h2 className="font-serif text-2xl">Щоб розміщувати оголошення, потрібен акаунт власника або рієлтора</h2>
      <p className="mt-2 text-foreground/70">Тип акаунта можна змінити будь-коли в профілі.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Button onClick={() => choose("owner")} disabled={pending}>
          Я власник
        </Button>
        <Button variant="secondary" onClick={() => choose("realtor")} disabled={pending}>
          Я рієлтор
        </Button>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

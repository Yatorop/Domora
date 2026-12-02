"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

const small = "h-9 px-4 text-sm";

export function ReportActions({ reportId, propertyId, status }: { reportId: string; propertyId: string | null; status: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const run = (fn: (s: ReturnType<typeof createClient>) => Promise<{ message: string } | null>) =>
    startTransition(async () => {
      setError(null);
      const failure = await fn(createClient());
      if (failure) return setError("Не вдалося виконати дію.");
      router.refresh();
    });

  const resolve = (next: "resolved" | "dismissed") =>
    run(async (s) => (await s.rpc("admin_resolve_report", { p_id: reportId, p_status: next })).error);

  const takeDown = () =>
    run(async (s) => {
      if (!propertyId) return null;
      const a = await s.rpc("admin_moderate_property", { p_id: propertyId, p_status: "archived", p_note: "Знято за скаргою" });
      if (a.error) return a.error;
      return (await s.rpc("admin_resolve_report", { p_id: reportId, p_status: "resolved" })).error;
    });

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {propertyId && (
          <Link href={`/property/${propertyId}`} className={buttonStyles({ variant: "secondary", className: small })}>
            Оголошення
          </Link>
        )}
        {status === "open" && (
          <>
            {propertyId && (
              <button type="button" disabled={pending} onClick={takeDown} className={buttonStyles({ className: small })}>
                Зняти оголошення
              </button>
            )}
            <button type="button" disabled={pending} onClick={() => resolve("resolved")} className={buttonStyles({ variant: "secondary", className: small })}>
              Скаргу враховано
            </button>
            <button type="button" disabled={pending} onClick={() => resolve("dismissed")} className={buttonStyles({ variant: "ghost", className: small })}>
              Відхилити скаргу
            </button>
          </>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

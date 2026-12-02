"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buttonStyles } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

type Props = { userId: string; role: string; blocked: boolean; verified: boolean };
const small = "h-9 px-4 text-sm";

export function UserActions({ userId, role, blocked, verified }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const call = (fn: "admin_set_user_blocked" | "admin_set_user_verified", args: Record<string, unknown>) =>
    startTransition(async () => {
      setError(null);
      const { error: err } = await createClient().rpc(fn, args);
      if (err) return setError("Не вдалося виконати дію.");
      router.refresh();
    });

  if (role === "admin") return <span className="text-sm text-muted">Адміністратор</span>;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!blocked && !window.confirm("Заблокувати користувача?")) return;
            call("admin_set_user_blocked", { p_user: userId, p_blocked: !blocked });
          }}
          className={buttonStyles({ variant: blocked ? "primary" : "secondary", className: small })}
        >
          {blocked ? "Розблокувати" : "Заблокувати"}
        </button>
        {role !== "tenant" && (
          <button type="button" disabled={pending} onClick={() => call("admin_set_user_verified", { p_user: userId, p_verified: !verified })} className={buttonStyles({ variant: "ghost", className: small })}>
            {verified ? "Зняти верифікацію" : "Верифікувати"}
          </button>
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

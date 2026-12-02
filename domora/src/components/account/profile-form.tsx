"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const schema = z.object({
  fullName: z.string().trim().min(2, "Вкажіть ім'я").max(120, "Занадто довге ім'я"),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ""))
    .refine((v) => v === "" || /^\+?[0-9]{9,15}$/.test(v), "Формат: +380501234567"),
  agencyName: z.string().trim().max(160, "Занадто довго"),
});
type Values = z.input<typeof schema>;

type Props = { userId: string; role: string; email: string; initial: { fullName: string; phone: string; agencyName: string } };

const ROLES = [
  { value: "tenant", label: "Орендар" },
  { value: "owner", label: "Власник" },
  { value: "realtor", label: "Рієлтор" },
] as const;

export function ProfileForm({ userId, role, email, initial }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: initial });

  const onSubmit = handleSubmit((raw) =>
    startTransition(async () => {
      const v = schema.parse(raw);
      const { error } = await createClient()
        .from("profiles")
        .update({ full_name: v.fullName, phone: v.phone || null, agency_name: v.agencyName || null })
        .eq("id", userId);
      setMsg(error ? { kind: "error", text: "Не вдалося зберегти зміни." } : { kind: "success", text: "Збережено" });
      if (!error) router.refresh();
    }),
  );

  function changeRole(next: string) {
    startTransition(async () => {
      const { error } = await createClient().rpc("set_account_type", { p_role: next });
      setMsg(error ? { kind: "error", text: "Не вдалося змінити тип акаунта." } : { kind: "success", text: "Тип акаунта змінено" });
      if (!error) router.refresh();
    });
  }

  return (
    <div className="max-w-xl space-y-10">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label="Email" value={email} readOnly disabled />
        <Field label="Ім'я" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <Field label="Телефон" type="tel" autoComplete="tel" placeholder="+380501234567" hint="Показується лише авторизованим користувачам" error={errors.phone?.message} {...register("phone")} />
        {role === "realtor" && <Field label="Назва агентства" error={errors.agencyName?.message} {...register("agencyName")} />}
        {msg && (
          <p role={msg.kind === "error" ? "alert" : "status"} className={cn("text-sm", msg.kind === "error" ? "text-red-600" : "text-accent")}>
            {msg.text}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? "Зберігаємо…" : "Зберегти"}
        </Button>
      </form>

      {role !== "admin" && (
        <fieldset>
          <legend className="mb-3 text-sm font-medium">Тип акаунта</legend>
          <div className="flex flex-wrap gap-2">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={role === r.value}
                disabled={pending || role === r.value}
                onClick={() => changeRole(r.value)}
                className={cn(
                  "rounded-full border px-5 py-2.5 text-sm transition-colors",
                  role === r.value ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-foreground/30",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}

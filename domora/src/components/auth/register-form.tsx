"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signUp } from "@/actions/auth";
import { AuthCard, FormMessage } from "./auth-card";
import { GoogleButton } from "./google-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { registerSchema, type RegisterInput } from "@/lib/validation/auth";

const TYPES = [
  { value: "tenant", title: "Орендар", text: "Шукаю житло" },
  { value: "owner", title: "Власник", text: "Здаю своє житло" },
  { value: "realtor", title: "Рієлтор", text: "Працюю з клієнтами" },
] as const;

export function RegisterForm({ defaultType }: { defaultType: RegisterInput["accountType"] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), defaultValues: { accountType: defaultType } });
  const accountType = watch("accountType");

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setError(null);
      const res = await signUp(values);
      if (!res.ok) setError(res.error);
      else setDone(res.message ?? "Готово");
    }),
  );

  if (done) {
    return (
      <AuthCard title="Перевірте пошту">
        <FormMessage kind="success">{done}</FormMessage>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Створити акаунт"
      subtitle="Це займе хвилину"
      footer={{ text: "Уже маєте акаунт?", href: "/login", label: "Увійти" }}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormMessage kind="error">{error}</FormMessage>}

        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">Тип акаунта</legend>
          <div className="grid grid-cols-3 gap-2">
            {TYPES.map((t) => (
              <label key={t.value} className="cursor-pointer">
                <input type="radio" value={t.value} className="peer sr-only" {...register("accountType")} />
                <span className="block rounded-xl border border-line bg-surface p-3 text-center transition-colors peer-checked:border-accent peer-checked:bg-accent-soft peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
                  <span className="block text-sm font-medium">{t.title}</span>
                  <span className="mt-0.5 block text-xs text-muted">{t.text}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <Field label="Ім'я" autoComplete="name" error={errors.fullName?.message} {...register("fullName")} />
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Field
          label="Пароль"
          type="password"
          autoComplete="new-password"
          hint="Щонайменше 8 символів, літери та цифри"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Створюємо…" : "Зареєструватися"}
        </Button>
      </form>
      <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> або <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton accountType={accountType} />
    </AuthCard>
  );
}

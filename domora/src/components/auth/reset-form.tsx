"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updatePassword } from "@/actions/auth";
import { AuthCard, FormMessage } from "./auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { resetSchema, type ResetInput } from "@/lib/validation/auth";

export function ResetForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetInput>({ resolver: zodResolver(resetSchema) });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setError(null);
      const res = await updatePassword(values);
      if (!res.ok) return setError(res.error);
      router.push(res.redirectTo ?? "/");
      router.refresh();
    }),
  );

  return (
    <AuthCard title="Новий пароль" subtitle="Придумайте надійний пароль для вашого акаунта">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Field
          label="Новий пароль"
          type="password"
          autoComplete="new-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <Field
          label="Повторіть пароль"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register("confirm")}
        />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Зберігаємо…" : "Зберегти пароль"}
        </Button>
      </form>
    </AuthCard>
  );
}

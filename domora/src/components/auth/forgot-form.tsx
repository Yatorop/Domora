"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { requestPasswordReset } from "@/actions/auth";
import { AuthCard, FormMessage } from "./auth-card";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { forgotSchema, type ForgotInput } from "@/lib/validation/auth";

export function ForgotForm() {
  const [pending, startTransition] = useTransition();
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotInput>({ resolver: zodResolver(forgotSchema) });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      const res = await requestPasswordReset(values);
      setMsg(res.ok ? { kind: "success", text: res.message ?? "Готово" } : { kind: "error", text: res.error });
    }),
  );

  return (
    <AuthCard
      title="Відновлення пароля"
      subtitle="Надішлемо посилання для створення нового пароля"
      footer={{ text: "Згадали пароль?", href: "/login", label: "Увійти" }}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {msg && <FormMessage kind={msg.kind}>{msg.text}</FormMessage>}
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Надсилаємо…" : "Надіслати посилання"}
        </Button>
      </form>
    </AuthCard>
  );
}

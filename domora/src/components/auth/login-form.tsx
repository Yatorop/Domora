"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "@/actions/auth";
import { AuthCard, FormMessage } from "./auth-card";
import { GoogleButton } from "./google-button";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";

export function LoginForm({ next, authError }: { next: string; authError: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(authError ? "Не вдалося увійти. Спробуйте ще раз." : null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit((values) =>
    startTransition(async () => {
      setError(null);
      const res = await signIn(values, next);
      if (!res.ok) return setError(res.error);
      router.push(res.redirectTo ?? "/");
      router.refresh();
    }),
  );

  return (
    <AuthCard
      title="Вхід"
      subtitle="Раді бачити вас знову"
      footer={{ text: "Ще немає акаунта?", href: "/register", label: "Зареєструватися" }}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <FormMessage kind="error">{error}</FormMessage>}
        <Field label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <Field
          label="Пароль"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register("password")}
        />
        <div className="text-right">
          <Link href="/forgot-password" className="text-sm text-accent underline-offset-4 hover:underline">
            Забули пароль?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? "Входимо…" : "Увійти"}
        </Button>
      </form>
      <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-wider text-muted">
        <span className="h-px flex-1 bg-line" /> або <span className="h-px flex-1 bg-line" />
      </div>
      <GoogleButton next={next} />
    </AuthCard>
  );
}

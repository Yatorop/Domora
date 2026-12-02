"use server";

import { createClient } from "@/lib/supabase/server";
import { forgotSchema, loginSchema, registerSchema, resetSchema } from "@/lib/validation/auth";
import { safeNext } from "@/lib/utils";

export type ActionResult = { ok: true; message?: string; redirectTo?: string } | { ok: false; error: string };

const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

function mapAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Невірний email або пароль";
  if (m.includes("email not confirmed")) return "Підтвердіть email за посиланням у листі";
  if (m.includes("already registered")) return "Користувач з таким email уже існує";
  if (m.includes("rate limit") || m.includes("too many")) return "Забагато спроб. Спробуйте трохи пізніше";
  if (m.includes("password")) return "Пароль не відповідає вимогам безпеки";
  return "Сталася помилка. Спробуйте ще раз";
}

export async function signUp(input: unknown): Promise<ActionResult> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Некоректні дані" };
  const { email, password, fullName, accountType } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/callback?next=/`,
      data: { full_name: fullName, account_type: accountType },
    },
  });
  if (error) {
    console.error("[auth] signUp:", error.message);
    return { ok: false, error: mapAuthError(error.message) };
  }
  return { ok: true, message: "Ми надіслали лист для підтвердження. Перейдіть за посиланням у ньому, щоб увійти." };
}

export async function signIn(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Некоректні дані" };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) {
    console.error("[auth] signIn:", error?.message);
    return { ok: false, error: mapAuthError(error?.message ?? "") };
  }

  const { data: profile } = await supabase.from("profiles").select("is_blocked").eq("id", data.user.id).maybeSingle();
  if (profile?.is_blocked) {
    await supabase.auth.signOut();
    return { ok: false, error: "Цей акаунт заблоковано адміністрацією" };
  }
  return { ok: true, redirectTo: safeNext(next) };
}

export async function signInWithGoogle(next?: string, accountType?: string): Promise<ActionResult> {
  const supabase = await createClient();
  const params = new URLSearchParams({ next: safeNext(next) });
  if (accountType === "owner" || accountType === "realtor") params.set("type", accountType);

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/auth/callback?${params.toString()}` },
  });
  if (error || !data.url) {
    console.error("[auth] google:", error?.message);
    return { ok: false, error: "Не вдалося почати вхід через Google" };
  }
  return { ok: true, redirectTo: data.url };
}

export async function requestPasswordReset(input: unknown): Promise<ActionResult> {
  const parsed = forgotSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Некоректний email" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${siteUrl()}/auth/callback?next=/reset-password`,
  });
  if (error) console.error("[auth] reset:", error.message);
  // Відповідь однакова завжди, щоб не розкривати, чи існує такий email
  return { ok: true, message: "Якщо акаунт із таким email існує, ми надіслали лист із посиланням для відновлення." };
}

export async function updatePassword(input: unknown): Promise<ActionResult> {
  const parsed = resetSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Некоректні дані" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Посилання застаріло. Запросіть відновлення ще раз." };

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    console.error("[auth] updatePassword:", error.message);
    return { ok: false, error: mapAuthError(error.message) };
  }
  return { ok: true, redirectTo: "/" };
}

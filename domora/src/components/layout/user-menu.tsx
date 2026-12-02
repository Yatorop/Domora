"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AnimatePresence, motion } from "motion/react";
import { Bell, ChevronDown, Heart, Home, LogOut, MessageSquare, Shield, UserRound } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Me = { id: string; label: string; role: string | null };
type Props = { variant?: "desktop" | "mobile"; onNavigate?: () => void };

export function UserMenu({ variant = "desktop", onNavigate }: Props) {
  const router = useRouter();
  // undefined = завантаження, null = гість
  const [me, setMe] = useState<Me | null | undefined>(() => (isSupabaseConfigured() ? undefined : null));
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const supabase = createClient();
    const apply = (user: User | null) =>
      setMe((prev) =>
        user
          ? {
              id: user.id,
              label: (user.user_metadata?.full_name as string | undefined) || user.email || "Профіль",
              role: prev?.id === user.id ? prev.role : null,
            }
          : null,
      );
    supabase.auth.getUser().then(({ data }) => apply(data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user ?? null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = me?.id;
  useEffect(() => {
    if (!userId) return;
    createClient()
      .from("profiles")
      .select("role")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setMe((prev) => (prev && prev.id === userId ? { ...prev, role: data.role as string } : prev));
      });
  }, [userId]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function signOut() {
    await createClient().auth.signOut();
    setOpen(false);
    onNavigate?.();
    router.push("/");
    router.refresh();
  }

  if (me === undefined) return <div aria-hidden="true" className="h-11 w-24" />;
  if (me === null) {
    return (
      <ButtonLink href="/login" variant={variant === "mobile" ? "secondary" : "ghost"} size={variant === "mobile" ? "lg" : "md"} onClick={onNavigate}>
        Увійти
      </ButtonLink>
    );
  }

  const canPublish = me.role === "owner" || me.role === "realtor" || me.role === "admin";
  const items = [
    { href: "/account/profile", label: "Профіль", icon: UserRound },
    { href: "/account/favorites", label: "Обране", icon: Heart },
    { href: "/account/messages", label: "Повідомлення", icon: MessageSquare },
    { href: "/account/notifications", label: "Сповіщення", icon: Bell },
    ...(canPublish ? [{ href: "/account/listings", label: "Мої оголошення", icon: Home }] : []),
    ...(me.role === "admin" ? [{ href: "/admin", label: "Адмін-панель", icon: Shield }] : []),
  ];

  if (variant === "mobile") {
    return (
      <div className="grid gap-1">
        {items.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-foreground/5">
            <Icon className="size-5 text-accent" aria-hidden="true" /> {label}
          </Link>
        ))}
        <button type="button" onClick={signOut} className="flex items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-foreground/5">
          <LogOut className="size-5 text-muted" aria-hidden="true" /> Вийти
        </button>
      </div>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface pl-1.5 pr-3 transition-colors hover:border-foreground/30"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-accent text-sm font-medium uppercase text-white">
          {me.label.charAt(0)}
        </span>
        <span className="max-w-[8rem] truncate text-sm">{me.label}</span>
        <ChevronDown className={`size-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-line bg-surface p-1.5 shadow-soft"
          >
            {items.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm hover:bg-foreground/5">
                <Icon className="size-4 text-accent" aria-hidden="true" /> {label}
              </Link>
            ))}
            <div className="my-1 h-px bg-line" />
            <button type="button" role="menuitem" onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm hover:bg-foreground/5">
              <LogOut className="size-4 text-muted" aria-hidden="true" /> Вийти
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

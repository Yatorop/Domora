"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import type { ConversationItem } from "@/lib/data/messages";
import { shortTime } from "@/lib/notifications/links";
import { cn } from "@/lib/utils";

export function ConversationList({ items }: { items: ConversationItem[] }) {
  const pathname = usePathname();
  if (items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line px-5 py-10 text-center">
        <p className="font-serif text-xl">Діалогів поки немає</p>
        <p className="mt-2 text-sm text-muted">Натисніть «Написати власнику» на сторінці оголошення, щоб почати розмову.</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-3xl border border-line bg-surface">
      {items.map((c) => {
        const active = pathname === `/account/messages/${c.id}`;
        return (
          <li key={c.id}>
            <Link
              href={`/account/messages/${c.id}`}
              aria-current={active ? "page" : undefined}
              className={cn("flex gap-3 p-4 transition-colors hover:bg-foreground/[0.03]", active && "bg-accent-soft")}
            >
              <span className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-accent-soft">
                {c.coverUrl ? (
                  <Image src={c.coverUrl} alt="" fill sizes="48px" className="object-cover" />
                ) : (
                  <span className="flex h-full items-center justify-center text-accent/40">
                    <Home className="size-5" aria-hidden="true" />
                  </span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("truncate text-sm", c.unread ? "font-semibold" : "font-medium")}>{c.otherName}</span>
                  <span className="shrink-0 text-xs text-muted">{shortTime(c.lastAt)}</span>
                </span>
                <span className="block truncate text-xs text-muted">{c.propertyTitle ?? "Оголошення недоступне"}</span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-foreground/60")}>
                    {c.lastBody ? `${c.lastFromMe ? "Ви: " : ""}${c.lastBody}` : "Повідомлень ще немає"}
                  </span>
                  {c.unread > 0 && (
                    <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-xs text-white">
                      {c.unread}
                    </span>
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

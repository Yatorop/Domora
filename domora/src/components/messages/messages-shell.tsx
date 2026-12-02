"use client";

import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Десктоп: список + діалог поруч. Мобільні: або список, або діалог. */
export function MessagesShell({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const inThread = usePathname() !== "/account/messages";
  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_1fr]">
      <aside aria-label="Діалоги" className={cn(inThread ? "hidden lg:block" : "block")}>
        {list}
      </aside>
      <section className={cn("min-w-0", inThread ? "block" : "hidden lg:block")}>{children}</section>
    </div>
  );
}

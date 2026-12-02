"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Огляд", exact: true },
  { href: "/admin/listings", label: "Оголошення" },
  { href: "/admin/reports", label: "Скарги" },
  { href: "/admin/users", label: "Користувачі" },
];

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Адмін-панель" className="-mx-5 mb-10 overflow-x-auto px-5 md:mx-0 md:px-0">
      <ul className="flex gap-1 border-b border-line">
        {ITEMS.map((i) => {
          const active = i.exact ? pathname === i.href : pathname.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={cn("-mb-px block border-b-2 px-4 py-3 text-sm transition-colors", active ? "border-accent font-medium text-accent" : "border-transparent text-foreground/70 hover:text-foreground")}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

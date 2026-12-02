import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toQuery, type CatalogFilters } from "@/lib/search/filters";
import { cn } from "@/lib/utils";

function pageList(current: number, total: number): (number | "…")[] {
  const set = new Set([1, total, current - 1, current, current + 1].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

export function Pagination({ filters, totalPages }: { filters: CatalogFilters; totalPages: number }) {
  if (totalPages <= 1) return null;
  const href = (page: number) => {
    const qs = toQuery(filters, { page });
    return qs ? `/catalog?${qs}` : "/catalog";
  };
  const base = "inline-flex size-11 items-center justify-center rounded-full text-sm transition-colors";

  return (
    <nav aria-label="Сторінки" className="mt-14 flex items-center justify-center gap-1.5">
      {filters.page > 1 && (
        <Link href={href(filters.page - 1)} aria-label="Попередня сторінка" className={cn(base, "hover:bg-foreground/5")}>
          <ChevronLeft className="size-4" />
        </Link>
      )}
      {pageList(filters.page, totalPages).map((n, i) =>
        n === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted">
            …
          </span>
        ) : (
          <Link
            key={n}
            href={href(n)}
            aria-current={n === filters.page ? "page" : undefined}
            className={cn(base, n === filters.page ? "bg-accent text-white" : "hover:bg-foreground/5")}
          >
            {n}
          </Link>
        ),
      )}
      {filters.page < totalPages && (
        <Link href={href(filters.page + 1)} aria-label="Наступна сторінка" className={cn(base, "hover:bg-foreground/5")}>
          <ChevronRight className="size-4" />
        </Link>
      )}
    </nav>
  );
}

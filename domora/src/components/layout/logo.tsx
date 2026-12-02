import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" aria-label="Domora — на головну" className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="9" className={light ? "fill-white" : "fill-accent"} />
        <path
          d="M8 22V14.5L16 8l8 6.5V22"
          className={light ? "stroke-accent" : "stroke-white"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M13 22v-5h6v5" className={light ? "stroke-accent" : "stroke-white"} strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span className={cn("font-serif text-2xl font-semibold tracking-tight", light ? "text-white" : "text-foreground")}>
        Domora
      </span>
    </Link>
  );
}

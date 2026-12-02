import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";
import { cn } from "@/lib/utils";

const TILES = [
  { city: "Київ", className: "col-span-2 row-span-2 bg-accent text-white min-h-64", big: true },
  { city: "Львів", className: "bg-accent-soft text-accent" },
  { city: "Харків", className: "bg-surface border border-line" },
  { city: "Одеса", className: "bg-graphite text-white" },
  { city: "Дніпро", className: "bg-surface border border-line" },
  { city: "Запоріжжя", className: "bg-accent-soft text-accent" },
  { city: "Вінниця", className: "bg-surface border border-line" },
];

export function Cities() {
  return (
    <section className="py-16 md:py-24">
      <Container>
        <Reveal>
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <p className="mb-3 text-sm font-medium text-accent">Куди шукати</p>
              <h2 className="font-serif text-4xl tracking-tight md:text-5xl">Популярні міста</h2>
            </div>
            <Link href="/catalog" className="hidden text-sm font-medium text-accent underline-offset-4 hover:underline md:block">
              Усі оголошення
            </Link>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="grid auto-rows-[9rem] grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {TILES.map((t) => (
              <Link
                key={t.city}
                href={`/catalog?city=${encodeURIComponent(t.city)}`}
                className={cn(
                  "group relative flex flex-col justify-between overflow-hidden rounded-3xl p-5 transition-transform duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  t.className,
                )}
              >
                <ArrowUpRight
                  className="size-5 self-end opacity-60 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <span className={cn("font-serif tracking-tight", t.big ? "text-5xl md:text-6xl" : "text-2xl")}>
                  {t.city}
                </span>
              </Link>
            ))}
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

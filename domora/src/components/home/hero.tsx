import { HeroSearch } from "./hero-search";
import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";

export function Hero() {
  return (
    <section className="pb-8 pt-6 md:pb-16 md:pt-10">
      <Container className="grid items-stretch gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="flex flex-col justify-center lg:col-span-7">
          <Reveal>
            <p className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-accent">
              <span className="h-px w-8 bg-accent" aria-hidden="true" />
              Довгострокова оренда в Україні
            </p>
          </Reveal>
          <Reveal delay={0.08}>
            <h1 className="font-serif text-5xl leading-[1.05] tracking-tight text-balance md:text-7xl">
              Житло, у якому хочеться <em className="text-accent">залишитися</em>
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/70">
              Квартири, будинки та кімнати від власників і агентств по всій країні. Фільтри, карта й чат із власником
              в одному місці.
            </p>
          </Reveal>
          <Reveal delay={0.24} className="mt-10 max-w-2xl">
            <HeroSearch />
          </Reveal>
        </div>

        <Reveal delay={0.2} y={40} className="lg:col-span-5">
          {/* Додай власне фото у public/hero.jpg — воно автоматично підставиться. Без нього видно градієнт. */}
          <div
            className="relative h-full min-h-[360px] overflow-hidden rounded-[2rem] bg-accent bg-cover bg-center md:min-h-[480px]"
            style={{ backgroundImage: "url(/hero.jpg), linear-gradient(145deg, #12775c 0%, #0b5d47 45%, #06382b 100%)" }}
            role="img"
            aria-label="Сучасний житловий інтер'єр"
          >
            <svg className="absolute inset-0 size-full opacity-[0.12]" aria-hidden="true">
              <defs>
                <pattern id="grid" width="64" height="64" patternUnits="userSpaceOnUse">
                  <path d="M64 0H0V64" fill="none" stroke="white" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#grid)" />
            </svg>
            <span className="absolute bottom-5 left-5 rounded-full border border-white/25 bg-white/15 px-4 py-2 text-sm text-white backdrop-blur-md">
              Тільки довгострокова оренда
            </span>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

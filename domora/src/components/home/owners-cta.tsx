import { Check } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

const POINTS = [
  "Створення оголошення за 8 простих кроків",
  "Статистика переглядів та додавань в обране",
  "Усі повідомлення від орендарів в одному місці",
];

export function OwnersCta() {
  return (
    <section id="owners" className="py-16 md:py-24">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-graphite px-7 py-12 text-white md:px-16 md:py-20">
            <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/60 blur-3xl" aria-hidden="true" />
            <div className="relative grid gap-10 lg:grid-cols-2 lg:items-center">
              <div>
                <p className="mb-3 text-sm font-medium text-emerald-300">Для власників і рієлторів</p>
                <h2 className="font-serif text-4xl tracking-tight text-balance md:text-5xl">Здайте житло відповідальним орендарям</h2>
                <ButtonLink href="/register?type=owner" variant="inverse" size="lg" className="mt-8">
                  Розмістити оголошення
                </ButtonLink>
              </div>
              <ul className="space-y-4">
                {POINTS.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-lg text-white/85">
                    <Check className="mt-1 size-5 shrink-0 text-emerald-300" aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}

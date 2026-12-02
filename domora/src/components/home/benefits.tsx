import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";

const ITEMS = [
  { title: "Фільтри, що справді працюють", text: "Понад 20 параметрів: ціна, площа, поверх, меблі, техніка, тварини, діти, опалення. Фільтри зберігаються в посиланні." },
  { title: "Пошук на карті", text: "Дивіться оголошення в потрібному районі. Показується приблизна зона, а не точна адреса." },
  { title: "Чат із власником", text: "Спілкуйтеся прямо на платформі в реальному часі, без обміну номерами на старті." },
  { title: "Модерація та скарги", text: "Оголошення проходять перевірку, а підозрілі можна позначити скаргою одним кліком." },
];

export function Benefits() {
  return (
    <section className="py-16 md:py-24">
      <Container className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="mb-3 text-sm font-medium text-accent">Чому Domora</p>
          <h2 className="font-serif text-4xl tracking-tight text-balance md:text-5xl">Менше шуму, більше потрібного</h2>
        </Reveal>
        <div className="lg:col-span-8">
          <ul className="divide-y divide-line border-y border-line">
            {ITEMS.map((it, i) => (
              <li key={it.title}>
                <Reveal delay={i * 0.06} className="grid gap-2 py-7 md:grid-cols-[14rem_1fr] md:gap-8">
                  <h3 className="text-lg font-medium">{it.title}</h3>
                  <p className="leading-relaxed text-foreground/70">{it.text}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}

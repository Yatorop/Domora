import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";

const STEPS = [
  { n: "01", title: "Оберіть і відфільтруйте", text: "Вкажіть місто, бюджет і важливі умови. Сервіс покаже лише те, що підходить." },
  { n: "02", title: "Напишіть власнику", text: "Задайте питання в чаті, уточніть деталі та домовтеся про перегляд." },
  { n: "03", title: "Орендуйте без поспіху", text: "Збережіть варіанти в обране, порівняйте їх і ухваліть спокійне рішення." },
];

export function HowItWorks() {
  return (
    <section id="how" className="bg-accent-soft/60 py-16 md:py-24">
      <Container>
        <Reveal>
          <p className="mb-3 text-sm font-medium text-accent">Як це працює</p>
          <h2 className="max-w-2xl font-serif text-4xl tracking-tight text-balance md:text-5xl">Три кроки до нового дому</h2>
        </Reveal>
        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.n}>
              <Reveal delay={i * 0.1}>
                <span className="font-serif text-7xl leading-none text-accent/25">{s.n}</span>
                <h3 className="mt-4 text-xl font-medium">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-foreground/70">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

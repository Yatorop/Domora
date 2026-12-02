import { Plus } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";

const FAQ = [
  { q: "Як розмістити оголошення?", a: "Зареєструйтеся як власник або рієлтор і пройдіть форму з 8 кроків: тип житла, адреса, характеристики, ціна, опис і фото. Після модерації оголошення з'явиться в каталозі." },
  { q: "Чи потрібна реєстрація, щоб шукати житло?", a: "Ні. Перегляд каталогу й оголошень відкритий для всіх. Акаунт потрібен, щоб написати власнику, зберегти обране або отримувати сповіщення." },
  { q: "Чи можна знайти житло, де дозволені тварини?", a: "Так. У каталозі є окремі фільтри: домашні тварини, проживання з дітьми, меблі, техніка, паркінг, балкон та інші." },
  { q: "Як платформа захищає від шахраїв?", a: "Кожне оголошення проходить модерацію, а на будь-яке можна подати скаргу. Адміністратори можуть заблокувати користувача та видалити оголошення." },
  { q: "Чи побачать мою точну адресу?", a: "Ні. На карті показується лише приблизна зона. Точну адресу власник повідомляє сам під час спілкування." },
];

export function Faq() {
  return (
    <section id="faq" className="py-16 md:py-24">
      <Container className="grid gap-12 lg:grid-cols-12">
        <Reveal className="lg:col-span-4">
          <p className="mb-3 text-sm font-medium text-accent">FAQ</p>
          <h2 className="font-serif text-4xl tracking-tight md:text-5xl">Часті питання</h2>
        </Reveal>
        <div className="lg:col-span-8">
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-1">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-lg py-5 text-lg font-medium focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="size-5 shrink-0 text-accent transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
                </summary>
                <p className="faq-body pb-6 pr-10 leading-relaxed text-foreground/70">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </Container>
    </section>
  );
}

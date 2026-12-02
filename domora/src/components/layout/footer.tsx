import Link from "next/link";
import { Logo } from "./logo";
import { Container } from "@/components/ui/container";

const COLUMNS = [
  {
    title: "Орендарям",
    links: [
      { href: "/catalog", label: "Каталог житла" },
      { href: "/register", label: "Створити акаунт" },
      { href: "/#how", label: "Як це працює" },
    ],
  },
  {
    title: "Власникам",
    links: [
      { href: "/account/listings/new", label: "Розмістити оголошення" },
      { href: "/register?type=owner", label: "Акаунт власника" },
      { href: "/register?type=realtor", label: "Для рієлторів" },
    ],
  },
  {
    title: "Domora",
    links: [
      { href: "/login", label: "Увійти" },
      { href: "/#faq", label: "Часті питання" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 bg-graphite text-white/80">
      <Container className="py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Logo light />
            <p className="mt-5 text-sm leading-relaxed text-white/60">
              Платформа довгострокової оренди житла в Україні: від власників і агентств до орендарів, без зайвого шуму.
            </p>
          </div>
          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-xs font-medium uppercase tracking-[0.14em] text-white/45">{col.title}</h2>
              <ul className="mt-5 space-y-3 text-sm">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="transition-colors hover:text-white">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-14 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-white/45 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Domora. Усі права захищено.</p>
          <p>Ціни вказані в гривнях (UAH) за місяць.</p>
        </div>
      </Container>
    </footer>
  );
}

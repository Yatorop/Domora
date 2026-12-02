import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { PropertyCard } from "@/components/property/property-card";
import type { PropertyCardData } from "@/lib/types";

type Props = {
  id: string;
  eyebrow: string;
  title: string;
  href: string;
  items: PropertyCardData[];
  failed: boolean;
  className?: string;
};

export function ListingsSection({ id, eyebrow, title, href, items, failed, className }: Props) {
  return (
    <section id={id} className={className ?? "py-16 md:py-20"}>
      <Container>
        <Reveal>
          <div className="mb-10 flex items-end justify-between gap-6">
            <div>
              <p className="mb-3 text-sm font-medium text-accent">{eyebrow}</p>
              <h2 className="font-serif text-4xl tracking-tight md:text-5xl">{title}</h2>
            </div>
            <Link href={href} className="hidden text-sm font-medium text-accent underline-offset-4 hover:underline md:block">
              Дивитись усі
            </Link>
          </div>
        </Reveal>

        {items.length > 0 ? (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, i) => (
              <Reveal key={item.id} delay={(i % 3) * 0.08}>
                <PropertyCard item={item} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-line px-6 py-14 text-center">
            <p className="font-serif text-2xl">{failed ? "Не вдалося завантажити оголошення" : "Тут з'являться оголошення"}</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              {failed
                ? "Спробуйте оновити сторінку трохи пізніше."
                : "Опубліковані та схвалені модератором оголошення відображаються тут автоматично."}
            </p>
            {!failed && (
              <ButtonLink href="/account/listings/new" className="mt-6">
                Розмістити оголошення
              </ButtonLink>
            )}
          </div>
        )}
      </Container>
    </section>
  );
}

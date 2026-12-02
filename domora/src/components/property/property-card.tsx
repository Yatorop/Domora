import Image from "next/image";
import Link from "next/link";
import { BedDouble, Home, Maximize2 } from "lucide-react";
import { CompareToggle } from "@/components/compare/compare-toggle";
import { PROPERTY_TYPE_LABEL } from "@/lib/constants";
import { cn, formatPrice } from "@/lib/utils";
import type { PropertyCardData } from "@/lib/types";

type Props = { item: PropertyCardData; priority?: boolean; layout?: "grid" | "list" };

export function PropertyCard({ item, priority = false, layout = "grid" }: Props) {
  const place = [item.street, item.district, item.city].filter(Boolean).join(", ");
  const floor = item.floor != null && item.totalFloors != null ? `${item.floor}/${item.totalFloors} пов.` : null;
  const list = layout === "list";

  return (
    <article className="group relative">
      <CompareToggle id={item.id} className={list ? "sm:left-[16.5rem] sm:right-auto" : undefined} />
      <Link
        href={`/property/${item.id}`}
        className={cn(
          "block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent",
          list && "sm:grid sm:grid-cols-[19rem_1fr] sm:items-center sm:gap-6",
        )}
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-accent-soft">
          {item.coverUrl ? (
            <Image
              src={item.coverUrl}
              alt={item.title}
              fill
              priority={priority}
              sizes={list ? "(min-width: 640px) 304px, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-accent/40">
              <Home className="size-12" strokeWidth={1.25} aria-hidden="true" />
            </div>
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-xs font-medium backdrop-blur">
            {PROPERTY_TYPE_LABEL[item.propertyType] ?? "Житло"}
          </span>
        </div>

        <div className={cn(!list && "mt-4")}>
          <p className="font-serif text-2xl">
            {formatPrice(item.priceUah)}
            <span className="ml-1 font-sans text-sm text-muted">/ міс</span>
          </p>
          <h3 className="mt-1 line-clamp-1 text-base font-medium group-hover:text-accent">{item.title}</h3>
          <p className="mt-1 line-clamp-1 text-sm text-muted">{place}</p>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-foreground/70">
            <li className="inline-flex items-center gap-1.5">
              <BedDouble className="size-4" aria-hidden="true" /> {item.rooms} кім.
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Maximize2 className="size-4" aria-hidden="true" /> {item.areaTotal} м²
            </li>
            {floor && <li>{floor}</li>}
          </ul>
        </div>
      </Link>
    </article>
  );
}

"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { StepHeading } from "../controls";
import { Gallery } from "@/components/property/gallery";
import { HEATING_LABEL, PROPERTY_TYPE_LABEL } from "@/lib/constants";
import type { Photo } from "@/lib/listing/save";
import { formatPrice } from "@/lib/utils";
import { parseTags, type ListingForm } from "@/lib/validation/listing";

export function StepPreview({ photos }: { photos: Photo[] }) {
  const { control } = useFormContext<ListingForm>();
  const v = useWatch({ control }) as ListingForm;
  const address = [v.street, v.district, v.city].filter(Boolean).join(", ");
  const tags = [
    v.furnished && "Меблі",
    v.hasAppliances && "Побутова техніка",
    v.hasBalcony && "Балкон",
    v.hasParking && "Паркінг",
    v.petsAllowed && "З тваринами",
    ...parseTags(v.amenities),
  ].filter((t): t is string => Boolean(t));

  return (
    <div>
      <StepHeading title="Попередній перегляд" text="Так оголошення побачать орендарі. Поверніться назад, щоб щось виправити." />
      <Gallery images={photos.map((p) => p.url)} title={v.title || "Нове оголошення"} />
      <p className="mt-6 text-sm font-medium text-accent">{PROPERTY_TYPE_LABEL[v.propertyType] ?? ""}</p>
      <h3 className="mt-1 font-serif text-3xl leading-tight">{v.title}</h3>
      <p className="mt-2 text-foreground/70">{address}</p>
      <p className="mt-4 font-serif text-3xl">
        {v.priceUah ? formatPrice(Number(v.priceUah)) : "—"}
        <span className="ml-1 font-sans text-base text-muted">/ міс</span>
      </p>
      <p className="mt-4 text-sm text-foreground/70">
        {v.rooms} кім. · {v.areaTotal} м²
        {v.floor ? ` · ${v.floor}${v.totalFloors ? `/${v.totalFloors}` : ""} пов.` : ""}
        {v.heating ? ` · опалення: ${HEATING_LABEL[v.heating]?.toLowerCase()}` : ""}
      </p>
      {tags.length > 0 && (
        <ul className="mt-5 flex flex-wrap gap-2">
          {tags.map((t) => (
            <li key={t} className="rounded-full bg-accent-soft px-4 py-1.5 text-sm text-accent">
              {t}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-6 whitespace-pre-line leading-relaxed text-foreground/80">{v.description}</p>
    </div>
  );
}

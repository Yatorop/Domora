"use client";

import { useFormContext } from "react-hook-form";
import { StepHeading, ToggleField } from "../controls";
import { Field } from "@/components/ui/field";
import type { ListingForm } from "@/lib/validation/listing";

export function StepPricing() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ListingForm>();
  return (
    <div>
      <StepHeading title="Ціна й умови оренди" text="Усі суми вказуються в гривнях." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ціна за місяць, ₴" type="number" inputMode="numeric" min={0} error={errors.priceUah?.message} {...register("priceUah")} />
        <Field label="Депозит, ₴" type="number" inputMode="numeric" min={0} hint="Залиште порожнім, якщо без депозиту" error={errors.depositUah?.message} {...register("depositUah")} />
        <Field label="Мінімальний термін, міс." type="number" inputMode="numeric" min={1} error={errors.minLeaseMonths?.message} {...register("minLeaseMonths")} />
        <Field label="Доступно з" type="date" hint="Порожньо означає «одразу»" error={errors.availableFrom?.message} {...register("availableFrom")} />
      </div>
      <div className="mt-6">
        <ToggleField label="Комунальні платежі включені в ціну" {...register("utilitiesIncluded")} />
      </div>
    </div>
  );
}

"use client";

import { useFormContext } from "react-hook-form";
import { SelectField, StepHeading, ToggleField } from "../controls";
import { Field } from "@/components/ui/field";
import { HEATING } from "@/lib/constants";
import type { ListingForm } from "@/lib/validation/listing";

export function StepDetails() {
  const {
    register,
    formState: { errors },
  } = useFormContext<ListingForm>();
  return (
    <div>
      <StepHeading title="Характеристики" text="Чим точніше, тим менше зайвих запитань від орендарів." />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <Field label="Кімнат" type="number" inputMode="numeric" min={1} error={errors.rooms?.message} {...register("rooms")} />
        <Field label="Площа, м²" inputMode="decimal" error={errors.areaTotal?.message} {...register("areaTotal")} />
        <Field label="Санвузлів" type="number" inputMode="numeric" min={0} error={errors.bathrooms?.message} {...register("bathrooms")} />
        <Field label="Поверх" type="number" inputMode="numeric" error={errors.floor?.message} {...register("floor")} />
        <Field label="Поверховість" type="number" inputMode="numeric" min={1} error={errors.totalFloors?.message} {...register("totalFloors")} />
        <SelectField label="Опалення" {...register("heating")}>
          <option value="">Не вказано</option>
          {HEATING.map((h) => (
            <option key={h.value} value={h.value}>
              {h.label}
            </option>
          ))}
        </SelectField>
      </div>

      <fieldset className="mt-8">
        <legend className="mb-3 text-sm font-medium">Зручності та правила</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleField label="Є меблі" {...register("furnished")} />
          <ToggleField label="Є побутова техніка" {...register("hasAppliances")} />
          <ToggleField label="Є балкон" {...register("hasBalcony")} />
          <ToggleField label="Є паркінг" {...register("hasParking")} />
          <ToggleField label="Можна з тваринами" {...register("petsAllowed")} />
          <ToggleField label="Можна з дітьми" {...register("childrenAllowed")} />
        </div>
      </fieldset>

      <div className="mt-8">
        <Field
          label="Додаткові зручності"
          placeholder="Wi-Fi, кондиціонер, посудомийка"
          hint="Через кому, до 20 позицій"
          error={errors.amenities?.message}
          {...register("amenities")}
        />
      </div>
    </div>
  );
}

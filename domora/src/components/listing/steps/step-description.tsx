"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { StepHeading, TextareaField } from "../controls";
import { Field } from "@/components/ui/field";
import type { ListingForm } from "@/lib/validation/listing";

export function StepDescription() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<ListingForm>();
  const title = useWatch({ control, name: "title" }) ?? "";
  const description = useWatch({ control, name: "description" }) ?? "";
  return (
    <div>
      <StepHeading title="Заголовок і опис" text="Розкажіть про планування, стан, транспорт і сусідів. Без контактів у тексті." />
      <div className="space-y-5">
        <Field
          label="Заголовок"
          placeholder="Світла 2-кімнатна квартира біля парку"
          hint={`${title.length}/140`}
          error={errors.title?.message}
          {...register("title")}
        />
        <TextareaField
          label="Опис"
          rows={9}
          hint={`${description.length}/5000`}
          error={errors.description?.message}
          {...register("description")}
        />
      </div>
    </div>
  );
}

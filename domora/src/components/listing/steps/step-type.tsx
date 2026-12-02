"use client";

import { useFormContext } from "react-hook-form";
import { BedSingle, Building2, DoorOpen, Home, Landmark } from "lucide-react";
import { RadioCard, StepHeading } from "../controls";
import type { ListingForm } from "@/lib/validation/listing";

const TYPES = [
  { value: "apartment", title: "Квартира", icon: Building2 },
  { value: "house", title: "Будинок", icon: Home },
  { value: "room", title: "Кімната", icon: DoorOpen },
  { value: "studio", title: "Студія", icon: BedSingle },
  { value: "townhouse", title: "Таунхаус", icon: Landmark },
] as const;

export function StepType() {
  const { register } = useFormContext<ListingForm>();
  return (
    <div>
      <StepHeading title="Що ви здаєте?" text="Оберіть тип нерухомості та від чийого імені публікуєте." />
      <fieldset>
        <legend className="mb-3 text-sm font-medium">Тип нерухомості</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {TYPES.map(({ value, title, icon: Icon }) => (
            <RadioCard key={value} value={value} title={title} icon={<Icon className="size-6" />} {...register("propertyType")} />
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-8">
        <legend className="mb-3 text-sm font-medium">Хто здає</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <RadioCard value="owner" title="Власник" text="Я здаю власне житло" {...register("ownerType")} />
          <RadioCard value="agency" title="Агентство або рієлтор" text="Я представляю власника" {...register("ownerType")} />
        </div>
      </fieldset>
    </div>
  );
}

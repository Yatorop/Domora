"use client";

import { useFormContext, useWatch } from "react-hook-form";
import { SelectField, StepHeading } from "../controls";
import { LocationPicker } from "@/components/map/location-picker";
import { Field } from "@/components/ui/field";
import { CITIES } from "@/lib/constants";
import type { ListingForm } from "@/lib/validation/listing";

export function StepLocation() {
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = useFormContext<ListingForm>();
  const city = useWatch({ control, name: "city" }) ?? "";
  const lat = useWatch({ control, name: "lat" }) ?? "";
  const lng = useWatch({ control, name: "lng" }) ?? "";
  return (
    <div>
      <StepHeading title="Де знаходиться житло?" text="Орендарі побачать вулицю, район і місто. Номер будинку видно лише вам." />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Місто" error={errors.city?.message} {...register("city")}>
          <option value="">Оберіть місто</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </SelectField>
        <Field label="Район" placeholder="Наприклад, Галицький" error={errors.district?.message} {...register("district")} />
        <Field label="Вулиця" autoComplete="off" error={errors.street?.message} {...register("street")} />
        <Field label="Номер будинку" error={errors.houseNumber?.message} {...register("houseNumber")} />
      </div>
      <div className="mt-8">
        <p className="mb-2 text-sm font-medium">Розташування на карті</p>
        <LocationPicker
          lat={lat}
          lng={lng}
          city={city}
          onChange={(a, b) => {
            setValue("lat", a, { shouldDirty: true });
            setValue("lng", b, { shouldDirty: true });
          }}
        />
      </div>
    </div>
  );
}

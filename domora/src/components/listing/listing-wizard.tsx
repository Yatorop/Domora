"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { StepDescription } from "./steps/step-description";
import { StepDetails } from "./steps/step-details";
import { StepLocation } from "./steps/step-location";
import { StepPhotos } from "./steps/step-photos";
import { StepPreview } from "./steps/step-preview";
import { StepPricing } from "./steps/step-pricing";
import { StepPublish } from "./steps/step-publish";
import { StepType } from "./steps/step-type";
import { Button } from "@/components/ui/button";
import { saveListing, type Photo, type SaveIntent } from "@/lib/listing/save";
import { cn } from "@/lib/utils";
import { floorProblem, listingSchema, STEP_FIELDS, STEPS, type ListingForm } from "@/lib/validation/listing";

type Props = {
  mode: "create" | "edit";
  userId: string;
  initialValues: ListingForm;
  listingId?: string;
  initialPhotos?: Photo[];
  currentStatus?: string;
};

export function ListingWizard({ mode, userId, initialValues, listingId, initialPhotos = [], currentStatus = "draft" }: Props) {
  const reduce = useReducedMotion();
  const methods = useForm<ListingForm>({ resolver: zodResolver(listingSchema), defaultValues: initialValues, mode: "onTouched" });
  const [id] = useState(() => listingId ?? crypto.randomUUID());
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos);
  const [removed, setRemoved] = useState<Photo[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; intent: SaveIntent } | null>(null);

  const last = STEPS.length - 1;

  async function validateStep(index: number): Promise<boolean> {
    const fields = STEP_FIELDS[index];
    if (fields.length === 0) return true;
    const ok = await methods.trigger(fields);
    if (index === 2 && ok && floorProblem(methods.getValues())) {
      methods.setError("floor", { message: "Поверх не може бути більшим за поверховість" });
      return false;
    }
    return ok;
  }

  function go(to: number) {
    setError(null);
    setStep(to);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }

  async function next() {
    if (await validateStep(step)) go(step + 1);
  }

  const addPhotos = (files: File[]) =>
    setPhotos((p) => [...p, ...files.map((file) => ({ key: crypto.randomUUID(), file, url: URL.createObjectURL(file) }))]);

  const removePhoto = (photo: Photo) => {
    if (photo.id) setRemoved((r) => [...r, photo]);
    else URL.revokeObjectURL(photo.url);
    setPhotos((p) => p.filter((x) => x.key !== photo.key));
  };

  const makeCover = (photo: Photo) => setPhotos((p) => [photo, ...p.filter((x) => x.key !== photo.key)]);

  async function save(intent: SaveIntent) {
    setError(null);
    // Перевіряємо всі кроки; при помилці повертаємо користувача на перший проблемний
    for (let i = 0; i < STEP_FIELDS.length; i++) {
      if (!(await validateStep(i))) return go(i);
    }
    if (intent === "publish" && photos.length === 0) return setError("Додайте хоча б одне фото.");

    setSaving(true);
    const res = await saveListing({ mode, id, userId, values: methods.getValues(), photos, removed, intent });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    setDone({ id, intent });
  }

  const content = [
    <StepType key="type" />,
    <StepLocation key="loc" />,
    <StepDetails key="det" />,
    <StepPricing key="price" />,
    <StepDescription key="desc" />,
    <StepPhotos key="photos" photos={photos} onAdd={addPhotos} onRemove={removePhoto} onMakeCover={makeCover} />,
    <StepPreview key="preview" photos={photos} />,
    <StepPublish key="publish" mode={mode} currentStatus={currentStatus} photoCount={photos.length} saving={saving} error={error} done={done} onSave={save} />,
  ];

  return (
    <FormProvider {...methods}>
      {!done && (
        <nav aria-label="Кроки" className="mb-10">
          <ol className="flex gap-1.5">
            {STEPS.map((label, i) => (
              <li key={label} className="flex-1">
                <button
                  type="button"
                  disabled={i > step}
                  onClick={() => go(i)}
                  aria-current={i === step ? "step" : undefined}
                  className="group block w-full text-left disabled:cursor-default"
                >
                  <span className={cn("block h-1.5 rounded-full transition-colors", i <= step ? "bg-accent" : "bg-line")} />
                  <span className={cn("mt-2 hidden items-center gap-1 text-xs lg:flex", i === step ? "font-medium text-foreground" : "text-muted")}>
                    {i < step && <Check className="size-3 text-accent" aria-hidden="true" />}
                    {label}
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-sm text-muted lg:hidden">
            Крок {step + 1} з {STEPS.length}: {STEPS[step]}
          </p>
        </nav>
      )}

      <form onSubmit={(e) => e.preventDefault()} noValidate className="max-w-2xl">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reduce ? false : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 }}
            transition={{ duration: reduce ? 0 : 0.22, ease: "easeOut" }}
          >
            {content[step]}
          </motion.div>
        </AnimatePresence>

        {!done && step < last && (
          <div className="mt-10 flex items-center justify-between border-t border-line pt-6">
            <Button type="button" variant="ghost" onClick={() => go(step - 1)} disabled={step === 0}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Назад
            </Button>
            <Button type="button" size="lg" onClick={next}>
              Далі <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
        )}
        {!done && step === last && (
          <div className="mt-10 border-t border-line pt-6">
            <Button type="button" variant="ghost" onClick={() => go(step - 1)}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Назад
            </Button>
          </div>
        )}
      </form>
    </FormProvider>
  );
}

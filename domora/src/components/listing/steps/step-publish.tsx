"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { StepHeading } from "../controls";
import { Button, buttonStyles } from "@/components/ui/button";
import type { SaveIntent } from "@/lib/listing/save";

type Props = {
  mode: "create" | "edit";
  currentStatus: string;
  photoCount: number;
  saving: boolean;
  error: string | null;
  done: { id: string; intent: SaveIntent } | null;
  onSave: (intent: SaveIntent) => void;
};

export function StepPublish({ mode, currentStatus, photoCount, saving, error, done, onSave }: Props) {
  if (done) {
    return (
      <div className="py-10 text-center">
        <CheckCircle2 className="mx-auto size-14 text-accent" aria-hidden="true" />
        <h2 className="mt-5 font-serif text-3xl">{done.intent === "publish" ? "Оголошення відправлено на модерацію" : "Чернетку збережено"}</h2>
        <p className="mx-auto mt-3 max-w-md text-foreground/70">
          {done.intent === "publish"
            ? "Після перевірки модератором воно з'явиться в каталозі. Ми сповістимо вас про рішення."
            : "Ви можете повернутися до неї будь-коли й опублікувати пізніше."}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/account/listings" className={buttonStyles({ size: "lg" })}>
            Мої оголошення
          </Link>
          {done.intent === "publish" && (
            <Link href={`/property/${done.id}`} className={buttonStyles({ variant: "secondary", size: "lg" })}>
              Переглянути
            </Link>
          )}
        </div>
      </div>
    );
  }

  const isDraft = mode === "create" || currentStatus === "draft";
  return (
    <div>
      <StepHeading title="Публікація" text="Усе готово. Оберіть, що зробити з оголошенням." />
      <ul className="mb-8 space-y-2 text-sm">
        <li className={photoCount > 0 ? "text-accent" : "text-red-600"}>
          {photoCount > 0 ? `Фото додано: ${photoCount}` : "Додайте хоча б одне фото, щоб опублікувати"}
        </li>
        {!isDraft && currentStatus === "active" && (
          <li className="text-amber-700">Після збереження змін оголошення знову пройде модерацію.</li>
        )}
      </ul>
      {error && (
        <p role="alert" className="mb-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button size="lg" disabled={saving || photoCount === 0} onClick={() => onSave("publish")}>
          {saving ? "Зберігаємо…" : isDraft ? "Відправити на модерацію" : "Зберегти й відправити на модерацію"}
        </Button>
        {isDraft && (
          <Button size="lg" variant="secondary" disabled={saving} onClick={() => onSave("draft")}>
            Зберегти чернетку
          </Button>
        )}
      </div>
    </div>
  );
}

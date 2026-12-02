"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { StepHeading } from "../controls";
import { checkPhotoFile, MAX_PHOTOS, PHOTO_TYPES, type Photo } from "@/lib/listing/save";

type Props = {
  photos: Photo[];
  onAdd: (files: File[]) => void;
  onRemove: (photo: Photo) => void;
  onMakeCover: (photo: Photo) => void;
};

export function StepPhotos({ photos, onAdd, onRemove, onMakeCover }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function handle(files: FileList | null) {
    if (!files) return;
    const problems: string[] = [];
    const ok: File[] = [];
    for (const file of Array.from(files)) {
      const problem = checkPhotoFile(file);
      if (problem) problems.push(problem);
      else ok.push(file);
    }
    const room = MAX_PHOTOS - photos.length;
    if (ok.length > room) problems.push(`Можна додати не більше ${MAX_PHOTOS} фото.`);
    setErrors(problems);
    onAdd(ok.slice(0, Math.max(room, 0)));
    if (input.current) input.current.value = "";
  }

  return (
    <div>
      <StepHeading title="Фотографії" text={`До ${MAX_PHOTOS} фото, JPG, PNG або WebP, до 5 МБ кожне. Перше фото буде головним.`} />

      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={photos.length >= MAX_PHOTOS}
        className="flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-line bg-surface px-6 py-12 text-center transition-colors hover:border-accent disabled:opacity-50"
      >
        <ImagePlus className="size-8 text-accent" aria-hidden="true" />
        <span className="font-medium">Обрати фото</span>
        <span className="text-sm text-muted">{photos.length} з {MAX_PHOTOS}</span>
      </button>
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        multiple
        className="sr-only"
        aria-label="Завантажити фотографії"
        onChange={(e) => handle(e.target.files)}
      />

      {errors.length > 0 && (
        <ul role="alert" className="mt-4 space-y-1 text-sm text-red-600">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.key} className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent-soft">
              <Image src={photo.url} alt={`Фото ${i + 1}`} fill sizes="(min-width: 640px) 220px, 50vw" className="object-cover" />
              {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-accent px-3 py-1 text-xs text-white">Головне</span>}
              <div className="absolute inset-x-2 bottom-2 flex justify-between gap-2">
                {i !== 0 ? (
                  <button type="button" onClick={() => onMakeCover(photo)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/90 px-3 text-xs backdrop-blur hover:bg-white">
                    <Star className="size-3.5" aria-hidden="true" /> Зробити головним
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => onRemove(photo)} aria-label={`Видалити фото ${i + 1}`} className="inline-flex size-9 items-center justify-center rounded-full bg-white/90 backdrop-blur hover:bg-white">
                  <Trash2 className="size-4 text-red-600" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

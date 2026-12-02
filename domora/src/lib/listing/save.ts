import { createClient } from "@/lib/supabase/client";
import { toPayload, type ListingForm } from "@/lib/validation/listing";

export type Photo = { key: string; url: string; id?: string; path?: string; file?: File };
export type SaveIntent = "draft" | "publish";
export type SaveResult = { ok: true } | { ok: false; error: string };

export const MAX_PHOTOS = 10;
export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const BUCKET = "property-images";

type Opts = {
  mode: "create" | "edit";
  id: string;
  userId: string;
  values: ListingForm;
  photos: Photo[];
  removed: Photo[];
  intent: SaveIntent;
};

function describe(error: { code?: string; message: string }): string {
  if (error.code === "42501" || /row-level security/i.test(error.message)) return "Недостатньо прав для цієї дії.";
  if (error.code === "23514") return "Одне зі значень виходить за допустимі межі.";
  return "Не вдалося зберегти. Спробуйте ще раз.";
}

/**
 * Зберігає оголошення з клієнта (права контролює RLS):
 *  1) створює/оновлює запис, 2) завантажує фото в Storage, 3) синхронізує property_images,
 *  4) лише в самому кінці виставляє статус «на модерації». Якщо щось падає, оголошення лишається чернеткою.
 */
export async function saveListing({ mode, id, userId, values, photos, removed, intent }: Opts): Promise<SaveResult> {
  const supabase = createClient();
  const payload = toPayload(values);

  // 1. Запис
  if (mode === "create") {
    const { error } = await supabase.from("properties").insert({ id, owner_id: userId, status: "draft", ...payload });
    if (error) return { ok: false, error: describe(error) };
  } else {
    const { error } = await supabase.from("properties").update(payload).eq("id", id);
    if (error) return { ok: false, error: describe(error) };
  }

  // 2. Видалені фото
  const gone = removed.filter((p) => p.id && p.path);
  if (gone.length) {
    await supabase.storage.from(BUCKET).remove(gone.map((p) => p.path as string));
    const { error } = await supabase.from("property_images").delete().in("id", gone.map((p) => p.id as string));
    if (error) return { ok: false, error: describe(error) };
  }

  // 3. Порядок і головне фото: спершу знімаємо прапорець, далі йдемо по порядку
  if (photos.some((p) => p.id)) {
    const { error } = await supabase.from("property_images").update({ is_cover: false }).eq("property_id", id);
    if (error) return { ok: false, error: describe(error) };
  }
  for (const [i, photo] of photos.entries()) {
    if (photo.id) {
      const { error } = await supabase.from("property_images").update({ position: i, is_cover: i === 0 }).eq("id", photo.id);
      if (error) return { ok: false, error: describe(error) };
    } else if (photo.file) {
      const path = `${userId}/${id}/${crypto.randomUUID()}.${EXT[photo.file.type] ?? "jpg"}`;
      const up = await supabase.storage.from(BUCKET).upload(path, photo.file, {
        contentType: photo.file.type,
        cacheControl: "31536000",
        upsert: false,
      });
      if (up.error) {
        console.error("[listing] upload:", up.error.message);
        return { ok: false, error: `Не вдалося завантажити фото ${i + 1}. Оголошення збережено як чернетку.` };
      }
      const { error } = await supabase
        .from("property_images")
        .insert({ property_id: id, storage_path: path, position: i, is_cover: i === 0 });
      if (error) return { ok: false, error: describe(error) };
    }
  }

  // 4. Статус
  if (intent === "publish") {
    const { error } = await supabase.from("properties").update({ status: "pending" }).eq("id", id);
    if (error) return { ok: false, error: describe(error) };
  }
  return { ok: true };
}

export function checkPhotoFile(file: File): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) return `«${file.name}»: дозволені лише JPG, PNG або WebP.`;
  if (file.size > MAX_PHOTO_BYTES) return `«${file.name}»: файл більший за 5 МБ.`;
  return null;
}

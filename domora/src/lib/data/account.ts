import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { storageUrl } from "@/lib/data/properties";
import type { PropertyCardData } from "@/lib/types";

export type Role = "tenant" | "owner" | "realtor" | "admin";
export type Account = {
  userId: string;
  email: string;
  profile: { role: Role; full_name: string; phone: string | null; agency_name: string | null; is_verified: boolean };
};

export const isPublisher = (role: Role) => role === "owner" || role === "realtor" || role === "admin";

/** Поточний користувач + профіль. Без сесії або для заблокованого повертає на вхід. */
export const getAccount = cache(async (): Promise<Account> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/account/profile");

  const { data } = await supabase
    .from("profiles")
    .select("role, full_name, phone, agency_name, is_verified, is_blocked")
    .eq("id", user.id)
    .maybeSingle();
  if (!data || data.is_blocked) redirect("/login?error=auth");

  return { userId: user.id, email: user.email ?? "", profile: data as Account["profile"] };
});

export type EmbeddedProperty = {
  id: string;
  title: string;
  city: string;
  district: string | null;
  street: string | null;
  property_type: string;
  price_uah: number;
  rooms: number;
  area_total: number | string;
  floor: number | null;
  total_floors: number | null;
  is_featured: boolean;
  property_images: { storage_path: string; position: number; is_cover: boolean }[];
};

export const EMBEDDED_SELECT =
  "id, title, city, district, street, property_type, price_uah, rooms, area_total, floor, total_floors, is_featured, property_images(storage_path, position, is_cover)";

export function coverPath(images: EmbeddedProperty["property_images"]): string | null {
  const sorted = [...images].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.position - b.position);
  return sorted[0]?.storage_path ?? null;
}

export function embeddedToCard(p: EmbeddedProperty): PropertyCardData {
  return {
    id: p.id,
    title: p.title,
    city: p.city,
    district: p.district,
    street: p.street,
    propertyType: p.property_type,
    priceUah: p.price_uah,
    rooms: p.rooms,
    areaTotal: Number(p.area_total),
    floor: p.floor,
    totalFloors: p.total_floors,
    coverUrl: storageUrl(coverPath(p.property_images)),
    isFeatured: p.is_featured,
  };
}

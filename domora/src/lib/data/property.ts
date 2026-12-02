import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { mapRow, type SearchRow } from "@/lib/data/properties";
import type { PropertyCardData } from "@/lib/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Stats = { views_count: number; favorites_count: number };

export type PropertyDetail = {
  id: string;
  owner_id: string;
  title: string;
  description: string;
  property_type: string;
  status: string;
  owner_type: string;
  city: string;
  district: string | null;
  street: string | null;
  house_number: string | null;
  rooms: number;
  area_total: number | string;
  bathrooms: number;
  floor: number | null;
  total_floors: number | null;
  price_uah: number;
  deposit_uah: number | null;
  utilities_included: boolean;
  min_lease_months: number;
  available_from: string | null;
  furnished: boolean;
  has_appliances: boolean;
  has_balcony: boolean;
  has_parking: boolean;
  pets_allowed: boolean;
  children_allowed: boolean;
  heating: string | null;
  amenities: string[];
  published_at: string | null;
  property_images: { id: string; storage_path: string; position: number; is_cover: boolean }[];
  property_stats: Stats | Stats[] | null;
};

export type OwnerProfile = {
  id: string;
  full_name: string;
  role: string;
  agency_name: string | null;
  is_verified: boolean;
  created_at: string;
};

/** Одне оголошення з фото й лічильниками. RLS: активні бачать усі, чернетки лише власник/адмін. */
export const getProperty = cache(async (id: string): Promise<PropertyDetail | null> => {
  if (!UUID_RE.test(id)) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("properties")
      .select("*, property_images(id, storage_path, position, is_cover), property_stats(views_count, favorites_count)")
      .eq("id", id)
      .maybeSingle();
    if (error) {
      console.error("[property] load failed:", error.message);
      return null;
    }
    return data as PropertyDetail | null;
  } catch (e) {
    console.error("[property] load crashed:", e);
    return null;
  }
});

export async function getOwner(ownerId: string): Promise<OwnerProfile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("public_profiles")
    .select("id, full_name, role, agency_name, is_verified, created_at")
    .eq("id", ownerId)
    .maybeSingle();
  return (data as OwnerProfile | null) ?? null;
}

/** Схожі: те саме місто й кількість кімнат */
export async function getSimilar(p: PropertyDetail): Promise<PropertyCardData[]> {
  const supabase = createPublicClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("search_properties", {
    p_city: p.city,
    p_rooms: [Math.min(p.rooms, 4)],
    p_sort: "popular",
    p_limit: 5,
  });
  if (error) {
    console.error("[property] similar failed:", error.message);
    return [];
  }
  return ((data ?? []) as SearchRow[])
    .filter((r) => r.id !== p.id)
    .slice(0, 3)
    .map(mapRow);
}

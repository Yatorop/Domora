import { createPublicClient } from "@/lib/supabase/public";
import type { PropertyCardData } from "@/lib/types";

export type SearchRow = {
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
  cover_path: string | null;
};

export function storageUrl(path: string | null): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return path && base ? `${base}/storage/v1/object/public/property-images/${path}` : null;
}

export function mapRow(r: SearchRow): PropertyCardData {
  return {
    id: r.id,
    title: r.title,
    city: r.city,
    district: r.district,
    street: r.street,
    propertyType: r.property_type,
    priceUah: r.price_uah,
    rooms: r.rooms,
    areaTotal: Number(r.area_total),
    floor: r.floor,
    totalFloors: r.total_floors,
    coverUrl: storageUrl(r.cover_path),
    isFeatured: r.is_featured,
  };
}

export type ListingsResult = { items: PropertyCardData[]; configured: boolean; failed: boolean };

/** Оголошення для головної: реальний запит до БД через RPC search_properties */
export async function fetchHomeListings(
  sort: "newest" | "popular",
  limit: number,
): Promise<ListingsResult> {
  const supabase = createPublicClient();
  if (!supabase) return { items: [], configured: false, failed: false };

  const { data, error } = await supabase.rpc("search_properties", { p_sort: sort, p_limit: limit });
  if (error) {
    console.error("[home] search_properties failed:", error.message);
    return { items: [], configured: true, failed: true };
  }
  return { items: ((data ?? []) as SearchRow[]).map(mapRow), configured: true, failed: false };
}

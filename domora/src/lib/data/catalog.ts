import { createPublicClient } from "@/lib/supabase/public";
import { mapRow, type SearchRow } from "@/lib/data/properties";
import { toRpcParams, type CatalogFilters } from "@/lib/search/filters";
import type { PropertyCardData } from "@/lib/types";

type Row = SearchRow & { total_count: number };

export type CatalogResult = { items: PropertyCardData[]; total: number; configured: boolean; failed: boolean };

/** Фільтрація, сортування й пагінація виконуються в БД; на клієнт іде лише одна сторінка */
export async function searchCatalog(filters: CatalogFilters): Promise<CatalogResult> {
  const supabase = createPublicClient();
  if (!supabase) return { items: [], total: 0, configured: false, failed: false };

  const { data, error } = await supabase.rpc("search_properties", toRpcParams(filters));
  if (error) {
    console.error("[catalog] search_properties failed:", error.message);
    return { items: [], total: 0, configured: true, failed: true };
  }
  const rows = (data ?? []) as Row[];
  return { items: rows.map(mapRow), total: Number(rows[0]?.total_count ?? 0), configured: true, failed: false };
}

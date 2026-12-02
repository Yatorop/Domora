import type { MetadataRoute } from "next";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const entries: MetadataRoute.Sitemap = [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/catalog`, changeFrequency: "hourly", priority: 0.9 },
  ];
  const supabase = createPublicClient();
  if (!supabase) return entries;

  const { data, error } = await supabase
    .from("properties")
    .select("id, updated_at")
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(5000);
  if (error) {
    console.error("[sitemap] failed:", error.message);
    return entries;
  }
  return [
    ...entries,
    ...(data ?? []).map((r: { id: string; updated_at: string }) => ({
      url: `${base}/property/${r.id}`,
      lastModified: r.updated_at,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}

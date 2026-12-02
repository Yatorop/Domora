import Link from "next/link";
import { ReportActions } from "@/components/admin/report-actions";
import { REPORT_REASONS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Скарги" };

const TABS = [
  { value: "open", label: "Відкриті" },
  { value: "resolved", label: "Враховані" },
  { value: "dismissed", label: "Відхилені" },
];
const REASON: Record<string, string> = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]));

type Row = {
  id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
  property_id: string;
  properties: { id: string; title: string } | null;
  profiles: { full_name: string } | null;
};

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status: raw } = await searchParams;
  const status = TABS.some((t) => t.value === raw) ? (raw as string) : "open";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("reports")
    .select("id, reason, details, status, created_at, property_id, properties(id, title), profiles!reports_reporter_id_fkey(full_name)")
    .eq("status", status)
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) console.error("[admin] reports failed:", error.message);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <div>
      <div className="mb-8 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.value}
            href={`/admin/reports?status=${t.value}`}
            aria-current={status === t.value ? "page" : undefined}
            className={cn("rounded-full border px-4 py-2 text-sm transition-colors", status === t.value ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-foreground/30")}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line px-6 py-14 text-center text-muted">Скарг немає</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((r) => (
            <li key={r.id} className="py-6">
              <p className="text-sm text-muted">
                {formatDate(r.created_at)} · від {r.profiles?.full_name || "користувача"}
              </p>
              <h2 className="mt-1 text-lg font-medium">{REASON[r.reason] ?? r.reason}</h2>
              <p className="text-sm text-foreground/70">{r.properties?.title ?? "Оголошення вже видалене"}</p>
              {r.details && <p className="mt-2 rounded-xl bg-foreground/[0.04] px-4 py-3 text-sm">{r.details}</p>}
              <div className="mt-4">
                <ReportActions reportId={r.id} propertyId={r.properties?.id ?? null} status={r.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

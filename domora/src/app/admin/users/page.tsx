import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { UserActions } from "@/components/admin/user-actions";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDate } from "@/lib/utils";

export const metadata = { title: "Користувачі" };

const ROLES = [
  { value: "all", label: "Усі" },
  { value: "tenant", label: "Орендарі" },
  { value: "owner", label: "Власники" },
  { value: "realtor", label: "Рієлтори" },
  { value: "admin", label: "Адміни" },
];
const ROLE_LABEL: Record<string, string> = { tenant: "Орендар", owner: "Власник", realtor: "Рієлтор", admin: "Адмін" };

type Row = { id: string; role: string; full_name: string; phone: string | null; is_blocked: boolean; is_verified: boolean; created_at: string };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ role?: string; q?: string }> }) {
  const sp = await searchParams;
  const role = ROLES.some((r) => r.value === sp.role) ? (sp.role as string) : "all";
  const q = (sp.q ?? "").replace(/[%,()\\]/g, "").trim().slice(0, 60);

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, role, full_name, phone, is_blocked, is_verified, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (role !== "all") query = query.eq("role", role);
  if (q) query = query.ilike("full_name", `%${q}%`);
  const { data, error } = await query;
  if (error) console.error("[admin] users failed:", error.message);
  const rows = (data ?? []) as Row[];

  return (
    <div>
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <Link
              key={r.value}
              href={`/admin/users?role=${r.value}${q ? `&q=${encodeURIComponent(q)}` : ""}`}
              aria-current={role === r.value ? "page" : undefined}
              className={cn("rounded-full border px-4 py-2 text-sm transition-colors", role === r.value ? "border-accent bg-accent text-white" : "border-line bg-surface hover:border-foreground/30")}
            >
              {r.label}
            </Link>
          ))}
        </div>
        <form role="search" className="flex gap-2">
          <input type="hidden" name="role" value={role} />
          <input name="q" defaultValue={q} placeholder="Пошук за іменем" aria-label="Пошук за іменем" className="h-10 w-56 rounded-full border border-line bg-surface px-4 text-sm outline-none focus:border-accent" />
          <button type="submit" className="h-10 rounded-full bg-accent px-5 text-sm text-white hover:bg-accent-hover">
            Знайти
          </button>
        </form>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-3xl border border-dashed border-line px-6 py-14 text-center text-muted">Користувачів не знайдено</p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map((u) => (
            <li key={u.id} className="flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium">
                  {u.full_name || "Без імені"}
                  {u.is_verified && <BadgeCheck className="size-4 text-accent" aria-label="Верифікований" />}
                  {u.is_blocked && <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs text-red-700">Заблокований</span>}
                </p>
                <p className="text-sm text-muted">
                  {ROLE_LABEL[u.role] ?? u.role} · з {formatDate(u.created_at)}
                  {u.phone ? ` · ${u.phone}` : ""}
                </p>
              </div>
              <UserActions userId={u.id} role={u.role} blocked={u.is_blocked} verified={u.is_verified} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

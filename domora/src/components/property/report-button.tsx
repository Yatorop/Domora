"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REPORT_REASONS } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";

export function ReportButton({ propertyId, userId }: { propertyId: string; userId: string | null }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0].value);
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function open() {
    if (!userId) return router.push(`/login?next=${encodeURIComponent(`/property/${propertyId}`)}`);
    setStatus(null);
    dialog.current?.showModal();
  }

  function submit() {
    if (!userId) return;
    startTransition(async () => {
      const { error } = await createClient()
        .from("reports")
        .insert({ property_id: propertyId, reporter_id: userId, reason, details: details.trim() || null });
      if (error?.code === "23505") return setStatus({ kind: "error", text: "Ви вже подавали скаргу на це оголошення." });
      if (error) return setStatus({ kind: "error", text: "Не вдалося надіслати скаргу. Спробуйте ще раз." });
      setStatus({ kind: "success", text: "Дякуємо! Модератор перевірить оголошення." });
      setDetails("");
    });
  }

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-2 text-sm text-muted underline-offset-4 hover:text-foreground hover:underline">
        <Flag className="size-4" aria-hidden="true" />
        Поскаржитись на оголошення
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="report-title"
        className="m-auto w-[min(92vw,28rem)] rounded-3xl border border-line bg-surface p-6 text-foreground backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        <h2 id="report-title" className="font-serif text-2xl">
          Скарга на оголошення
        </h2>
        <label className="mt-5 block text-sm">
          <span className="mb-1.5 block font-medium">Причина</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="h-11 w-full rounded-xl border border-line bg-surface px-3">
            {REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 block text-sm">
          <span className="mb-1.5 block font-medium">Деталі (необов'язково)</span>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value.slice(0, 2000))}
            rows={4}
            className="w-full rounded-xl border border-line bg-surface p-3 outline-none focus:border-accent"
          />
        </label>
        {status && (
          <p role={status.kind === "error" ? "alert" : "status"} className={`mt-4 text-sm ${status.kind === "error" ? "text-red-600" : "text-accent"}`}>
            {status.text}
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => dialog.current?.close()}>
            Закрити
          </Button>
          <Button onClick={submit} disabled={pending || status?.kind === "success"}>
            {pending ? "Надсилаємо…" : "Надіслати"}
          </Button>
        </div>
      </dialog>
    </>
  );
}

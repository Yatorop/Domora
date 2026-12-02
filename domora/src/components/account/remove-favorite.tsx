"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { HeartOff } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function RemoveFavorite({ userId, propertyId }: { userId: string; propertyId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await createClient().from("favorites").delete().eq("user_id", userId).eq("property_id", propertyId);
          router.refresh();
        })
      }
      className="mt-3 inline-flex items-center gap-2 text-sm text-muted underline-offset-4 hover:text-foreground hover:underline disabled:opacity-50"
    >
      <HeartOff className="size-4" aria-hidden="true" />
      Прибрати з обраного
    </button>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function MarkAllRead({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={disabled || pending}
      onClick={() =>
        startTransition(async () => {
          await createClient().from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
          router.refresh();
        })
      }
    >
      Позначити всі прочитаними
    </Button>
  );
}

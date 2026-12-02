"use client";

import { useEffect } from "react";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

/** Записує перегляд через RPC (дедуплікація за 24 год і ігнорування власника робить БД) */
export function ViewTracker({ propertyId }: { propertyId: string }) {
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let sid = "";
    try {
      sid = localStorage.getItem("domora_sid") ?? "";
      if (!sid) {
        sid = crypto.randomUUID();
        localStorage.setItem("domora_sid", sid);
      }
    } catch {
      // storage недоступний: гостьовий перегляд не рахується
    }
    void createClient().rpc("record_property_view", { p_property_id: propertyId, p_session: sid || null });
  }, [propertyId]);
  return null;
}

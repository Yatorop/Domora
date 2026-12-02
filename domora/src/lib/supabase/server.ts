import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Клієнт для Server Components, Server Actions і Route Handlers (з сесією користувача). */
export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error("Supabase не налаштований: додайте змінні у .env.local");

  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Виклик із Server Component: cookie оновить proxy
        }
      },
    },
  });
}

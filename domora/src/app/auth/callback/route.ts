import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/utils";

// Обмін коду на сесію: підтвердження email, Google OAuth, відновлення пароля
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));
  const type = searchParams.get("type");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Тип акаунта, обраний на сторінці реєстрації перед входом через Google
      if (type === "owner" || type === "realtor") {
        await supabase.rpc("set_account_type", { p_role: type });
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
    console.error("[auth] callback:", error.message);
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}

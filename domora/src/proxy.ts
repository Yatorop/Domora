import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// У Next.js 15 і старіших перейменуй файл на middleware.ts, а функцію на middleware.
const GUEST_ONLY = ["/login", "/register", "/forgot-password"];

export async function proxy(request: NextRequest) {
  const { response, user, configured } = await updateSession(request);
  const path = request.nextUrl.pathname;
  const protectedPath = path.startsWith("/account") || path.startsWith("/admin");

  const redirectTo = (url: URL) => {
    const res = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (configured && protectedPath && !user) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", path + request.nextUrl.search);
    return redirectTo(url);
  }
  if (user && GUEST_ONLY.includes(path)) return redirectTo(new URL("/", request.url));
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};

import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { resolveCookieDomainForHost } from "@/lib/supabase/cookie-options";

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const hostname =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }

  const response = NextResponse.redirect(`${origin}/login`, { status: 303 });
  const sharedDomain = resolveCookieDomainForHost(hostname);

  // host-only 및 .compazplay.com 공용 쿠키를 모두 정리해 잔여 세션이 남지 않게 합니다.
  request.cookies.getAll().forEach(({ name }) => {
    if (!name.startsWith("sb-")) return;
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
    if (sharedDomain) {
      response.cookies.set(name, "", {
        domain: sharedDomain,
        path: "/",
        maxAge: 0,
        sameSite: "lax",
        secure: true,
      });
    }
  });

  return response;
}

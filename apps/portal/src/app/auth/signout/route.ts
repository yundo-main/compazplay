import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  appendClearSupabaseCookie,
  collectSupabaseCookieNames,
} from "@/lib/supabase/cookie-headers";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function POST(request: NextRequest) {
  const { origin } = new URL(request.url);
  const hostname =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;
  const rawCookieHeader = request.headers.get("cookie");

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // 이미 만료된 세션이어도 쿠키 정리는 계속 진행합니다.
    }
  }

  const response = NextResponse.redirect(`${origin}/login`, { status: 303 });

  // host-only 및 .compazplay.com 공용 쿠키를 Set-Cookie append로 양쪽 모두 확실히 제거합니다.
  const names = new Set(collectSupabaseCookieNames(request.cookies.getAll(), rawCookieHeader));
  names.forEach((name) => {
    appendClearSupabaseCookie(response.headers, name, hostname);
  });

  return response;
}

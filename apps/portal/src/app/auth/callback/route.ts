import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  appendClearSupabaseCookie,
  appendDualScopeSupabaseCookie,
  collectSupabaseCookieNames,
  getCanonicalRequestCookies,
} from "@/lib/supabase/cookie-headers";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/env";
import { resolvePostAuthRedirectUrl } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const destination = resolvePostAuthRedirectUrl(searchParams.get("next"), origin, "/");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(destination);
  }

  const hostname =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;
  const rawCookieHeader = request.headers.get("cookie");
  const canonicalCookies = getCanonicalRequestCookies(request.cookies.getAll(), rawCookieHeader);

  if (code) {
    const { url, anonKey } = getSupabaseConfig();
    const cookiesToApply: Array<{ name: string; value: string; options: CookieOptions }> = [];

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return canonicalCookies;
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach((cookie) => cookiesToApply.push(cookie));
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      let finalDestination = destination;
      const { data: accessRows } = await supabase.rpc("my_portal_access_status");
      const accessStatus = Array.isArray(accessRows) ? accessRows[0] : null;
      if (accessStatus?.approval_required && !accessStatus?.is_approved) {
        finalDestination = new URL("/pending-approval", origin).toString();
      } else {
        const rawNext = searchParams.get("next");
        if (!rawNext || rawNext === "/") {
          const [{ data: isAdmin }, { data: isTeacher }] = await Promise.all([
            supabase.rpc("is_admin"),
            supabase.rpc("is_teacher"),
          ]);
          if (isAdmin || isTeacher) {
            finalDestination = new URL("/admin", origin).toString();
          }
        }
      }

      const response = NextResponse.redirect(finalDestination);
      const appliedNames = new Set<string>();

      cookiesToApply.forEach(({ name, value, options }) => {
        appliedNames.add(name);
        appendDualScopeSupabaseCookie(response.headers, name, value, options, hostname);
      });

      // 기존 요청에 남아 있던 host-only 또는 구버전 청크·PKCE 검증 쿠키를 양쪽 스코프에서 정리합니다.
      for (const existingName of collectSupabaseCookieNames(request.cookies.getAll(), rawCookieHeader)) {
        if (!appliedNames.has(existingName)) {
          appendClearSupabaseCookie(response.headers, existingName, hostname);
        }
      }

      return response;
    }

    console.error("[auth/callback] exchangeCodeForSession failed:", {
      message: error.message,
      status: error.status,
      code: (error as { code?: string }).code,
    });
  }

  // 콜백 실패 시 손상/충돌된 잔여 sb-* 쿠키를 정리해 재시도 시 바로 성공하도록 복구합니다.
  const rawNext = searchParams.get("next");
  const fallbackUrl = new URL("/login", origin);
  fallbackUrl.searchParams.set("error", "auth_callback_failed");
  if (rawNext && rawNext !== "/") {
    fallbackUrl.searchParams.set("next", rawNext);
  }
  const failureResponse = NextResponse.redirect(fallbackUrl);
  for (const name of collectSupabaseCookieNames(request.cookies.getAll(), rawCookieHeader)) {
    appendClearSupabaseCookie(failureResponse.headers, name, hostname);
  }
  return failureResponse;
}

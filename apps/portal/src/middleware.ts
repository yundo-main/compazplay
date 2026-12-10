import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/env";
import {
  appendClearSupabaseCookie,
  appendDualScopeSupabaseCookie,
  collectSupabaseCookieNames,
  getCanonicalRequestCookies,
  hasDuplicateSupabaseCookies,
} from "@/lib/supabase/cookie-headers";
import { resolveCookieDomainForHost } from "@/lib/supabase/cookie-options";
import { resolvePostAuthRedirectUrl } from "@/lib/validators";

const AUTH_ROUTES = ["/login", "/signup"];
const BYPASS_AUTH_MIDDLEWARE_ROUTES = ["/auth/callback", "/auth/signout"];
const PUBLIC_ROUTES = [
  "/login",
  "/signup",
  "/auth/callback",
  "/auth/signout",
  "/api/realms/manifest",
  "/api/cms",
];
const SHARED_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

function isSessionCookieName(name: string): boolean {
  return name.startsWith("sb-") && !name.includes("code-verifier");
}

function applyDualScopeCookies(
  request: NextRequest,
  targetResponse: NextResponse,
  refreshedCookies: Array<{ name: string; value: string; options: CookieOptions }>,
  hostname: string,
  canonicalCookies: Array<{ name: string; value: string }>,
  hadDuplicates: boolean
) {
  const sharedDomain = resolveCookieDomainForHost(hostname);
  const refreshedNames = new Set(refreshedCookies.map((c) => c.name));

  refreshedCookies.forEach(({ name, value, options }) => {
    appendDualScopeSupabaseCookie(targetResponse.headers, name, value, options, hostname);
  });

  if (!sharedDomain) return;

  // 기존 www.compazplay.com host-only 쿠키를 .compazplay.com 공용 쿠키로 승격하고
  // 동시에 host-only 복사본을 Max-Age=0 으로 제거해 중복 쿠키 충돌을 원천 차단합니다.
  const needsPromotion =
    hadDuplicates ||
    refreshedCookies.length > 0 ||
    canonicalCookies.some((c) => isSessionCookieName(c.name));

  if (!needsPromotion) return;

  canonicalCookies.forEach(({ name, value }) => {
    if (!isSessionCookieName(name) || !value || refreshedNames.has(name)) return;
    appendDualScopeSupabaseCookie(
      targetResponse.headers,
      name,
      value,
      {
        path: "/",
        maxAge: SHARED_COOKIE_MAX_AGE_SECONDS,
        sameSite: "lax",
        secure: true,
      },
      hostname
    );
  });
}

function clearBrokenSessionCookies(
  request: NextRequest,
  targetResponse: NextResponse,
  refreshedCookies: Array<{ name: string; value: string; options: CookieOptions }>,
  hostname: string,
  preservePkceVerifier: boolean
) {
  const namesToClear = new Set<string>();
  const rawCookieHeader = request.headers.get("cookie");

  for (const name of collectSupabaseCookieNames(request.cookies.getAll(), rawCookieHeader)) {
    if (preservePkceVerifier && name.includes("code-verifier")) continue;
    namesToClear.add(name);
  }
  for (const c of refreshedCookies) {
    if (preservePkceVerifier && c.name.includes("code-verifier")) continue;
    namesToClear.add(c.name);
  }

  namesToClear.forEach((name) => {
    appendClearSupabaseCookie(targetResponse.headers, name, hostname);
  });
}

export async function middleware(request: NextRequest) {
  // 크로스오리진 CORS 프리플라이트(OPTIONS)는 인증 리다이렉트 없이 즉시 통과
  if (request.method === "OPTIONS") {
    return NextResponse.next();
  }

  // Supabase 미연결 상태에서는 초안 미리보기를 위해 통과
  if (!isSupabaseConfigured()) {
    return NextResponse.next();
  }

  const pathname = request.nextUrl.pathname;

  // OAuth 콜백 및 로그아웃 라우트는 자체 핸들러가 세션·쿠키를 직접 처리하도록 미들웨어 간섭을 건너뜁니다.
  if (BYPASS_AUTH_MIDDLEWARE_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const hostname =
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    request.nextUrl.hostname;
  const rawCookieHeader = request.headers.get("cookie");
  const hadDuplicates = hasDuplicateSupabaseCookies(rawCookieHeader);
  const canonicalCookies = getCanonicalRequestCookies(request.cookies.getAll(), rawCookieHeader);
  const { url, anonKey } = getSupabaseConfig();
  const refreshedCookies: Array<{ name: string; value: string; options: CookieOptions }> = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return canonicalCookies;
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        refreshedCookies.length = 0;
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          refreshedCookies.push({ name, value, options });
        });
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
      },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const isAuthRoute = AUTH_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`)
  );
  const forceReauth = request.nextUrl.searchParams.get("reauth") === "1";
  const hasAnySessionCookies = canonicalCookies.some((c) => isSessionCookieName(c.name));

  const isApiRoute = pathname === "/api" || pathname.startsWith("/api/");

  if (!user && !isPublicRoute) {
    if (isApiRoute) {
      const unauthorizedResponse = NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
      if (hasAnySessionCookies || userError || refreshedCookies.length > 0) {
        clearBrokenSessionCookies(request, unauthorizedResponse, refreshedCookies, hostname, true);
      }
      return unauthorizedResponse;
    }

    const loginUrl = request.nextUrl.clone();
    const originalTarget = `${pathname}${request.nextUrl.search}`;
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    if (originalTarget && originalTarget !== "/") {
      loginUrl.searchParams.set("next", originalTarget);
    }
    const redirectResponse = NextResponse.redirect(loginUrl);
    if (hasAnySessionCookies || userError || refreshedCookies.length > 0) {
      clearBrokenSessionCookies(request, redirectResponse, refreshedCookies, hostname, true);
    }
    return redirectResponse;
  }

  if (!user && isPublicRoute && (hasAnySessionCookies || userError || refreshedCookies.length > 0)) {
    // 만료·손상된 리프레시 토큰 쿠키를 양쪽 스코프에서 자동 정리해 무한 재로그인 실패를 방지합니다.
    clearBrokenSessionCookies(request, response, refreshedCookies, hostname, true);
    return response;
  }

  if (user && isAuthRoute && !forceReauth) {
    const destination = resolvePostAuthRedirectUrl(
      request.nextUrl.searchParams.get("next"),
      request.nextUrl.origin,
      "/"
    );
    const redirectResponse = NextResponse.redirect(destination);
    applyDualScopeCookies(
      request,
      redirectResponse,
      refreshedCookies,
      hostname,
      canonicalCookies,
      hadDuplicates
    );
    return redirectResponse;
  }

  if (user) {
    applyDualScopeCookies(
      request,
      response,
      refreshedCookies,
      hostname,
      canonicalCookies,
      hadDuplicates
    );
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|(?:git|sw|data|python|docker)/assets/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|css|js|ico|woff|woff2)$).*)",
  ],
};

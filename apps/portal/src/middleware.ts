import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/env";
import { mergeCookieOptions, resolveCookieDomainForHost } from "@/lib/supabase/cookie-options";
import { resolvePostAuthRedirectUrl } from "@/lib/validators";

const AUTH_ROUTES = ["/login", "/signup"];
const PUBLIC_ROUTES = ["/login", "/signup", "/auth/callback", "/auth/signout"];
const SHARED_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

function promoteSupabaseCookiesToSharedDomain(
  request: NextRequest,
  targetResponse: NextResponse,
  refreshedCookies: Array<{ name: string; value: string; options: CookieOptions }>,
  hostname: string
) {
  const sharedDomain = resolveCookieDomainForHost(hostname);
  const refreshedNames = new Set(refreshedCookies.map((c) => c.name));

  refreshedCookies.forEach(({ name, value, options }) => {
    targetResponse.cookies.set(name, value, mergeCookieOptions(options, hostname));
  });

  if (!sharedDomain) return;

  // 기존 www.compazplay.com host-only 쿠키로 로그인된 사용자의 세션을
  // .compazplay.com 공용 쿠키로 자동 승격해 sw/linux 서브도메인에서 즉시 공유되도록 합니다.
  request.cookies.getAll().forEach(({ name, value }) => {
    if (!name.startsWith("sb-") || !value || refreshedNames.has(name)) return;
    targetResponse.cookies.set(
      name,
      value,
      mergeCookieOptions(
        {
          path: "/",
          maxAge: SHARED_COOKIE_MAX_AGE_SECONDS,
          sameSite: "lax",
          secure: true,
        },
        hostname
      )
    );
  });
}

export async function middleware(request: NextRequest) {
  // Supabase 미연결 상태에서는 초안 미리보기를 위해 통과
  if (!isSupabaseConfigured()) {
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
  const { url, anonKey } = getSupabaseConfig();
  const refreshedCookies: Array<{ name: string; value: string; options: CookieOptions }> = [];

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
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
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, mergeCookieOptions(options, hostname));
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
  const isAuthRoute = AUTH_ROUTES.some((route) => pathname.startsWith(route));
  const forceReauth = request.nextUrl.searchParams.get("reauth") === "1";

  if (!user && !isPublicRoute) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && isAuthRoute && !forceReauth) {
    const destination = resolvePostAuthRedirectUrl(
      request.nextUrl.searchParams.get("next"),
      request.nextUrl.origin,
      "/"
    );
    const redirectResponse = NextResponse.redirect(destination);
    promoteSupabaseCookiesToSharedDomain(request, redirectResponse, refreshedCookies, hostname);
    return redirectResponse;
  }

  if (user) {
    promoteSupabaseCookiesToSharedDomain(request, response, refreshedCookies, hostname);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

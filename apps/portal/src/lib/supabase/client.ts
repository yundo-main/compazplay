"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./env";
import { resolveCookieDomainForHost } from "./cookie-options";

/**
 * `.compazplay.com` 공용 도메인 환경에서 브라우저에 남아 있는 레거시 host-only `sb-*` 쿠키를
 * 만료 처리해 공용 쿠키·PKCE code-verifier 충돌을 예방합니다.
 */
export function clearHostOnlySupabaseCookies(): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const sharedDomain = resolveCookieDomainForHost(window.location.hostname);
  if (!sharedDomain) return;

  const secureAttr = window.location.protocol === "https:" ? "; Secure" : "";
  for (const pair of document.cookie.split(";")) {
    const idx = pair.indexOf("=");
    if (idx <= 0) continue;
    const name = pair.slice(0, idx).trim();
    if (!name.startsWith("sb-")) continue;
    document.cookie = `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secureAttr}`;
  }
}

export function createClient() {
  const { url, anonKey } = getSupabaseConfig();
  const hostname = typeof window !== "undefined" ? window.location.hostname : undefined;
  const domain = resolveCookieDomainForHost(hostname);

  return createBrowserClient(url, anonKey, {
    cookieOptions: domain
      ? {
          domain,
          path: "/",
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        }
      : {
          path: "/",
          sameSite: "lax",
        },
  });
}

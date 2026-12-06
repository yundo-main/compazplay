"use client";

import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./env";
import { resolveCookieDomainForHost } from "./cookie-options";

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

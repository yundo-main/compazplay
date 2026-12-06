import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_PORTAL_URL,
  DEFAULT_SUPABASE_URL,
} from '@compazplay/registry';
import {
  buildPortalLoginUrl,
  isCompazplayProductionHost as isSharedProdHost,
  resolveCookieDomainForHost,
} from '@compazplay/sso';

export { DEFAULT_PORTAL_URL, DEFAULT_SUPABASE_URL };

export function resolveCookieDomain(hostname: string): string | undefined {
  return resolveCookieDomainForHost(hostname, undefined);
}

export function isCompazplayProductionHost(hostname?: string): boolean {
  const host = hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  return isSharedProdHost(host);
}

export function getPortalUrl(): string {
  const raw = (import.meta.env.VITE_PORTAL_URL as string | undefined)?.trim();
  if (raw && /^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, '');
  }
  return DEFAULT_PORTAL_URL;
}

export function getPortalLoginUrl(forceReauth = false): string {
  return buildPortalLoginUrl({
    portalUrl: getPortalUrl(),
    rawNext: import.meta.env.VITE_PORTAL_NEXT_PATH as string | undefined,
    currentHref: typeof window !== 'undefined' ? window.location.href : undefined,
    currentHostname: typeof window !== 'undefined' ? window.location.hostname : undefined,
    forceReauth,
  });
}

function resolveSupabaseEnv(): { url: string; key: string } | null {
  const url =
    ((import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL).replace(
      /\/+$/,
      '',
    );
  const key = (
    (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
    (import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY as string | undefined) ||
    ''
  ).trim();

  if (!url || !key) return null;
  return { url, key };
}

const envConfig = resolveSupabaseEnv();
const cookieDomain =
  typeof window !== 'undefined' ? resolveCookieDomain(window.location.hostname) : undefined;

export const isSupabaseConfigured = envConfig !== null;

export const supabase: SupabaseClient | null = envConfig
  ? createBrowserClient(envConfig.url, envConfig.key, {
      cookieOptions: cookieDomain
        ? { domain: cookieDomain, sameSite: 'lax', secure: true, path: '/' }
        : { sameSite: 'lax', path: '/' },
    })
  : null;

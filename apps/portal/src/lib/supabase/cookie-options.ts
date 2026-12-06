import type { CookieOptions } from "@supabase/ssr";
import {
  getSharedCookieDomain,
  mergeCookieOptions as mergeSharedCookieOptions,
  resolveCookieDomainForHost,
} from "@compazplay/sso";

export { getSharedCookieDomain, resolveCookieDomainForHost };

export function mergeCookieOptions(
  options?: CookieOptions,
  hostname?: string | null
): CookieOptions {
  return mergeSharedCookieOptions(options, hostname);
}

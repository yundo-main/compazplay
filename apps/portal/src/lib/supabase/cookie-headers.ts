import type { CookieOptions } from "@supabase/ssr";
import { mergeCookieOptions, resolveCookieDomainForHost } from "./cookie-options.ts";

export interface RawCookieEntry {
  name: string;
  value: string;
}

const DEFAULT_SHARED_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

/**
 * RFC-6265 compliant Set-Cookie header serializer.
 * Next.js `response.cookies.set(name, ...)` stores cookies in a Map keyed ONLY by `name`,
 * which silently drops host-only deletion headers when a `.compazplay.com` header with the
 * same cookie name is also set in the same response. Using `headers.append("Set-Cookie", ...)`
 * preserves both scopes reliably.
 */
export function serializeSetCookie(
  name: string,
  value: string,
  options?: CookieOptions
): string {
  const parts = [`${name}=${encodeURIComponent(value)}`];

  if (options?.domain) {
    parts.push(`Domain=${options.domain}`);
  }
  parts.push(`Path=${options?.path ?? "/"}`);

  if (typeof options?.maxAge === "number" && Number.isFinite(options.maxAge)) {
    parts.push(`Max-Age=${Math.floor(options.maxAge)}`);
  }
  if (options?.expires) {
    const dt = options.expires instanceof Date ? options.expires : new Date(options.expires);
    if (!Number.isNaN(dt.getTime())) {
      parts.push(`Expires=${dt.toUTCString()}`);
    }
  }
  if (options?.sameSite) {
    const raw =
      options.sameSite === true
        ? "Strict"
        : String(options.sameSite).toLowerCase() === "none"
          ? "None"
          : String(options.sameSite).toLowerCase() === "strict"
            ? "Strict"
            : "Lax";
    parts.push(`SameSite=${raw}`);
  }
  if (options?.secure) {
    parts.push("Secure");
  }
  if (options?.httpOnly) {
    parts.push("HttpOnly");
  }

  return parts.join("; ");
}

/**
 * Parses every name=value pair from a raw HTTP Cookie header WITHOUT deduplicating
 * duplicate cookie names (which occur when both a host-only `www.compazplay.com` cookie
 * and a `.compazplay.com` shared cookie exist simultaneously).
 */
export function parseRawCookieHeader(cookieHeader: string | null | undefined): RawCookieEntry[] {
  if (!cookieHeader) return [];
  const entries: RawCookieEntry[] = [];
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const name = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!name) continue;
    let value = rawVal;
    try {
      value = decodeURIComponent(rawVal);
    } catch {
      value = rawVal;
    }
    entries.push({ name, value });
  }
  return entries;
}

/**
 * Returns unique Supabase cookie names (`sb-*`) present in either Next.js parsed cookies
 * or the raw Cookie header.
 */
export function collectSupabaseCookieNames(
  parsedCookies: Array<{ name: string; value?: string }>,
  rawCookieHeader?: string | null
): string[] {
  const names = new Set<string>();
  for (const c of parsedCookies) {
    if (c.name.startsWith("sb-")) names.add(c.name);
  }
  for (const c of parseRawCookieHeader(rawCookieHeader)) {
    if (c.name.startsWith("sb-")) names.add(c.name);
  }
  return [...names];
}

/**
 * Detects whether the browser sent duplicate `sb-*` cookies with the same name
 * (classic sign of host-only + `.compazplay.com` collision).
 */
export function hasDuplicateSupabaseCookies(rawCookieHeader: string | null | undefined): boolean {
  const seen = new Set<string>();
  for (const entry of parseRawCookieHeader(rawCookieHeader)) {
    if (!entry.name.startsWith("sb-")) continue;
    if (seen.has(entry.name)) return true;
    seen.add(entry.name);
  }
  return false;
}

/**
 * Resolves request cookies for `@supabase/ssr` `getAll()`.
 * When a browser holds BOTH a legacy host-only `www.compazplay.com` cookie and a newer
 * `.compazplay.com` shared cookie of the same name, browsers emit the host-only cookie
 * first and the parent-domain cookie later. Preferring the last value for duplicate `sb-*`
 * names lets the `.compazplay.com` session win instead of being shadowed by a stale host-only token.
 */
export function getCanonicalRequestCookies(
  parsedCookies: Array<{ name: string; value: string }>,
  rawCookieHeader: string | null | undefined
): Array<{ name: string; value: string }> {
  if (!hasDuplicateSupabaseCookies(rawCookieHeader)) {
    return parsedCookies;
  }

  const lastSbValues = new Map<string, string>();
  for (const entry of parseRawCookieHeader(rawCookieHeader)) {
    if (entry.name.startsWith("sb-")) {
      lastSbValues.set(entry.name, entry.value);
    }
  }

  const seen = new Set<string>();
  const resolved: Array<{ name: string; value: string }> = [];
  for (const cookie of parsedCookies) {
    if (seen.has(cookie.name)) continue;
    seen.add(cookie.name);
    if (cookie.name.startsWith("sb-") && lastSbValues.has(cookie.name)) {
      resolved.push({ name: cookie.name, value: lastSbValues.get(cookie.name)! });
    } else {
      resolved.push(cookie);
    }
  }
  return resolved;
}

/**
 * Appends Set-Cookie header(s) for a Supabase auth cookie.
 * When a shared parent domain (`.compazplay.com`) applies:
 *  - If writing a non-empty value: first clears any shadowing host-only cookie on the
 *    current host (`Max-Age=0`, no `Domain`), then writes the shared `.compazplay.com` cookie.
 *  - If deleting (`value === ""` or `maxAge === 0`): clears BOTH host-only and shared scopes.
 */
export function appendDualScopeSupabaseCookie(
  headers: Headers,
  name: string,
  value: string,
  options: CookieOptions | undefined,
  hostname: string | null | undefined
): void {
  const merged = mergeCookieOptions(options, hostname);
  const sharedDomain = resolveCookieDomainForHost(hostname);
  const isDeletion = !value || merged.maxAge === 0;

  if (sharedDomain) {
    const hostOnlyDelete: CookieOptions = {
      path: merged.path ?? "/",
      maxAge: 0,
      expires: new Date(0),
      sameSite: merged.sameSite ?? "lax",
      secure: merged.secure ?? true,
    };
    headers.append("Set-Cookie", serializeSetCookie(name, "", hostOnlyDelete));

    if (isDeletion) {
      const domainDelete: CookieOptions = {
        ...hostOnlyDelete,
        domain: sharedDomain,
      };
      headers.append("Set-Cookie", serializeSetCookie(name, "", domainDelete));
      return;
    }

    headers.append(
      "Set-Cookie",
      serializeSetCookie(name, value, {
        ...merged,
        domain: sharedDomain,
        maxAge: merged.maxAge ?? DEFAULT_SHARED_MAX_AGE_SECONDS,
        httpOnly: false,
      })
    );
    return;
  }

  headers.append(
    "Set-Cookie",
    serializeSetCookie(name, value, isDeletion ? { ...merged, maxAge: 0, expires: new Date(0) } : merged)
  );
}

/**
 * Appends Set-Cookie deletion headers for BOTH host-only and shared `.compazplay.com` scopes.
 */
export function appendClearSupabaseCookie(
  headers: Headers,
  name: string,
  hostname: string | null | undefined
): void {
  appendDualScopeSupabaseCookie(
    headers,
    name,
    "",
    { path: "/", maxAge: 0, sameSite: "lax", secure: Boolean(resolveCookieDomainForHost(hostname)) },
    hostname
  );
}

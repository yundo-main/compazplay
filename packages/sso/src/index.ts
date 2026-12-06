import {
  DEFAULT_PORTAL_URL,
  DEFAULT_SHARED_COOKIE_DOMAIN,
} from "@compazplay/registry";

export interface SharedCookieOptions {
  domain?: string;
  path?: string;
  maxAge?: number;
  expires?: Date;
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: boolean | "lax" | "strict" | "none";
  priority?: "low" | "medium" | "high";
  partitioned?: boolean;
}

type MaybeProcessGlobal = {
  process?: {
    env?: Record<string, string | undefined>;
  };
};

function getEnvMap(): Record<string, string | undefined> | undefined {
  return (globalThis as MaybeProcessGlobal).process?.env;
}

function getEnvCookieDomain(): string | undefined {
  return getEnvMap()?.NEXT_PUBLIC_COOKIE_DOMAIN;
}

function isProductionNodeEnv(): boolean {
  return getEnvMap()?.NODE_ENV === "production";
}

export function getSharedCookieDomain(
  rawDomain = getEnvCookieDomain()
): string | undefined {
  const domain = rawDomain?.trim().toLowerCase();
  if (!domain) return undefined;
  return domain;
}

export function isCompazplayProductionHost(hostname?: string | null): boolean {
  const host = (hostname ?? "").split(":")[0]?.trim().toLowerCase() ?? "";
  return host === "compazplay.com" || host.endsWith(".compazplay.com");
}

export function resolveCookieDomainForHost(
  hostname: string | null | undefined,
  rawDomain = getEnvCookieDomain()
): string | undefined {
  if (!hostname) return undefined;

  const cleanHost = hostname.split(":")[0]?.trim().toLowerCase();
  if (!cleanHost) return undefined;

  const configured = getSharedCookieDomain(rawDomain);
  const candidate =
    configured ?? (rawDomain === undefined ? DEFAULT_SHARED_COOKIE_DOMAIN : undefined);
  if (!candidate) return undefined;

  const bareDomain = candidate.startsWith(".") ? candidate.slice(1) : candidate;
  if (!bareDomain) return undefined;

  if (cleanHost === bareDomain || cleanHost.endsWith(`.${bareDomain}`)) {
    return candidate;
  }
  return undefined;
}

export function mergeCookieOptions<T extends SharedCookieOptions>(
  options?: T,
  hostname?: string | null
): T & SharedCookieOptions {
  const domain =
    hostname !== undefined
      ? resolveCookieDomainForHost(hostname)
      : getSharedCookieDomain();

  return {
    ...(options as T),
    ...(domain ? { domain } : {}),
    path: options?.path ?? "/",
    sameSite: options?.sameSite ?? "lax",
    secure: options?.secure ?? isProductionNodeEnv(),
  };
}

export function buildPortalLoginUrl(params: {
  portalUrl?: string;
  rawNext?: string;
  currentHref?: string;
  currentHostname?: string;
  forceReauth?: boolean;
}): string {
  const portalUrl = (params.portalUrl || DEFAULT_PORTAL_URL).replace(/\/+$/, "");
  const reauthParam = params.forceReauth ? "&reauth=1" : "";
  const rawNext = params.rawNext?.trim();

  if (rawNext) {
    if (
      (rawNext.startsWith("/") && !rawNext.startsWith("//")) ||
      /^https:\/\/([a-z0-9-]+\.)*compazplay\.com(\/|$)/i.test(rawNext)
    ) {
      return `${portalUrl}/login?next=${encodeURIComponent(rawNext)}${reauthParam}`;
    }
  }

  if (params.currentHref && isCompazplayProductionHost(params.currentHostname)) {
    return `${portalUrl}/login?next=${encodeURIComponent(params.currentHref)}${reauthParam}`;
  }

  return `${portalUrl}/login?next=${encodeURIComponent("/")}${reauthParam}`;
}

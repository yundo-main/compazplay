import { z } from "zod";

export const siteInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, "Slug는 2자 이상이어야 합니다.")
    .max(64, "Slug는 64자 이하여야 합니다.")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "영문 소문자, 숫자, 하이픈(-)만 사용할 수 있습니다."),
  title: z.string().trim().min(1, "사이트 제목을 입력해 주세요.").max(120),
  description: z.string().trim().max(500).optional().default(""),
  url: z
    .string()
    .trim()
    .url("올바른 URL 형식이 아닙니다.")
    .refine((value) => isSafeExternalUrl(value), {
      message: "https:// 또는 http:// URL만 등록할 수 있습니다.",
    }),
  category: z.enum(["course", "lab", "docs", "tool"]).default("course"),
  badge: z.string().trim().max(32).optional().default(""),
  visibility: z.enum(["public", "authenticated", "restricted"]).default("authenticated"),
  auth_mode: z.enum(["link", "supabase_sso"]).default("supabase_sso"),
  sort_order: z.coerce.number().int().min(0).max(9999).default(100),
  is_active: z.boolean().default(true),
});

export type SiteInput = z.infer<typeof siteInputSchema>;

/**
 * 신뢰할 수 있는 compazplay 서브도메인 HTTPS URL인지 검증합니다.
 * 예: https://sw.compazplay.com/..., https://linux.compazplay.com/...
 */
export function isTrustedPortalSubdomainUrl(
  rawUrl: string,
  trustedRootDomain?: string
): boolean {
  const configuredRoot = (
    trustedRootDomain ??
    process.env.NEXT_PUBLIC_COOKIE_DOMAIN ??
    "compazplay.com"
  )
    .trim()
    .toLowerCase()
    .replace(/^\.+/, "");

  if (!configuredRoot) return false;

  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return host === configuredRoot || host.endsWith(`.${configuredRoot}`);
  } catch {
    return false;
  }
}

/**
 * Open Redirect 방지를 위해 내부 상대 경로 또는 신뢰된 https://*.compazplay.com URL만 허용합니다.
 */
export function sanitizeRedirectPath(
  input: string | null | undefined,
  fallback = "/",
  trustedRootDomain?: string
): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  if (isTrustedPortalSubdomainUrl(trimmed, trustedRootDomain)) {
    return trimmed;
  }
  return fallback;
}

/**
 * 인증 완료 후 이동할 최종 절대 URL을 안전하게 조합합니다.
 */
export function resolvePostAuthRedirectUrl(
  input: string | null | undefined,
  origin: string,
  fallback = "/",
  trustedRootDomain?: string
): string {
  const safe = sanitizeRedirectPath(input, fallback, trustedRootDomain);
  if (safe.startsWith("https://")) {
    return safe;
  }
  return `${origin}${safe}`;
}

/**
 * 외부 이동 대상 URL이 안전한 HTTP(S) 스킴인지 검증합니다.
 */
export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export type SupportedOAuthProvider = "google" | "github";

export function parseOAuthProviders(raw: string | undefined): SupportedOAuthProvider[] {
  if (!raw || !raw.trim()) return ["google"];
  const allowed: SupportedOAuthProvider[] = ["google", "github"];
  return raw
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter((item): item is SupportedOAuthProvider =>
      (allowed as string[]).includes(item)
    );
}

/**
 * NEXT_PUBLIC_SITE_URL이 프로토콜 없이 입력되거나 잘못된 형식이어도
 * Next.js metadataBase 빌드가 실패하지 않도록 안전하게 URL 객체로 정규화합니다.
 */
export function resolveMetadataBase(
  rawUrl: string | undefined,
  fallback = "https://compazplay.com"
): URL {
  const cleaned = rawUrl?.trim().replace(/^["']|["']$/g, "");
  if (!cleaned) return new URL(fallback);

  const withProtocol = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    return new URL(withProtocol);
  } catch {
    return new URL(fallback);
  }
}

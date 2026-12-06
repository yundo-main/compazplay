export const DEFAULT_SUPABASE_URL = "https://sqyamqlvrhignebhtazb.supabase.co";
export const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_50UNM65oui_kMlOopjMjew_2zgVxRu-";
export const DEFAULT_PORTAL_URL = "https://www.compazplay.com";
export const DEFAULT_SHARED_COOKIE_DOMAIN = ".compazplay.com";

export type SiteCategory = "course" | "lab" | "docs" | "tool";
export type SiteVisibility = "public" | "authenticated" | "restricted";
export type SiteAuthMode = "link" | "supabase_sso";

export interface PortalSite {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  url: string;
  category: SiteCategory;
  badge: string | null;
  visibility: SiteVisibility;
  auth_mode: SiteAuthMode;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export const BUILTIN_SSO_SITES: PortalSite[] = [
  {
    id: "builtin-ping9-edu",
    slug: "ping9-edu",
    title: "Ping9 Edu · 남극 기지",
    description:
      "통합 회원 계정으로 연결되는 남극 기지 네트워크 실습 교육 사이트입니다. 실습, 클래스 참여, 리더보드와 학습 콘텐츠를 이용하세요.",
    url: "https://ping9.compazplay.com",
    category: "course",
    badge: "MAIN",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 10,
    is_active: true,
  },
  {
    id: "builtin-linux",
    slug: "linux",
    title: "리눅스 쉘 실습 랩 · 쉘리아 대륙",
    description:
      "브라우저 가상 터미널과 프로세스·권한·네트워크 상태 시각화 시뮬레이터로 리눅스 실전을 익히는 실습 랩입니다.",
    url: "https://linux.compazplay.com",
    category: "lab",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 20,
    is_active: true,
  },
  {
    id: "builtin-sw",
    slug: "sw",
    title: "SW 공학 아카데미 · 청사진 군도",
    description:
      "요구사항 정의(BRD·SRS), SDLC 개발 방법론, UML 2.5 다이어그램 설계를 인터랙티브하게 학습하는 SW 공학 가이드입니다.",
    url: "https://sw.compazplay.com",
    category: "docs",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 30,
    is_active: true,
  },
  {
    id: "builtin-data",
    slug: "data",
    title: "데이터 분석 아카데미 · 메트리카 평원",
    description:
      "EDA, 통계 기반 정제, 가설검정·A/B 테스트, 회귀 모델 구축, 의사결정 대시보드까지 전략 대화형으로 익히는 데이터 분석 아카데미입니다.",
    url: "https://data.compazplay.com",
    category: "course",
    badge: null,
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 40,
    is_active: true,
  },
];

export const LEGACY_SITE_HOST_REDIRECTS: Record<string, string> = {
  "ping9-edu.vercel.app": "ping9.compazplay.com",
};

/**
 * 이전 Vercel 임시 도메인(예: ping9-edu.vercel.app)이 DB에 남아 있더라도
 * 현재 운영 커스텀 도메인(ping9.compazplay.com)으로 자동 정규화합니다.
 */
export function normalizePortalSiteUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const replacementHost = LEGACY_SITE_HOST_REDIRECTS[parsed.hostname.toLowerCase()];
    if (!replacementHost) return rawUrl;
    parsed.protocol = "https:";
    parsed.hostname = replacementHost;
    parsed.port = "";
    const normalized = parsed.toString();
    return rawUrl.endsWith("/") ? normalized : normalized.replace(/\/$/, "");
  } catch {
    return rawUrl;
  }
}

function extractHostKey(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function normalizePortalSiteTitle(slug: string, normalizedUrl: string, rawTitle: string): string {
  const title = rawTitle.trim();
  const isPing9 =
    slug.toLowerCase() === "ping9-edu" || extractHostKey(normalizedUrl) === "ping9.compazplay.com";
  if (isPing9 && title.length > 0 && !title.includes("남극")) {
    return `${title} · 남극 기지`;
  }
  return title;
}

/**
 * DB에 등록된 사이트와 코드 내장 SSO 사이트(ping9, linux, sw)를 합쳐 중복 없이 반환합니다.
 * DB에 같은 slug나 호스트가 이미 있으면 DB 설정을 우선하되, 이전 임시 도메인은 자동 정규화합니다.
 */
export function mergePortalSites(dbSites: PortalSite[]): PortalSite[] {
  const seenSlugs = new Set<string>();
  const seenHosts = new Set<string>();
  const merged: PortalSite[] = [];

  for (const site of dbSites) {
    const normalizedUrl = normalizePortalSiteUrl(site.url);
    const normalizedSite: PortalSite = {
      ...site,
      title: normalizePortalSiteTitle(site.slug, normalizedUrl, site.title),
      url: normalizedUrl,
    };
    seenSlugs.add(normalizedSite.slug.toLowerCase());
    seenHosts.add(extractHostKey(normalizedSite.url));
    merged.push(normalizedSite);
  }

  for (const builtin of BUILTIN_SSO_SITES) {
    const slugKey = builtin.slug.toLowerCase();
    const hostKey = extractHostKey(builtin.url);
    if (seenSlugs.has(slugKey) || seenHosts.has(hostKey)) {
      continue;
    }
    seenSlugs.add(slugKey);
    seenHosts.add(hostKey);
    merged.push(builtin);
  }

  return merged.sort((a, b) => a.sort_order - b.sort_order);
}

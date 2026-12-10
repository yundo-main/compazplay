import {
  BUILTIN_SSO_SITES as REGISTRY_BUILTIN_SSO_SITES,
  mergePortalSites as mergeRegistryPortalSites,
  normalizePortalSiteUrl,
  type PortalSite,
  type SiteAuthMode,
  type SiteCategory,
  type SiteVisibility,
} from "@compazplay/registry";

const EXTRA_PORTAL_SSO_SITES: PortalSite[] = [
  {
    id: "builtin-hyperia",
    slug: "hyperia",
    title: "프론트엔드 아카데미 · 히페리아 대륙",
    description:
      "시맨틱 HTML, 반응형 CSS(Flexbox·Grid), 모던 JavaScript와 DOM·비동기 통신까지 전략 대화형으로 익히는 웹 표준 아카데미입니다.",
    url: "https://www.compazplay.com/hyperia",
    category: "course",
    badge: "Web",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 45,
    is_active: true,
  },
  {
    id: "builtin-ml",
    slug: "ml",
    title: "머신러닝 아카데미 · 그라디엔트 고원",
    description:
      "회귀·분류 모델, 경사 하강법, 교차 검증, 피처 엔지니어링과 앙상블 튜닝까지 전략 대화형으로 익히는 머신러닝 아카데미입니다.",
    url: "https://www.compazplay.com/ml",
    category: "course",
    badge: "ML",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
    sort_order: 50,
    is_active: true,
  },
];

function extractPortalEndpointKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const cleanPath = parsed.pathname.replace(/\/+$/, "").toLowerCase();
    return `${parsed.hostname.toLowerCase()}${cleanPath}`;
  } catch {
    return rawUrl.trim().toLowerCase().replace(/\/+$/, "");
  }
}

export const BUILTIN_SSO_SITES: PortalSite[] = [
  ...REGISTRY_BUILTIN_SSO_SITES,
  ...EXTRA_PORTAL_SSO_SITES.filter(
    (extra) =>
      !REGISTRY_BUILTIN_SSO_SITES.some(
        (base) =>
          base.slug.toLowerCase() === extra.slug.toLowerCase() ||
          extractPortalEndpointKey(base.url) === extractPortalEndpointKey(extra.url),
      ),
  ),
];

export function mergePortalSites(dbSites: PortalSite[]): PortalSite[] {
  const baseMerged = mergeRegistryPortalSites(dbSites);
  const seenSlugs = new Set(baseMerged.map((s) => s.slug.toLowerCase()));
  const seenEndpoints = new Set(baseMerged.map((s) => extractPortalEndpointKey(s.url)));
  const merged = [...baseMerged];

  for (const extra of EXTRA_PORTAL_SSO_SITES) {
    const slugKey = extra.slug.toLowerCase();
    const endpointKey = extractPortalEndpointKey(extra.url);
    if (seenSlugs.has(slugKey) || seenEndpoints.has(endpointKey)) {
      continue;
    }
    seenSlugs.add(slugKey);
    seenEndpoints.add(endpointKey);
    merged.push(extra);
  }

  return merged.sort((a, b) => a.sort_order - b.sort_order);
}

export {
  normalizePortalSiteUrl,
  type PortalSite,
  type SiteAuthMode,
  type SiteCategory,
  type SiteVisibility,
};

export interface PortalAccessLog {
  id: number;
  user_id: string | null;
  site_id: string;
  accessed_at: string;
  portal_sites?: {
    title: string;
    slug: string;
  } | null;
}

export const CATEGORY_LABELS: Record<SiteCategory, string> = {
  course: "정규 과정",
  lab: "실습 랩",
  docs: "문서·가이드",
  tool: "학습 도구",
};

export const VISIBILITY_LABELS: Record<SiteVisibility, string> = {
  public: "전체 공개",
  authenticated: "전체 회원",
  restricted: "기수 전용",
};

export const AUTH_MODE_LABELS: Record<SiteAuthMode, string> = {
  supabase_sso: "컴파즈 세계 내부",
  link: "외부 링크",
};

/**
 * Supabase 환경변수 연결 전 초안 미리보기용 기본 사이트 데이터.
 */
export const DRAFT_PORTAL_SITES: PortalSite[] = [
  ...BUILTIN_SSO_SITES,
  {
    id: "draft-ai-sec",
    slug: "groom-ai-sec",
    title: "AI 네이티브 보안 엔지니어",
    description:
      "위협 모델링, RAG/LLM 보안, 레드팀 자동화, 가드레일 운영을 다루는 과정 사이트입니다.",
    url: "https://ai-sec.yundo.kr",
    category: "course",
    badge: "준비 중",
    visibility: "restricted",
    auth_mode: "supabase_sso",
    sort_order: 40,
    is_active: false,
  },
];

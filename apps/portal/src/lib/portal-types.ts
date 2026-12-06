import {
  BUILTIN_SSO_SITES,
  mergePortalSites,
  normalizePortalSiteUrl,
  type PortalSite,
  type SiteAuthMode,
  type SiteCategory,
  type SiteVisibility,
} from "@compazplay/registry";

export {
  BUILTIN_SSO_SITES,
  mergePortalSites,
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
  supabase_sso: "SSO 통합 로그인",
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

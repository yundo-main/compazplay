export const CMS_CONTENT_TYPES = [
  "slg_stage",
  "deep_guide",
  "practice_quest",
  "realm_briefing",
] as const;

export type CmsContentType = (typeof CMS_CONTENT_TYPES)[number];

export const CMS_CONTENT_STATUSES = [
  "draft",
  "published",
  "archived",
] as const;

export type CmsContentStatus = (typeof CMS_CONTENT_STATUSES)[number];

export interface CmsContentItem {
  readonly id: string;
  readonly realm_key: string;
  readonly unit_key: string;
  readonly content_type: CmsContentType;
  readonly title: string;
  readonly summary: string | null;
  readonly status: CmsContentStatus;
  readonly draft_payload: Record<string, unknown>;
  readonly published_payload: Record<string, unknown> | null;
  readonly published_version: number;
  readonly sort_order: number;
  readonly updated_by: string | null;
  readonly published_by: string | null;
  readonly published_at: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface CmsContentRevision {
  readonly id: string;
  readonly item_id: string;
  readonly version: number;
  readonly payload: Record<string, unknown>;
  readonly change_note: string | null;
  readonly created_by: string | null;
  readonly created_at: string;
}

export interface CmsOverviewStats {
  readonly total: number;
  readonly draft: number;
  readonly published: number;
  readonly archived: number;
  readonly byType: Record<CmsContentType, number>;
  readonly byRealm: Record<string, number>;
}

export interface CmsOverviewResult {
  readonly items: CmsContentItem[];
  readonly migrationReady: boolean;
  readonly stats: CmsOverviewStats;
}

export interface PublishedRealmContentItem {
  readonly id: string;
  readonly realm_key: string;
  readonly unit_key: string;
  readonly content_type: CmsContentType;
  readonly title: string;
  readonly summary: string | null;
  readonly published_payload: Record<string, unknown>;
  readonly published_version: number;
  readonly sort_order: number;
  readonly published_at: string | null;
  readonly updated_at: string;
}

export type PublishedRealmContentMap = Record<string, PublishedRealmContentItem>;

export interface PublishedRealmContentsResult {
  readonly realmKey: string;
  readonly items: PublishedRealmContentItem[];
  readonly byKey: PublishedRealmContentMap;
  readonly migrationReady: boolean;
}

export interface UpsertCmsDraftInput {
  readonly id?: string;
  readonly realm_key: string;
  readonly unit_key: string;
  readonly content_type: CmsContentType;
  readonly title: string;
  readonly summary?: string | null;
  readonly draft_payload: Record<string, unknown>;
  readonly sort_order?: number;
  readonly status?: CmsContentStatus;
}

export interface CmsContentTypeMeta {
  readonly type: CmsContentType;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly unitKeyPlaceholder: string;
}

export const CMS_CONTENT_TYPE_META: Record<CmsContentType, CmsContentTypeMeta> = {
  slg_stage: {
    type: "slg_stage",
    label: "SLG 시나리오 스테이지",
    shortLabel: "SLG 스테이지",
    description: "거점 대화, 의사결정 선택지, 4대 지표 변화량 및 멘토 반응 데이터를 관리합니다.",
    unitKeyPlaceholder: "예: stage-01",
  },
  deep_guide: {
    type: "deep_guide",
    label: "심화 가이드 도감",
    shortLabel: "심화 도감",
    description: "챕터별 Markdown 심화 해설, 코드 예시, 핵심 전법 요약 카드를 관리합니다.",
    unitKeyPlaceholder: "예: guide-01",
  },
  practice_quest: {
    type: "practice_quest",
    label: "실습 퀘스트 · 퀴즈",
    shortLabel: "실습 퀘스트",
    description: "Python·SQL·터미널 실습 지시문, 시작 코드, 모범 답안 및 3단계 힌트를 관리합니다.",
    unitKeyPlaceholder: "예: quest-01",
  },
  realm_briefing: {
    type: "realm_briefing",
    label: "행성 · 대륙 브리핑",
    shortLabel: "권역 브리핑",
    description: "행성·대륙 입항 안내, 길드장 대사, 마스코트 팁 등 세계관 브리핑을 관리합니다.",
    unitKeyPlaceholder: "예: briefing-intro",
  },
};

export const CMS_CONTENT_STATUS_LABELS: Record<CmsContentStatus, string> = {
  draft: "초안",
  published: "배포됨",
  archived: "보관됨",
};

export function isCmsContentType(value: unknown): value is CmsContentType {
  return typeof value === "string" && (CMS_CONTENT_TYPES as readonly string[]).includes(value);
}

export function isCmsContentStatus(value: unknown): value is CmsContentStatus {
  return typeof value === "string" && (CMS_CONTENT_STATUSES as readonly string[]).includes(value);
}

export function getDefaultPayloadForType(type: CmsContentType): Record<string, unknown> {
  switch (type) {
    case "slg_stage":
      return {
        territoryId: "stage-01",
        coords: { x: 50, y: 50 },
        mentorId: "doke",
        deliverable: "핵심 산출물 명세서",
        tacticIds: [],
        steps: [
          {
            type: "dialogue",
            speaker: "멘토",
            text: "새 거점에 도착했습니다. 현황을 먼저 파악해 봅시다.",
          },
          {
            type: "decision",
            prompt: "첫 번째 전략 판단을 선택하세요.",
            choices: [
              {
                id: "choice-a",
                label: "표준 절차를 따라 검증 후 진행",
                quality: "optimal",
                delta: { schedule: 5, budget: 5, quality: 10, scope: 5 },
                xp: 40,
                reaction: "균형 잡힌 판단입니다. 품질과 신뢰도가 함께 상승했습니다.",
              },
              {
                id: "choice-b",
                label: "검증을 생략하고 즉시 투입",
                quality: "risky",
                delta: { schedule: 10, budget: 0, quality: -12, scope: 0 },
                xp: 15,
                reaction: "속도는 빨랐으나 결함 위험이 커졌습니다.",
              },
            ],
          },
        ],
      };

    case "deep_guide":
      return {
        badge: "CORE",
        subtitle: "핵심 개념과 실전 적용 기준 정리",
        readingMinutes: 8,
        body_markdown:
          "## 개요\n\n이 심화 도감에서는 현재 거점의 핵심 원리와 실전 명령 패턴을 정리합니다.\n\n```bash\n# 예시 명령을 입력하세요\n```\n",
        relatedUnitKeys: [],
        tacticsCodex: [
          {
            id: "tactic-01",
            title: "기본 원칙",
            summary: "작은 단위로 검증하고 기록을 남깁니다.",
          },
        ],
      };

    case "practice_quest":
      return {
        questMode: "python_code",
        instruction: "문제 지시문을 입력하세요.",
        starterCode: "# 여기에 코드를 작성하세요\n",
        solutionCode: "print('CompaZ')\n",
        expectedOutput: "CompaZ",
        hints: [
          "1단계 힌트: 출력 함수를 떠올려 보세요.",
          "2단계 힌트: 문자열은 작은따옴표 또는 큰따옴표로 감쌉니다.",
          "3단계 힌트: print('CompaZ') 형태로 작성하세요.",
        ],
        xpReward: 50,
      };

    case "realm_briefing":
      return {
        planetId: "earth",
        mentorId: "orion",
        quote: "방향을 잃지 않는 항해사는 언제나 나침반을 먼저 확인합니다.",
        bio: "권역 담당 길드장 소개 문구를 입력하세요.",
        arrivalBriefing: "이 대륙에 도착한 탐험가를 위한 입항 브리핑 문구입니다.",
        onboardingDialogues: [
          {
            speaker: "안내자",
            text: "첫 탐사를 시작하기 전에 항해 지도를 확인해 주세요.",
          },
        ],
        mascotTips: [
          "막히는 구간이 있다면 성좌의 틈 쉘터에서 3단계 힌트를 확인할 수 있습니다.",
        ],
      };
  }
}

const FORBIDDEN_OBJECT_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function deepSanitizeValue(value: unknown, depth: number): unknown {
  if (depth > 16) {
    throw new Error("페이로드 중첩 깊이가 허용 한도(16)를 초과했습니다.");
  }
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error("유효하지 않은 숫자 값(NaN/Infinity)은 허용되지 않습니다.");
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => deepSanitizeValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_OBJECT_KEYS.has(k)) continue;
      if (v === undefined) continue;
      out[k] = deepSanitizeValue(v, depth + 1);
    }
    return out;
  }
  throw new Error(`지원하지 않는 JSON 값 형식입니다: ${typeof value}`);
}

export type SanitizePayloadResult =
  | { readonly ok: true; readonly payload: Record<string, unknown> }
  | { readonly ok: false; readonly error: string };

export function sanitizeCmsPayload(
  type: CmsContentType,
  raw: unknown,
): SanitizePayloadResult {
  if (!isCmsContentType(type)) {
    return { ok: false, error: `지원하지 않는 콘텐츠 유형입니다: ${String(type)}` };
  }
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, error: "콘텐츠 페이로드는 JSON 객체 형태여야 합니다." };
  }

  let sanitized: Record<string, unknown>;
  try {
    sanitized = deepSanitizeValue(raw, 0) as Record<string, unknown>;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "페이로드 정제 중 오류가 발생했습니다.",
    };
  }

  if (type === "slg_stage" && "steps" in sanitized && !Array.isArray(sanitized.steps)) {
    return { ok: false, error: "slg_stage의 steps 필드는 배열이어야 합니다." };
  }
  if (
    type === "deep_guide" &&
    "body_markdown" in sanitized &&
    typeof sanitized.body_markdown !== "string"
  ) {
    return { ok: false, error: "deep_guide의 body_markdown 필드는 문자열이어야 합니다." };
  }
  if (
    type === "practice_quest" &&
    "hints" in sanitized &&
    !Array.isArray(sanitized.hints)
  ) {
    return { ok: false, error: "practice_quest의 hints 필드는 배열이어야 합니다." };
  }
  if (
    type === "realm_briefing" &&
    "onboardingDialogues" in sanitized &&
    !Array.isArray(sanitized.onboardingDialogues)
  ) {
    return { ok: false, error: "realm_briefing의 onboardingDialogues 필드는 배열이어야 합니다." };
  }

  return { ok: true, payload: sanitized };
}

export function computeCmsOverviewStats(
  items: readonly CmsContentItem[],
): CmsOverviewStats {
  let draft = 0;
  let published = 0;
  let archived = 0;

  const byType: Record<CmsContentType, number> = {
    slg_stage: 0,
    deep_guide: 0,
    practice_quest: 0,
    realm_briefing: 0,
  };
  const byRealm: Record<string, number> = {};

  for (const item of items) {
    if (item.status === "draft") draft += 1;
    else if (item.status === "published") published += 1;
    else if (item.status === "archived") archived += 1;

    if (isCmsContentType(item.content_type)) {
      byType[item.content_type] += 1;
    }
    byRealm[item.realm_key] = (byRealm[item.realm_key] ?? 0) + 1;
  }

  return {
    total: items.length,
    draft,
    published,
    archived,
    byType,
    byRealm,
  };
}

export function makePublishedContentKey(
  contentType: CmsContentType,
  unitKey: string,
): string {
  return `${contentType}:${unitKey}`;
}

export function toPublishedRealmContentMap(
  items: readonly PublishedRealmContentItem[],
): PublishedRealmContentMap {
  const map: PublishedRealmContentMap = {};
  for (const item of items) {
    map[makePublishedContentKey(item.content_type, item.unit_key)] = item;
  }
  return map;
}

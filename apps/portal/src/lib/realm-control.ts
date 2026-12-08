import {
  EXPLORER_REALMS,
  REALM_ORDER,
  REALM_REGION_BY_KEY,
  type RealmRegionId,
} from "./explorer-world.ts";
import {
  NEARFIELD_SPOTS,
  PYTHONIA_MISSIONS,
  type NearfieldSpot,
  type PythoniaMission,
  type PythonMissionId,
} from "./nearfield-expedition.ts";

export type RealmControlStatus = "open" | "beta" | "locked" | "coming_soon" | "hidden";
export type RealmAccessPolicy = "all" | "approved" | "class_only" | "admin_only";
export type RealmUnitType = "spot" | "chapter" | "mission" | "quiz" | "guide";
export type UnitAccessPolicy = "inherit" | "all" | "class_only" | "hidden";

export const REALM_STATUS_LABELS: Record<RealmControlStatus, string> = {
  open: "운영 중",
  beta: "베타 개방",
  locked: "잠금",
  coming_soon: "오픈 예정",
  hidden: "숨김",
};

export const REALM_ACCESS_LABELS: Record<RealmAccessPolicy, string> = {
  all: "전체 로그인 회원",
  approved: "승인 학생 이상",
  class_only: "지정 반 전용",
  admin_only: "총괄 관리자 전용",
};

export const UNIT_ACCESS_LABELS: Record<UnitAccessPolicy, string> = {
  inherit: "권역 정책 따름",
  all: "전체 공개",
  class_only: "지정 반 전용",
  hidden: "숨김",
};

export interface ControlledRealmMeta {
  readonly realmKey: string;
  readonly name: string;
  readonly englishName: string;
  readonly subject: string;
  readonly regionId: RealmRegionId | "hub";
  readonly defaultStatus: RealmControlStatus;
  readonly defaultDirectUrl?: string;
}

export interface RealmConfigRow {
  readonly realm_key: string;
  readonly status: RealmControlStatus;
  readonly access_policy: RealmAccessPolicy;
  readonly display_name: string | null;
  readonly subtitle: string | null;
  readonly notice_banner: string | null;
  readonly direct_site_url: string | null;
  readonly open_at: string | null;
  readonly close_at: string | null;
  readonly sort_order: number;
  readonly effective_accessible?: boolean;
}

export interface RealmUnitRow {
  readonly id?: string;
  readonly realm_key: string;
  readonly unit_key: string;
  readonly unit_type: RealmUnitType;
  readonly title: string;
  readonly summary: string | null;
  readonly sort_order: number;
  readonly is_visible: boolean;
  readonly access_policy: UnitAccessPolicy;
  readonly payload: Record<string, unknown>;
  readonly effective_visible?: boolean;
}

export interface EffectiveRealmManifest {
  readonly is_admin: boolean;
  readonly realms: readonly RealmConfigRow[];
  readonly units: readonly RealmUnitRow[];
}

export interface DefaultRealmUnitSeed {
  readonly realmKey: string;
  readonly unitKey: string;
  readonly unitType: RealmUnitType;
  readonly title: string;
  readonly summary: string;
  readonly sortOrder: number;
  readonly payload?: Record<string, unknown>;
}

const HUB_REALMS: readonly ControlledRealmMeta[] = [
  {
    realmKey: "nearfield",
    name: "근교 답사 (피토니아 공방 포함)",
    englishName: "Nearfield Expedition",
    subject: "도보 입문 5대 거점 · 터미널 · Python 3 실습",
    regionId: "hub",
    defaultStatus: "open",
    defaultDirectUrl: "/expedition/nearfield",
  },
  {
    realmKey: "shelter",
    name: "컴파즈 쉘터",
    englishName: "CompaZ Shelter",
    subject: "성좌의 틈 · 힌트 안내 · 학습 재정비",
    regionId: "hub",
    defaultStatus: "open",
    defaultDirectUrl: "/shelter",
  },
];

export const CONTROLLED_REALMS: readonly ControlledRealmMeta[] = [
  ...HUB_REALMS,
  ...REALM_ORDER.map((key) => {
    const realm = EXPLORER_REALMS[key];
    return {
      realmKey: realm.key,
      name: realm.name,
      englishName: realm.englishName,
      subject: realm.subject,
      regionId: REALM_REGION_BY_KEY[realm.key],
      defaultStatus: realm.directSiteUrl ? ("open" as const) : ("coming_soon" as const),
      defaultDirectUrl: realm.directSiteUrl,
    };
  }),
];

export const DEFAULT_REALM_UNITS: Record<string, readonly DefaultRealmUnitSeed[]> = {
  nearfield: [
    ...NEARFIELD_SPOTS.map((spot) => ({
      realmKey: "nearfield",
      unitKey: `spot:${spot.id}`,
      unitType: "spot" as const,
      title: spot.name,
      summary: spot.headline,
      sortOrder: spot.order,
      payload: {
        spotId: spot.id,
        rewardBadge: spot.rewardBadge,
      },
    })),
    ...PYTHONIA_MISSIONS.map((mission) => ({
      realmKey: "nearfield",
      unitKey: `pythonia:${mission.id}`,
      unitType: "mission" as const,
      title: mission.title,
      summary: mission.instruction,
      sortOrder: 100 + mission.order,
      payload: {
        missionId: mission.id,
        shortLabel: mission.shortLabel,
        instruction: mission.instruction,
        hint: mission.hint,
        starterCode: mission.starterCode,
        solutionCode: mission.solutionCode,
        expectedOutput: mission.expectedOutput,
      },
    })),
  ],
  linux: [
    { realmKey: "linux", unitKey: "ch1", unitType: "chapter", title: "CH 01 · 리눅스 입문 & 터미널 기초", summary: "whoami, hostname, uname, man, history", sortOrder: 1 },
    { realmKey: "linux", unitKey: "ch2", unitType: "chapter", title: "CH 02 · 파일시스템 구조 & 디렉토리 탐색", summary: "pwd, cd, ls -la, tree", sortOrder: 2 },
    { realmKey: "linux", unitKey: "ch3", unitType: "chapter", title: "CH 03 · 파일 & 디렉토리 조작 마스터", summary: "mkdir, touch, cp, mv, rm, ln -s", sortOrder: 3 },
    { realmKey: "linux", unitKey: "ch4", unitType: "chapter", title: "CH 04 · 파일 조회 & 텍스트 처리 기초", summary: "head, tail, wc, sort, uniq, cut, diff", sortOrder: 4 },
    { realmKey: "linux", unitKey: "ch5", unitType: "chapter", title: "CH 05 · 검색의 기술 — grep & find", summary: "grep, find, which, file", sortOrder: 5 },
    { realmKey: "linux", unitKey: "ch6", unitType: "chapter", title: "CH 06 · 수로 운하 (리다이렉션 & 파이프)", summary: ">, >>, |, tee, xargs", sortOrder: 6 },
    { realmKey: "linux", unitKey: "ch7", unitType: "chapter", title: "CH 07 · 인장 성채 (사용자 & 권한 관리)", summary: "chmod, chown, sudo, id", sortOrder: 7 },
    { realmKey: "linux", unitKey: "ch8", unitType: "chapter", title: "CH 08 · 시계탑 기관실 (프로세스 & 서비스)", summary: "ps, top, kill, jobs, systemctl", sortOrder: 8 },
    { realmKey: "linux", unitKey: "ch9", unitType: "chapter", title: "CH 09 · 보급 창고 (아카이브 & 패키지)", summary: "tar, gzip, apt, df, du", sortOrder: 9 },
    { realmKey: "linux", unitKey: "ch10", unitType: "chapter", title: "CH 10 · 원격 교신탑 (네트워크 & SSH)", summary: "ip, ss, curl, ssh, scp", sortOrder: 10 },
  ],
  sweng: [
    { realmKey: "sweng", unitKey: "citadel", unitType: "chapter", title: "청사진 본성 · SW 공학 4대 균형", summary: "일정·비용·품질·범위 의사결정", sortOrder: 1 },
    { realmKey: "sweng", unitKey: "req-harbor", unitType: "chapter", title: "요구사항 항구 · FR·NFR 정량 명세", summary: "SRS·변경 통제(CCB)·RTM", sortOrder: 2 },
    { realmKey: "sweng", unitKey: "sdlc-shipyard", unitType: "chapter", title: "공정의 조선소 · 애자일 스크럼 & SDLC", summary: "폭포수 vs 애자일 · MoSCoW", sortOrder: 3 },
    { realmKey: "sweng", unitKey: "uml-observatory", unitType: "chapter", title: "제도의 천문대 · UML 2.5 모델링", summary: "시퀀스·클래스·합성(Composition)", sortOrder: 4 },
    { realmKey: "sweng", unitKey: "pattern-arch", unitType: "chapter", title: "패턴의 성채 · 디자인 패턴 & SOLID", summary: "전략 패턴·OCP·의존성 역전", sortOrder: 5 },
    { realmKey: "sweng", unitKey: "qa-lighthouse", unitType: "chapter", title: "검증의 등대 요새 · 테스트 피라미드", summary: "단위·통합·E2E 및 카나리 배포", sortOrder: 6 },
  ],
  data: [
    { realmKey: "data", unitKey: "intro-outpost", unitType: "chapter", title: "측량 본부 · 데이터 분석 입문 & Python", summary: "가상환경·Python 기초·Pandas 구조", sortOrder: 1 },
    { realmKey: "data", unitKey: "eda-basin", unitType: "chapter", title: "EDA 분지 · 탐색적 데이터 분석", summary: "NumPy·분포·상관관계 탐색", sortOrder: 2 },
    { realmKey: "data", unitKey: "cleaning-foundry", unitType: "chapter", title: "정제 공방 · 결측치 & 이상치 처리", summary: "IQR·Z-score·결측 보간", sortOrder: 3 },
    { realmKey: "data", unitKey: "hypothesis-court", unitType: "chapter", title: "가설 심판소 · 통계적 가설검정", summary: "t-test·p-value·A/B 테스트", sortOrder: 4 },
    { realmKey: "data", unitKey: "regression-tower", unitType: "chapter", title: "회귀 관측탑 · 회귀분석 & 예측", summary: "선형·다중 회귀·R²·RMSE", sortOrder: 5 },
    { realmKey: "data", unitKey: "dashboard-citadel", unitType: "chapter", title: "대시보드 총사령부 · KPI 시각화", summary: "지표 설계·의사결정 리포트", sortOrder: 6 },
  ],
};

export function getControlledRealmMeta(realmKey: string): ControlledRealmMeta | undefined {
  return CONTROLLED_REALMS.find((r) => r.realmKey === realmKey);
}

export interface NearfieldEffectiveContent {
  readonly accessible: boolean;
  readonly noticeBanner: string | null;
  readonly spots: readonly NearfieldSpot[];
  readonly pythonMissions: readonly PythoniaMission[];
}

/**
 * DB 매니페스트 오버라이드를 기본 근교 답사 거점·Python 미션에 무중단 병합한다.
 */
export function resolveNearfieldContent(
  manifest: EffectiveRealmManifest | null,
): NearfieldEffectiveContent {
  if (!manifest) {
    return {
      accessible: true,
      noticeBanner: null,
      spots: NEARFIELD_SPOTS,
      pythonMissions: PYTHONIA_MISSIONS,
    };
  }

  const nearfieldConfig = manifest.realms.find((r) => r.realm_key === "nearfield");
  const accessible =
    nearfieldConfig === undefined
      ? true
      : nearfieldConfig.effective_accessible ??
        (nearfieldConfig.status === "open" || nearfieldConfig.status === "beta");
  const noticeBanner = nearfieldConfig?.notice_banner ?? null;

  const units = manifest.units.filter((u) => u.realm_key === "nearfield");
  const unitByKey = new Map(units.map((u) => [u.unit_key, u]));

  const spots = NEARFIELD_SPOTS.filter((spot) => {
    const override = unitByKey.get(`spot:${spot.id}`);
    if (!override) return true;
    return override.effective_visible ?? override.is_visible;
  }).map((spot, idx) => {
    const override = unitByKey.get(`spot:${spot.id}`);
    return {
      ...spot,
      order: idx + 1,
      name: override?.title || spot.name,
      headline: override?.summary || spot.headline,
    };
  });

  const missionMap = new Map<string, PythoniaMission>();
  for (const m of PYTHONIA_MISSIONS) {
    const override = unitByKey.get(`pythonia:${m.id}`);
    if (override && !(override.effective_visible ?? override.is_visible)) {
      continue;
    }
    const payload = override?.payload ?? {};
    missionMap.set(m.id, {
      id: m.id,
      order: override?.sort_order ?? m.order,
      shortLabel: typeof payload.shortLabel === "string" && payload.shortLabel ? payload.shortLabel : m.shortLabel,
      title: override?.title || m.title,
      instruction:
        typeof payload.instruction === "string" && payload.instruction
          ? payload.instruction
          : override?.summary || m.instruction,
      hint: typeof payload.hint === "string" && payload.hint ? payload.hint : m.hint,
      starterCode:
        typeof payload.starterCode === "string" && payload.starterCode
          ? payload.starterCode
          : m.starterCode,
      solutionCode:
        typeof payload.solutionCode === "string" && payload.solutionCode
          ? payload.solutionCode
          : m.solutionCode,
      expectedOutput:
        typeof payload.expectedOutput === "string" && payload.expectedOutput
          ? payload.expectedOutput
          : m.expectedOutput,
    });
  }

  // Add any custom admin-authored Python missions (unit_key starting with pythonia:)
  for (const u of units) {
    if (u.unit_type !== "mission" || !u.unit_key.startsWith("pythonia:")) continue;
    if (!(u.effective_visible ?? u.is_visible)) continue;
    const rawId = u.unit_key.slice("pythonia:".length);
    if (missionMap.has(rawId)) continue;
    const payload = u.payload ?? {};
    missionMap.set(rawId, {
      id: rawId as PythonMissionId,
      order: u.sort_order,
      shortLabel:
        typeof payload.shortLabel === "string" && payload.shortLabel
          ? payload.shortLabel
          : u.title.slice(0, 10),
      title: u.title,
      instruction:
        typeof payload.instruction === "string" && payload.instruction
          ? payload.instruction
          : u.summary ?? "",
      hint: typeof payload.hint === "string" ? payload.hint : "",
      starterCode: typeof payload.starterCode === "string" ? payload.starterCode : "# 코드를 작성해 보세요\n",
      solutionCode: typeof payload.solutionCode === "string" ? payload.solutionCode : "",
      expectedOutput: typeof payload.expectedOutput === "string" ? payload.expectedOutput : "",
    });
  }

  const pythonMissions = [...missionMap.values()]
    .sort((a, b) => a.order - b.order)
    .map((m, i) => ({ ...m, order: i + 1 }));

  return {
    accessible,
    noticeBanner,
    spots: spots.length > 0 ? spots : NEARFIELD_SPOTS,
    pythonMissions,
  };
}

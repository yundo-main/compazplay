import type {
  PortalRoadmap,
  PortalRoadmapStep,
  StudentRoadmapBundle,
} from "./roadmap-types.ts";
import { calculateRoadmapStats, mergeRoadmapSteps } from "./roadmap-utils.ts";

export type RealmKey =
  | "git"
  | "network"
  | "linux"
  | "crypto"
  | "virtualization"
  | "docker"
  | "kubernetes"
  | "cloud"
  | "hyperia"
  | "componenta"
  | "sweng"
  | "cicd"
  | "serva"
  | "data"
  | "ml"
  | "agent";
export type LegacyRealmKey = RealmKey | "python" | "sql";
export type RealmRegionId = "all" | "secura" | "hexaris" | "asciia" | "boolia" | "logica" | "langlia";
export type RealmRing = "inner" | "outer";
export type RealmVisibilityState = "assigned" | "completed" | "gated" | "shrouded";

export type CertificationTier = "milestone_stamp" | "stage_verified" | "offline_official";

export interface PortalCertification {
  id: string;
  user_id: string;
  roadmap_id: string | null;
  realm_key: LegacyRealmKey;
  cert_tier: Exclude<CertificationTier, "milestone_stamp">;
  title: string;
  serial_code: string | null;
  capstone_title: string | null;
  capstone_url: string | null;
  evaluator_name: string | null;
  evaluation_venue: string | null;
  mentor_comment: string | null;
  issued_at: string;
}

export interface ExplorerRealmConfig {
  key: RealmKey;
  ring: RealmRing;
  ringLabel: string;
  isIce?: boolean;
  name: string;
  subject: string;
  englishName: string;
  direction: string;
  needleDeg: number;
  prereqs: RealmKey[];
  prereqText: string;
  cx: number;
  cy: number;
  portX: number;
  portY: number;
  hubRouteD: string;
  anchorPts: Array<[number, number]>;
  islets: Array<Array<[number, number]>>;
  seed: number;
  capstoneName: string;
  capstoneRelicTitle: string;
  capstoneRelicSummary: string;
  stageCertTitle: string;
  offlineCertTitle: string;
  bookSpineColor: string;
  directSiteUrl?: string;
  directSiteLabel?: string;
}

export interface RealmRegionMeta {
  id: RealmRegionId;
  label: string;
  shortLabel: string;
  accentColor: string;
  description: string;
  globeFocus: { rotLon: number; rotLat: number };
  mapFocus: { x: number; y: number; zoom: number };
}

export const REALM_REGIONS: readonly RealmRegionMeta[] = [
  {
    id: "all",
    label: "전체 해역 · 비나리아 대양",
    shortLabel: "전체",
    accentColor: "#f0c97a",
    description: "비나리아 대양(아스트롤라베 환성)과 5대 해역 · 랑글리아 행성 · 16대 기술 대륙 전체 조망",
    globeFocus: { rotLon: 0, rotLat: 6 },
    mapFocus: { x: 50, y: 46, zoom: 1 },
  },
  {
    id: "secura",
    label: "시큐라 해 · 보안",
    shortLabel: "시큐라",
    accentColor: "#7bd3f6",
    description: "남극 Ping9 기지 · 쉘리아 대륙 · 크립토스 요새섬 (보안 길드)",
    globeFocus: { rotLon: -18, rotLat: -28 },
    mapFocus: { x: 56, y: 66, zoom: 1.32 },
  },
  {
    id: "hexaris",
    label: "헥사리스 해 · 인프라",
    shortLabel: "헥사리스",
    accentColor: "#e6b86a",
    description: "미러포지 · 컨테이너 자유항 · 헬름스피어 군도 · 스트라투스 고원 (인프라 길드)",
    globeFocus: { rotLon: -124, rotLat: -6 },
    mapFocus: { x: 24, y: 58, zoom: 1.42 },
  },
  {
    id: "asciia",
    label: "아스키아 해 · 프론트",
    shortLabel: "아스키아",
    accentColor: "#8ad7f5",
    description: "북극 Git 보관소 · 히페리아 대륙 · 컴포넨타 군도 (프론트엔드 길드)",
    globeFocus: { rotLon: -12, rotLat: 42 },
    mapFocus: { x: 42, y: 22, zoom: 1.42 },
  },
  {
    id: "boolia",
    label: "불리아 해 · 풀스택",
    shortLabel: "불리아",
    accentColor: "#f0c97a",
    description: "청사진 군도 · 톱니바퀴 조선소 · 세르바 대륙 (풀스택 길드)",
    globeFocus: { rotLon: -84, rotLat: 24 },
    mapFocus: { x: 34, y: 30, zoom: 1.42 },
  },
  {
    id: "logica",
    label: "로지카 해 · 데이터 길드",
    shortLabel: "로지카",
    accentColor: "#7ee3ca",
    description: "메트리카 평원 (데이터 길드)",
    globeFocus: { rotLon: 112, rotLat: 4 },
    mapFocus: { x: 76, y: 30, zoom: 1.42 },
  },
  {
    id: "langlia",
    label: "랑글리아 행성 · AI 길드 (워프게이트)",
    shortLabel: "랑글리아",
    accentColor: "#d9b3ff",
    description: "그라디엔트 고원 · 오라클 그래프 성채 (AI 길드 · 워프게이트)",
    globeFocus: { rotLon: 138, rotLat: -16 },
    mapFocus: { x: 86, y: 50, zoom: 1.42 },
  },
] as const;

export const REALM_REGION_BY_KEY: Record<RealmKey, Exclude<RealmRegionId, "all">> = {
  network: "secura",
  linux: "secura",
  crypto: "secura",
  virtualization: "hexaris",
  docker: "hexaris",
  kubernetes: "hexaris",
  cloud: "hexaris",
  git: "asciia",
  hyperia: "asciia",
  componenta: "asciia",
  sweng: "boolia",
  cicd: "boolia",
  serva: "boolia",
  data: "logica",
  ml: "langlia",
  agent: "langlia",
};

/**
 * 컴파즈 지형 등급 (Landform) — 과정의 규모·연결 방식·이동 방법을 지형으로 표현합니다.
 * 세계 > 해역(4대 권역) > 지형(대륙·반도·군도·섬…) > 지역 > 거점(레슨)
 */
export type RealmLandform =
  | "polar"
  | "continent"
  | "peninsula"
  | "archipelago"
  | "island"
  | "highland"
  | "newworld";

export interface RealmLandformMeta {
  id: RealmLandform;
  label: string;
  englishLabel: string;
  icon: string;
  travelVerb: string;
  scale: string;
  meaning: string;
}

export const REALM_LANDFORMS: Record<RealmLandform, RealmLandformMeta> = {
  polar: {
    id: "polar",
    label: "극지",
    englishLabel: "Polar",
    icon: "❄",
    travelVerb: "쇄빙 원정하기",
    scale: "기초 · 즉시 탐험",
    meaning: "모든 탐험가가 가장 먼저 밟는 남북 양극의 기초 기지. 선행 조건 없이 쉘터에서 바로 출발합니다.",
  },
  continent: {
    id: "continent",
    label: "대륙",
    englishLabel: "Continent",
    icon: "⛰",
    travelVerb: "내륙 답사하기",
    scale: "대형 핵심 트랙 · 다수 지역/거점",
    meaning: "여러 지역과 거점이 육로로 이어진 핵심 과정. 순서대로 내륙을 답사하며 대륙 정복 인증을 받습니다.",
  },
  peninsula: {
    id: "peninsula",
    label: "반도",
    englishLabel: "Peninsula",
    icon: "◗",
    travelVerb: "육로로 진입하기",
    scale: "모대륙 연계 확장 과정",
    meaning: "모대륙에 육로로 붙어 있는 확장 과정. 모대륙의 기초를 먼저 익히면 자연스럽게 걸어 들어갈 수 있습니다.",
  },
  archipelago: {
    id: "archipelago",
    label: "군도",
    englishLabel: "Archipelago",
    icon: "⁂",
    travelVerb: "섬마다 상륙하기",
    scale: "독립 모듈 묶음 · 순서 자유",
    meaning: "작은 섬(모듈) 여러 개가 모인 과정. 원하는 섬부터 골라 상륙하고 모든 섬을 돌면 군도 인증을 받습니다.",
  },
  island: {
    id: "island",
    label: "섬",
    englishLabel: "Island",
    icon: "◉",
    travelVerb: "상륙 · 출항하기",
    scale: "단일 주제 집중 단기 과정",
    meaning: "하나의 주제에 집중하는 단기 과정. 선행 항로만 갖추면 어느 대륙에서든 배를 띄워 바로 상륙합니다.",
  },
  highland: {
    id: "highland",
    label: "고원",
    englishLabel: "Highland",
    icon: "▲",
    travelVerb: "고원 등정하기",
    scale: "심화 과정 · 다중 선행",
    meaning: "여러 대륙·섬의 기초 위에 솟은 심화 과정. 아래 지형을 충분히 탐험한 뒤 등정합니다.",
  },
  newworld: {
    id: "newworld",
    label: "신대륙",
    englishLabel: "New World",
    icon: "✦",
    travelVerb: "신대륙 개척하기",
    scale: "최종 프런티어 · 캡스톤",
    meaning: "가장 먼 바다 끝의 최종 프런티어. 데이터·AI 항로를 모두 거친 탐험가가 개척하는 최신 기술 대륙입니다.",
  },
};

export interface RealmLandformAssignment {
  landform: RealmLandform;
  /** 반도·연계 지형의 모대륙 */
  parent?: RealmKey;
}

export const REALM_LANDFORM_BY_KEY: Record<RealmKey, RealmLandformAssignment> = {
  git: { landform: "polar" },
  network: { landform: "polar" },
  linux: { landform: "continent" },
  data: { landform: "continent" },
  hyperia: { landform: "continent" },
  serva: { landform: "continent" },
  virtualization: { landform: "continent" },
  sweng: { landform: "archipelago" },
  kubernetes: { landform: "archipelago" },
  componenta: { landform: "archipelago" },
  docker: { landform: "island" },
  cicd: { landform: "island" },
  crypto: { landform: "island" },
  cloud: { landform: "highland" },
  ml: { landform: "highland" },
  agent: { landform: "newworld" },
};

export function getRealmLandform(key: RealmKey): RealmLandformMeta {
  return REALM_LANDFORMS[REALM_LANDFORM_BY_KEY[key].landform];
}

export const REALM_ORDER: RealmKey[] = [
  "git",
  "network",
  "linux",
  "crypto",
  "virtualization",
  "docker",
  "kubernetes",
  "cloud",
  "hyperia",
  "componenta",
  "sweng",
  "cicd",
  "serva",
  "data",
  "ml",
  "agent",
];

export const EXPLORER_REALMS: Record<RealmKey, ExplorerRealmConfig> = {
  git: {
    key: "git",
    ring: "inner",
    ringLabel: "북극 · 기초 권역 (Git)",
    isIce: true,
    name: "북극 Git 보관소",
    subject: "Git 사용법 · 버전 관리",
    englishName: "ARCTIC GIT VAULT",
    direction: "북극 대륙",
    needleDeg: 0,
    prereqs: [],
    prereqText: "컴파즈 쉘터에서 즉시 탐험 가능",
    cx: 500,
    cy: 92,
    portX: 500,
    portY: 120,
    hubRouteD: "M 500 304 Q 478 214, 500 120",
    anchorPts: [
      [406, 76],
      [442, 56],
      [500, 50],
      [558, 56],
      [594, 76],
      [586, 104],
      [546, 118],
      [498, 112],
      [454, 118],
      [414, 104],
    ],
    islets: [
      [
        [378, 86],
        [394, 82],
        [396, 94],
        [380, 96],
      ],
      [
        [604, 84],
        [620, 82],
        [622, 94],
        [606, 96],
      ],
    ],
    seed: 909,
    capstoneName: "팀 브랜치 전략 & PR 협업 릴리즈 실습",
    capstoneRelicTitle: "북극 코드 금고 열쇠",
    capstoneRelicSummary: "커밋·브랜치·PR·충돌 해결까지 실전 협업을 증명한 Git 캡스톤 유물",
    stageCertTitle: "Git 버전 관리 탐험 자격",
    offlineCertTitle: "컴파즈플레이 Git 협업 실전 공인인증",
    bookSpineColor: "#466375",
    directSiteUrl: "/git",
    directSiteLabel: "북극 Git 보관소 열기",
  },
  network: {
    key: "network",
    ring: "inner",
    ringLabel: "남극 · 기초 권역 (Ping9 Edu)",
    isIce: true,
    name: "남극 Ping9 기지",
    subject: "네트워크 기초 (Ping9 Edu)",
    englishName: "ANTARCTIC PING9 STATION",
    direction: "남극 대륙",
    needleDeg: 180,
    prereqs: [],
    prereqText: "컴파즈 쉘터에서 즉시 탐험 가능",
    cx: 500,
    cy: 508,
    portX: 500,
    portY: 474,
    hubRouteD: "M 500 304 Q 474 390, 500 474",
    anchorPts: [
      [384, 522],
      [416, 488],
      [464, 474],
      [536, 474],
      [584, 488],
      [616, 522],
      [576, 548],
      [500, 556],
      [424, 548],
    ],
    islets: [
      [
        [356, 498],
        [374, 492],
        [376, 506],
        [358, 508],
      ],
      [
        [426, 462],
        [444, 458],
        [446, 468],
        [428, 470],
      ],
      [
        [554, 460],
        [572, 458],
        [574, 468],
        [556, 470],
      ],
      [
        [624, 494],
        [642, 490],
        [644, 504],
        [626, 506],
      ],
    ],
    seed: 999,
    capstoneName: "남극 기지 멀티 VLAN 통신망 설계",
    capstoneRelicTitle: "빙하 통신 비컨",
    capstoneRelicSummary: "서브넷·ARP·VLAN 격리 설계를 통과한 네트워크 캡스톤 유물",
    stageCertTitle: "네트워크 기초 탐험 자격",
    offlineCertTitle: "컴파즈플레이 네트워크 실전 공인인증",
    bookSpineColor: "#3a6e7c",
    directSiteUrl: "https://ping9.compazplay.com",
    directSiteLabel: "남극 Ping9 기지 (ping9.compazplay.com) 바로 이동",
  },
  linux: {
    key: "linux",
    ring: "inner",
    ringLabel: "기초 권역 · 남서부 (Linux)",
    name: "쉘리아 대륙",
    subject: "리눅스 · 쉘 실습",
    englishName: "SHELLIA CONTINENT",
    direction: "남서 권역",
    needleDeg: -135,
    prereqs: [],
    prereqText: "컴파즈 쉘터에서 즉시 탐험 가능",
    cx: 392,
    cy: 406,
    portX: 438,
    portY: 382,
    hubRouteD: "M 500 304 Q 470 352, 438 382",
    anchorPts: [
      [340, 388],
      [372, 370],
      [412, 372],
      [442, 392],
      [436, 422],
      [402, 440],
      [360, 438],
      [336, 414],
    ],
    islets: [
      [
        [314, 410],
        [326, 406],
        [328, 418],
        [316, 420],
      ],
    ],
    seed: 107,
    capstoneName: "리눅스 파일시스템·권한·프로세스·네트워크 종합 실습",
    capstoneRelicTitle: "흑요석 터미널 인장",
    capstoneRelicSummary: "쉘 명령어·권한 제어·프로세스 관리를 완수한 리눅스 캡스톤 유물",
    stageCertTitle: "리눅스 쉘 실전 탐험 자격",
    offlineCertTitle: "컴파즈플레이 리눅스 시스템 공인인증",
    bookSpineColor: "#2f5d50",
    directSiteUrl: "https://linux.compazplay.com",
    directSiteLabel: "linux.compazplay.com 바로 이동",
  },
  sweng: {
    key: "sweng",
    ring: "outer",
    ringLabel: "불리아 해 · 풀스택",
    name: "청사진 군도",
    subject: "소프트웨어 공학",
    englishName: "BLUEPRINT ARCHIPELAGO",
    direction: "불리아 해",
    needleDeg: -45,
    prereqs: ["git", "network"],
    prereqText: "선행 제약 없이 아스트롤라베 환성에서 바로 출항 가능",
    cx: 356,
    cy: 194,
    portX: 408,
    portY: 220,
    hubRouteD: "M 500 304 Q 446 248, 408 220",
    anchorPts: [
      [296, 176],
      [334, 148],
      [384, 144],
      [422, 164],
      [424, 202],
      [396, 226],
      [354, 234],
      [312, 224],
      [288, 200],
    ],
    islets: [
      [
        [342, 114],
        [358, 110],
        [360, 124],
        [344, 126],
      ],
    ],
    seed: 201,
    capstoneName: "요구사항(SRS)·SDLC·UML·디자인 패턴 아키텍처 설계",
    capstoneRelicTitle: "청사진 제도판 나침반",
    capstoneRelicSummary: "명세·일정·예산·품질 균형을 증명한 SW 공학 캡스톤 유물",
    stageCertTitle: "SW 공학 청사진 탐험 자격",
    offlineCertTitle: "컴파즈플레이 SW 아키텍처 공인인증",
    bookSpineColor: "#58688a",
    directSiteUrl: "/sw",
    directSiteLabel: "청사진 군도 열기",
  },
  crypto: {
    key: "crypto",
    ring: "outer",
    ringLabel: "시큐라 해 · 보안",
    name: "크립토스 요새섬",
    subject: "웹 보안 · 암호화 · 인증",
    englishName: "KRYPTOS ISLE",
    direction: "시큐라 해",
    needleDeg: 140,
    prereqs: ["network", "linux"],
    prereqText: "시큐라 해 기초(남극 Ping9 · 쉘리아) 탐험 권장",
    cx: 690,
    cy: 430,
    portX: 650,
    portY: 410,
    hubRouteD: "M 500 304 Q 580 370, 650 410",
    anchorPts: [
      [660, 405],
      [702, 398],
      [726, 424],
      [718, 456],
      [678, 462],
      [654, 438],
    ],
    islets: [],
    seed: 401,
    capstoneName: "JWT·OAuth2 보안 점검 및 암호화 침투 방어",
    capstoneRelicTitle: "암호 해독 인장",
    capstoneRelicSummary: "웹 보안·인증·암호화 취약점 대응을 증명한 보안 유물",
    stageCertTitle: "웹 보안 · 암호화 탐험 자격",
    offlineCertTitle: "컴파즈플레이 보안 요새 공인인증",
    bookSpineColor: "#3a6e7c",
  },
  hyperia: {
    key: "hyperia",
    ring: "inner",
    ringLabel: "아스키아 해 · 프론트엔드",
    name: "히페리아 대륙",
    subject: "HTML · CSS · JavaScript",
    englishName: "HYPERIA CONTINENT",
    direction: "아스키아 해",
    needleDeg: 22,
    prereqs: ["git"],
    prereqText: "북극 Git 또는 근교 답사 후 탐험 가능",
    cx: 562,
    cy: 196,
    portX: 540,
    portY: 226,
    hubRouteD: "M 500 304 Q 518 260, 540 226",
    anchorPts: [
      [522, 178],
      [564, 166],
      [602, 182],
      [604, 214],
      [566, 228],
      [524, 214],
    ],
    islets: [],
    seed: 402,
    capstoneName: "시맨틱 웹 · 반응형 CSS · 바닐라 JS 인터랙티브 앱",
    capstoneRelicTitle: "하이퍼텍스트 양피지",
    capstoneRelicSummary: "웹 표준과 DOM·비동기 JavaScript 구현을 증명한 유물",
    stageCertTitle: "웹 프론트엔드 기초 탐험 자격",
    offlineCertTitle: "컴파즈플레이 웹 표준 공인인증",
    bookSpineColor: "#3b768f",
    directSiteUrl: "/hyperia",
    directSiteLabel: "히페리아 대륙 열기",
  },
  componenta: {
    key: "componenta",
    ring: "outer",
    ringLabel: "아스키아 해 · 프론트엔드",
    name: "컴포넨타 군도",
    subject: "React 컴포넌트 · 상태 관리",
    englishName: "COMPONENTA ARCHIPELAGO",
    direction: "아스키아 해",
    needleDeg: 40,
    prereqs: ["hyperia"],
    prereqText: "히페리아 대륙 기초 탐험 후 상륙 권장",
    cx: 642,
    cy: 148,
    portX: 608,
    portY: 176,
    hubRouteD: "M 500 304 Q 560 230, 608 176",
    anchorPts: [
      [612, 130],
      [656, 120],
      [684, 146],
      [672, 174],
      [630, 178],
      [606, 156],
    ],
    islets: [
      [
        [690, 132],
        [704, 130],
        [704, 142],
        [690, 144],
      ],
    ],
    seed: 403,
    capstoneName: "컴포넌트 아키텍처 & 상태 관리 SPA 구축",
    capstoneRelicTitle: "모듈 조합 톱니",
    capstoneRelicSummary: "재사용 컴포넌트와 단방향 상태 흐름 설계를 증명한 유물",
    stageCertTitle: "React 컴포넌트 탐험 자격",
    offlineCertTitle: "컴파즈플레이 프론트엔드 공인인증",
    bookSpineColor: "#2f6b84",
  },
  serva: {
    key: "serva",
    ring: "outer",
    ringLabel: "불리아 해 · 풀스택",
    name: "세르바 대륙",
    subject: "서버 · REST API · DB 연동",
    englishName: "SERVA CONTINENT",
    direction: "불리아 해",
    needleDeg: -72,
    prereqs: ["sweng"],
    prereqText: "청사진 군도 또는 근교 답사 후 탐험 가능",
    cx: 274,
    cy: 294,
    portX: 332,
    portY: 298,
    hubRouteD: "M 500 304 Q 416 296, 332 298",
    anchorPts: [
      [230, 274],
      [274, 258],
      [318, 272],
      [322, 312],
      [280, 330],
      [232, 316],
    ],
    islets: [],
    seed: 404,
    capstoneName: "REST API 서버 설계 · 트랜잭션 · DB 마이그레이션",
    capstoneRelicTitle: "서버 관문 열쇠",
    capstoneRelicSummary: "백엔드 API 아키텍처와 데이터 영속성을 증명한 유물",
    stageCertTitle: "백엔드 서버 개발 탐험 자격",
    offlineCertTitle: "컴파즈플레이 백엔드 공인인증",
    bookSpineColor: "#7c582b",
  },
  data: {
    key: "data",
    ring: "outer",
    ringLabel: "로지카 해 · 데이터",
    name: "메트리카 평원",
    subject: "데이터 분석",
    englishName: "METRICA PLAINS",
    direction: "로지카 해",
    needleDeg: 45,
    prereqs: [],
    prereqText: "근교 답사(피토니아 공방 · 타불라 서고) 후 바로 출항 가능",
    cx: 662,
    cy: 194,
    portX: 616,
    portY: 222,
    hubRouteD: "M 500 304 Q 564 252, 616 222",
    anchorPts: [
      [620, 174],
      [654, 148],
      [696, 154],
      [720, 182],
      [716, 218],
      [686, 236],
      [644, 234],
      [618, 212],
    ],
    islets: [
      [
        [722, 208],
        [734, 204],
        [736, 216],
        [724, 218],
      ],
    ],
    seed: 202,
    capstoneName: "의사결정 지표 대시보드 & A/B 검정 리포트",
    capstoneRelicTitle: "황동 관측 렌즈",
    capstoneRelicSummary: "탐색적 분석과 통계 검정을 완수한 데이터 분석 캡스톤 유물",
    stageCertTitle: "데이터 분석 탐험 자격",
    offlineCertTitle: "컴파즈플레이 데이터 분석 공인인증",
    bookSpineColor: "#38665a",
    directSiteUrl: "/data",
    directSiteLabel: "메트리카 평원 열기",
  },
  ml: {
    key: "ml",
    ring: "outer",
    ringLabel: "심화 대륙 · 동부",
    name: "그라디엔트 고원",
    subject: "머신러닝",
    englishName: "GRADIENTIA HIGHLANDS",
    direction: "동부 대륙",
    needleDeg: 90,
    prereqs: ["data"],
    prereqText: "기초 권역(파이썬·SQL) 및 데이터 분석 연계 또는 탐험 자격 인증",
    cx: 682,
    cy: 314,
    portX: 626,
    portY: 312,
    hubRouteD: "M 500 304 Q 564 294, 626 312",
    anchorPts: [
      [630, 286],
      [668, 270],
      [714, 276],
      [740, 302],
      [738, 334],
      [708, 354],
      [664, 356],
      [630, 338],
      [622, 310],
    ],
    islets: [
      [
        [606, 314],
        [616, 310],
        [618, 322],
        [608, 324],
      ],
    ],
    seed: 203,
    capstoneName: "실전 예측 모델링 & 하이퍼파라미터 실험 파이프라인",
    capstoneRelicTitle: "최적화 황동 천평",
    capstoneRelicSummary: "교차 검증과 앙상블 튜닝을 마친 머신러닝 캡스톤 유물",
    stageCertTitle: "머신러닝 탐험 자격",
    offlineCertTitle: "컴파즈플레이 머신러닝 공인인증",
    bookSpineColor: "#784932",
    directSiteUrl: "/ml",
    directSiteLabel: "그라디엔트 고원 열기",
  },
  virtualization: {
    key: "virtualization",
    ring: "outer",
    ringLabel: "인프라 권역 · 서남 내륙",
    name: "미러포지 계곡",
    subject: "가상화 · 하이퍼바이저 · VM",
    englishName: "MIRRORFORGE VALLEY",
    direction: "서남 내륙 협곡",
    needleDeg: 235,
    prereqs: ["linux", "network"],
    prereqText: "쉘리아 대륙(리눅스) 및 남극 Ping9(네트워크) 기초 통과 권장",
    cx: 292,
    cy: 392,
    portX: 332,
    portY: 368,
    hubRouteD: "M 500 304 Q 416 344, 332 368",
    anchorPts: [
      [252, 376],
      [284, 356],
      [326, 362],
      [340, 392],
      [318, 422],
      [274, 424],
      [246, 402],
    ],
    islets: [
      [
        [232, 412],
        [244, 408],
        [246, 418],
        [234, 420],
      ],
    ],
    seed: 301,
    capstoneName: "멀티 VM 격리망 & 스냅샷 복구 아키텍처 실습",
    capstoneRelicTitle: "황동 거울 격벽 인장",
    capstoneRelicSummary: "하이퍼바이저·브리지 네트워크·자원 격리를 마스터한 가상화 캡스톤 유물",
    stageCertTitle: "가상화 인프라 탐험 자격",
    offlineCertTitle: "컴파즈플레이 가상화 실전 공인인증",
    bookSpineColor: "#6d5b4b",
  },
  docker: {
    key: "docker",
    ring: "outer",
    ringLabel: "인프라 권역 · 남서 해안",
    name: "컨테이너 자유항",
    subject: "Docker · 컨테이너 패키징",
    englishName: "CRATEHAVEN PORT",
    direction: "남서 자유무역항",
    needleDeg: 215,
    prereqs: ["linux", "virtualization"],
    prereqText: "쉘리아 대륙(리눅스) 기초 및 미러포지 계곡(가상화) 이해 권장",
    cx: 356,
    cy: 454,
    portX: 392,
    portY: 422,
    hubRouteD: "M 500 304 Q 446 376, 392 422",
    anchorPts: [
      [316, 444],
      [350, 422],
      [392, 426],
      [406, 456],
      [382, 482],
      [338, 484],
      [310, 466],
    ],
    islets: [
      [
        [300, 476],
        [312, 472],
        [314, 484],
        [302, 486],
      ],
    ],
    seed: 302,
    capstoneName: "멀티스테이지 Dockerfile & Docker Compose 풀스택 선적",
    capstoneRelicTitle: "규격 화물 봉인 인장",
    capstoneRelicSummary: "이미지 레이어·볼륨·Compose 네트워크 구성을 증명한 Docker 캡스톤 유물",
    stageCertTitle: "Docker 컨테이너 탐험 자격",
    offlineCertTitle: "컴파즈플레이 Docker 실전 공인인증",
    bookSpineColor: "#2d6480",
    directSiteUrl: "/docker",
    directSiteLabel: "컨테이너 자유항 열기",
  },
  cicd: {
    key: "cicd",
    ring: "outer",
    ringLabel: "인프라 권역 · 서북 수로",
    name: "톱니바퀴 조선소",
    subject: "CI/CD · 자동화 파이프라인",
    englishName: "CLOCKWORK FOUNDRY",
    direction: "서북 자동화 수로",
    needleDeg: 325,
    prereqs: ["git", "sweng", "docker"],
    prereqText: "북극 Git · 청사진 SW · 컨테이너 자유항 기초 통과 권장",
    cx: 382,
    cy: 158,
    portX: 418,
    portY: 196,
    hubRouteD: "M 500 304 Q 454 252, 418 196",
    anchorPts: [
      [344, 146],
      [378, 128],
      [416, 134],
      [428, 162],
      [406, 188],
      [362, 188],
      [338, 168],
    ],
    islets: [
      [
        [324, 152],
        [336, 148],
        [338, 160],
        [326, 162],
      ],
    ],
    seed: 303,
    capstoneName: "자동 테스트·빌드·무중단 배포 & 즉시 롤백 파이프라인",
    capstoneRelicTitle: "황동 톱니 릴리즈 기어",
    capstoneRelicSummary: "지속적 통합·자동 검증·카나리 배포를 완수한 CI/CD 캡스톤 유물",
    stageCertTitle: "CI/CD 자동화 탐험 자격",
    offlineCertTitle: "컴파즈플레이 CI/CD 실전 공인인증",
    bookSpineColor: "#8f6230",
  },
  kubernetes: {
    key: "kubernetes",
    ring: "outer",
    ringLabel: "인프라 권역 · 남서 원양",
    name: "헬름스피어 군도",
    subject: "Kubernetes · 컨테이너 오케스트레이션",
    englishName: "HELMSPHERE FLEET",
    direction: "남서 대함대 해역",
    needleDeg: 200,
    prereqs: ["docker", "network"],
    prereqText: "컨테이너 자유항(Docker) 및 남극 Ping9(네트워크) 통과 권장",
    cx: 416,
    cy: 514,
    portX: 438,
    portY: 478,
    hubRouteD: "M 500 304 Q 464 402, 438 478",
    anchorPts: [
      [376, 504],
      [412, 480],
      [452, 486],
      [464, 518],
      [438, 542],
      [394, 542],
      [370, 524],
    ],
    islets: [
      [
        [356, 530],
        [368, 526],
        [370, 536],
        [358, 538],
      ],
    ],
    seed: 304,
    capstoneName: "Self-healing · Ingress · HPA 멀티 파드 함대 지휘 실습",
    capstoneRelicTitle: "대함대 황동 조타륜",
    capstoneRelicSummary: "Deployment·Service·Ingress·오토스케일링을 증명한 Kubernetes 캡스톤 유물",
    stageCertTitle: "Kubernetes 오케스트레이션 자격",
    offlineCertTitle: "컴파즈플레이 Kubernetes 실전 공인인증",
    bookSpineColor: "#335c85",
  },
  cloud: {
    key: "cloud",
    ring: "outer",
    ringLabel: "인프라 권역 · 서쪽 운해 고원",
    name: "스트라투스 고원",
    subject: "클라우드 · VPC · IAM · IaC",
    englishName: "STRATUS HIGHLANDS",
    direction: "서쪽 운해 고지대",
    needleDeg: 285,
    prereqs: ["network", "virtualization", "kubernetes"],
    prereqText: "네트워크·가상화·컨테이너 기반 아키텍처 이해 권장",
    cx: 214,
    cy: 268,
    portX: 268,
    portY: 282,
    hubRouteD: "M 500 304 Q 382 284, 268 282",
    anchorPts: [
      [172, 254],
      [208, 232],
      [252, 238],
      [268, 270],
      [244, 300],
      [196, 302],
      [168, 280],
    ],
    islets: [
      [
        [152, 266],
        [164, 262],
        [166, 274],
        [154, 276],
      ],
    ],
    seed: 305,
    capstoneName: "Multi-AZ VPC · 최소권한 IAM · IaC 클라우드 영지 구축",
    capstoneRelicTitle: "운해 천문 측량경",
    capstoneRelicSummary: "고가용성 클라우드 네트워크·보안·IaC 설계를 증명한 클라우드 캡스톤 유물",
    stageCertTitle: "클라우드 아키텍처 탐험 자격",
    offlineCertTitle: "컴파즈플레이 클라우드 실전 공인인증",
    bookSpineColor: "#4f6b82",
  },
  agent: {
    key: "agent",
    ring: "outer",
    ringLabel: "AI 권역 · 남동 신대륙",
    name: "오라클 그래프 성채",
    subject: "LangChain · LangGraph · AI 에이전트",
    englishName: "ORACULUM GRAPH CITADEL",
    direction: "남동 신대륙",
    needleDeg: 135,
    prereqs: ["data", "ml"],
    prereqText: "피토니아(Python) 및 그라디엔트(ML) 기초 통과 권장",
    cx: 632,
    cy: 416,
    portX: 586,
    portY: 398,
    hubRouteD: "M 500 304 Q 550 356, 586 398",
    anchorPts: [
      [582, 398],
      [616, 378],
      [662, 380],
      [692, 402],
      [688, 434],
      [656, 450],
      [612, 448],
      [580, 428],
    ],
    islets: [
      [
        [696, 422],
        [708, 418],
        [710, 430],
        [698, 432],
      ],
    ],
    seed: 204,
    capstoneName: "LangChain 툴 체인 & LangGraph 상태 그래프 멀티 에이전트 구축",
    capstoneRelicTitle: "황동 그래프 천구의",
    capstoneRelicSummary: "LangChain 도구 호출·RAG와 LangGraph 상태 분기·체크포인트·평가를 통합한 AI 캡스톤 유물",
    stageCertTitle: "LangChain · LangGraph 에이전트 자격",
    offlineCertTitle: "컴파즈플레이 AI 에이전트(LangGraph) 공인인증",
    bookSpineColor: "#8b2d24",
  },
};

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296 - 0.5;
  };
}

/** Deterministic fractal coastline generator (safe for SSR + Client hydration). */
export function buildFractalCoastPath(
  anchorPts: Array<[number, number]>,
  seed = 42,
  iterations = 3,
  roughness = 0.22
): string {
  const rand = seededRand(seed);
  let pts = anchorPts.map(([x, y]) => ({ x, y }));

  for (let iter = 0; iter < iterations; iter++) {
    const next: Array<{ x: number; y: number }> = [];
    const scale = roughness / Math.pow(1.72, iter);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      next.push(a);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 7) {
        const nx = -dy / dist;
        const ny = dx / dist;
        const offset = rand() * dist * scale;
        next.push({
          x: (a.x + b.x) * 0.5 + nx * offset,
          y: (a.y + b.y) * 0.5 + ny * offset,
        });
      }
    }
    pts = next;
  }

  return "M " + pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ") + " Z";
}

export function insetPoints(
  anchorPts: Array<[number, number]>,
  factor = 0.72
): Array<[number, number]> {
  const cx = anchorPts.reduce((acc, p) => acc + p[0], 0) / anchorPts.length;
  const cy = anchorPts.reduce((acc, p) => acc + p[1], 0) / anchorPts.length;
  return anchorPts.map(([x, y]) => [cx + (x - cx) * factor, cy + (y - cy) * factor]);
}

/** Maps a portal roadmap slug/title to one of the 7 curriculum continents. */
export function matchBundleToRealmKey(bundle: Pick<StudentRoadmapBundle, "roadmap" | "steps">): RealmKey {
  const haystack = `${bundle.roadmap.slug} ${bundle.roadmap.title} ${bundle.roadmap.description ?? ""}`.toLowerCase();

  if (
    haystack.includes("git") ||
    haystack.includes("github") ||
    haystack.includes("버전 관리") ||
    haystack.includes("브랜치") ||
    haystack.includes("커밋") ||
    haystack.includes("북극")
  ) {
    return "git";
  }
  if (
    haystack.includes("ping9") ||
    haystack.includes("network") ||
    haystack.includes("네트워크") ||
    haystack.includes("남극") ||
    bundle.steps.some((s) => Boolean(s.linkedLessonId?.startsWith("n")))
  ) {
    return "network";
  }
  if (
    haystack.includes("linux") ||
    haystack.includes("shell") ||
    haystack.includes("bash") ||
    haystack.includes("리눅스") ||
    haystack.includes("쉘리아") ||
    haystack.includes("터미널")
  ) {
    return "linux";
  }
  if (
    haystack.includes("kubernetes") ||
    haystack.includes("k8s") ||
    haystack.includes("쿠버네티스") ||
    haystack.includes("헬름스피어")
  ) {
    return "kubernetes";
  }
  if (
    haystack.includes("docker") ||
    haystack.includes("도커") ||
    haystack.includes("컨테이너")
  ) {
    return "docker";
  }
  if (
    haystack.includes("ci/cd") ||
    haystack.includes("cicd") ||
    haystack.includes("파이프라인") ||
    haystack.includes("github actions") ||
    haystack.includes("톱니바퀴")
  ) {
    return "cicd";
  }
  if (
    haystack.includes("virtual") ||
    haystack.includes("가상화") ||
    haystack.includes("하이퍼바이저") ||
    haystack.includes("vmware") ||
    haystack.includes("미러포지")
  ) {
    return "virtualization";
  }
  if (
    haystack.includes("cloud") ||
    haystack.includes("클라우드") ||
    haystack.includes("aws") ||
    haystack.includes("gcp") ||
    haystack.includes("terraform") ||
    haystack.includes("스트라투스")
  ) {
    return "cloud";
  }
  if (
    haystack.includes("agent") ||
    haystack.includes("에이전트") ||
    haystack.includes("langchain") ||
    haystack.includes("langgraph") ||
    haystack.includes("랭체인") ||
    haystack.includes("랭그래프") ||
    haystack.includes("llm") ||
    haystack.includes("oracle")
  ) {
    return "agent";
  }
  if (
    haystack.includes("machine") ||
    haystack.includes("머신러닝") ||
    haystack.includes("ml-") ||
    haystack.includes("-ml") ||
    haystack.includes("gradient")
  ) {
    return "ml";
  }
  if (
    haystack.includes("data") ||
    haystack.includes("데이터 분석") ||
    haystack.includes("analytics") ||
    haystack.includes("metric")
  ) {
    return "data";
  }
  if (
    haystack.includes("crypto") ||
    haystack.includes("kryptos") ||
    haystack.includes("security") ||
    haystack.includes("암호") ||
    haystack.includes("보안") ||
    haystack.includes("크립토스")
  ) {
    return "crypto";
  }
  if (
    haystack.includes("react") ||
    haystack.includes("component") ||
    haystack.includes("컴포넨타")
  ) {
    return "componenta";
  }
  if (
    haystack.includes("html") ||
    haystack.includes("css") ||
    haystack.includes("javascript") ||
    haystack.includes("hyperia") ||
    haystack.includes("히페리아")
  ) {
    return "hyperia";
  }
  if (
    haystack.includes("serva") ||
    haystack.includes("세르바") ||
    haystack.includes("backend") ||
    haystack.includes("백엔드") ||
    haystack.includes("rest api")
  ) {
    return "serva";
  }
  if (
    haystack.includes("sql") ||
    haystack.includes("database") ||
    haystack.includes("데이터베이스") ||
    haystack.includes("쿼리") ||
    haystack.includes("python") ||
    haystack.includes("파이썬")
  ) {
    return "data";
  }
  if (
    haystack.includes("sweng") ||
    haystack.includes("software") ||
    haystack.includes("소프트웨어") ||
    haystack.includes("청사진") ||
    haystack.includes("아키텍")
  ) {
    return "sweng";
  }

  return bundle.roadmap.level === "beginner" ? "network" : "sweng";
}

export interface WorldRealmState {
  realm: ExplorerRealmConfig;
  bundle: StudentRoadmapBundle | null;
  visibility: RealmVisibilityState;
  progressPercent: number;
  completedSteps: number;
  totalSteps: number;
  hasStageCert: boolean;
  hasOfflineCert: boolean;
  offlineCert: PortalCertification | null;
}

function normalizeLegacyRealmKey(key: LegacyRealmKey): RealmKey {
  if (key === "sql" || key === "python") return "data";
  return key;
}

export function computeWorldRealmStates(
  bundles: StudentRoadmapBundle[],
  certifications: PortalCertification[] = [],
  licensedRealms: ReadonlySet<RealmKey> = new Set()
): WorldRealmState[] {
  const bundleByRealm = new Map<RealmKey, StudentRoadmapBundle>();
  for (const bundle of bundles) {
    const key = matchBundleToRealmKey(bundle);
    if (!bundleByRealm.has(key)) {
      bundleByRealm.set(key, bundle);
    }
  }

  const certByRealm = new Map<RealmKey, PortalCertification[]>();
  for (const cert of certifications) {
    const norm = normalizeLegacyRealmKey(cert.realm_key);
    const list = certByRealm.get(norm) ?? [];
    list.push(cert);
    certByRealm.set(norm, list);
  }

  // Determine which inner foundation realms are active/unlocked for gating hints
  const activeInnerKeys = new Set<RealmKey>();
  for (const key of REALM_ORDER) {
    const realm = EXPLORER_REALMS[key];
    if (realm.ring === "inner" && bundleByRealm.has(key)) {
      activeInnerKeys.add(key);
    }
  }

  return REALM_ORDER.map((key) => {
    const realm = EXPLORER_REALMS[key];
    const bundle = bundleByRealm.get(key) ?? null;
    const realmCerts = certByRealm.get(key) ?? [];
    const offlineCert = realmCerts.find((c) => c.cert_tier === "offline_official") ?? null;

    const completedSteps = bundle?.stats.completed ?? 0;
    const totalSteps = bundle?.stats.total ?? 0;
    const progressPercent = bundle?.stats.percent ?? 0;

    const hasStageCert =
      Boolean(offlineCert) ||
      licensedRealms.has(key) ||
      realmCerts.some((c) => c.cert_tier === "stage_verified") ||
      (bundle !== null && (bundle.stats.percent === 100 || completedSteps >= 2));

    let visibility: RealmVisibilityState;
    if (bundle) {
      visibility = bundle.stats.percent === 100 ? "completed" : "assigned";
    } else if (licensedRealms.has(key) || Boolean(offlineCert)) {
      visibility = "assigned";
    } else if (
      realm.ring === "outer" &&
      realm.prereqs.some((prereq) => activeInnerKeys.has(prereq))
    ) {
      visibility = "gated";
    } else {
      visibility = "shrouded";
    }

    return {
      realm,
      bundle,
      visibility,
      progressPercent,
      completedSteps,
      totalSteps,
      hasStageCert,
      hasOfflineCert: Boolean(offlineCert),
      offlineCert,
    };
  });
}

export interface StudyLevelInfo {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle: string;
  unlockRequirement: string;
}

export const STUDY_LEVELS: StudyLevelInfo[] = [
  {
    level: 1,
    title: "Lv.1 입문가의 책상",
    subtitle: "원목 책상과 첫 황동 윤도가 놓인 시작의 공간",
    unlockRequirement: "탐험 시작",
  },
  {
    level: 2,
    title: "Lv.2 기록가의 서가",
    subtitle: "완수한 단계가 가죽 탐험 일지로 책장에 꽂히기 시작함",
    unlockRequirement: "마일스톤 1단계 이상 완료",
  },
  {
    level: 3,
    title: "Lv.3 측량사의 작업실",
    subtitle: "황동 램프가 점등되고 벽면에 나의 지평선 지도가 펼쳐짐",
    unlockRequirement: "단계별 탐험 자격 인증 1건 이상 획득",
  },
  {
    level: 4,
    title: "Lv.4 아카이브의 주인",
    subtitle: "완성한 대륙의 캡스톤 유물이 작업대 진열석에 올라감",
    unlockRequirement: "대륙 완주 또는 캡스톤 통과 1건 이상",
  },
  {
    level: 5,
    title: "Lv.5 공인 탐험가의 서재",
    subtitle: "서재 벽면 중앙에 컴파즈플레이 오프라인 공인 왁스 봉인 헌액",
    unlockRequirement: "컴파즈플레이 오프라인 공인인증 1건 이상 취득",
  },
];

export interface StudyBookRecord {
  id: string;
  realmKey: RealmKey;
  realmName: string;
  stepTitle: string;
  spineColor: string;
  completedAt: string | null;
  ping9Auto: boolean;
}

export interface StudyCapstoneItem {
  realmKey: RealmKey;
  realmName: string;
  subject: string;
  capstoneName: string;
  relicTitle: string;
  relicSummary: string;
  status: "locked" | "in_progress" | "completed" | "offline_certified";
  progressPercent: number;
  capstoneUrl: string | null;
  serialCode: string | null;
  offlineCert: PortalCertification | null;
}

export interface StudyCertificationItem {
  id: string;
  tier: CertificationTier;
  realmKey: RealmKey;
  realmName: string;
  title: string;
  subtitle: string;
  issuedAt: string;
  serialCode: string | null;
  evaluatorName: string | null;
  evaluationVenue: string | null;
  mentorComment: string | null;
  capstoneTitle: string | null;
  capstoneUrl: string | null;
}

export interface ExplorerStudySummary {
  currentLevel: StudyLevelInfo;
  nextLevel: StudyLevelInfo | null;
  totalCompletedSteps: number;
  totalAssignedSteps: number;
  completedRealmsCount: number;
  stageCertCount: number;
  offlineCertCount: number;
  books: StudyBookRecord[];
  capstones: StudyCapstoneItem[];
  certifications: StudyCertificationItem[];
  offlineCertifications: StudyCertificationItem[];
}

export function computeStudySummary(
  bundles: StudentRoadmapBundle[],
  dbCertifications: PortalCertification[] = [],
  licensedRealms: ReadonlySet<RealmKey> = new Set()
): ExplorerStudySummary {
  const realmStates = computeWorldRealmStates(bundles, dbCertifications, licensedRealms);

  const books: StudyBookRecord[] = [];
  const certifications: StudyCertificationItem[] = [];

  let totalCompletedSteps = 0;
  let totalAssignedSteps = 0;

  for (const state of realmStates) {
    if (state.bundle) {
      totalCompletedSteps += state.bundle.stats.completed;
      totalAssignedSteps += state.bundle.stats.total;

      for (const step of state.bundle.steps) {
        if (step.effectiveStatus === "completed") {
          books.push({
            id: `${state.bundle.assignment.id}-${step.key}`,
            realmKey: state.realm.key,
            realmName: state.realm.name,
            stepTitle: step.title,
            spineColor: state.realm.bookSpineColor,
            completedAt: step.completedAt,
            ping9Auto: step.ping9Passed,
          });

          certifications.push({
            id: `stamp-${state.bundle.assignment.id}-${step.key}`,
            tier: "milestone_stamp",
            realmKey: state.realm.key,
            realmName: state.realm.name,
            title: step.title,
            subtitle: step.ping9Passed
              ? "Ping9 실습 자동 통과 · 온라인 탐사 소인"
              : "온라인 마일스톤 완료 소인",
            issuedAt: step.completedAt ? step.completedAt.slice(0, 10) : "진행 기록 연동",
            serialCode: null,
            evaluatorName: null,
            evaluationVenue: null,
            mentorComment: step.mentorFeedback,
            capstoneTitle: null,
            capstoneUrl: step.href,
          });
        }
      }
    }
  }

  // Add DB certifications (stage_verified & offline_official)
  const seenStageRealms = new Set<RealmKey>();
  for (const cert of dbCertifications) {
    const normKey = normalizeLegacyRealmKey(cert.realm_key);
    const realm = EXPLORER_REALMS[normKey];
    if (!realm) continue;
    if (cert.cert_tier === "stage_verified") {
      seenStageRealms.add(normKey);
    }
    certifications.push({
      id: cert.id,
      tier: cert.cert_tier,
      realmKey: normKey,
      realmName: realm.name,
      title: cert.title,
      subtitle:
        cert.cert_tier === "offline_official"
          ? "컴파즈플레이 오프라인 공인인증 · 공식 밀랍 봉인"
          : "단계별 온라인 자격 인증 · 황동 판각",
      issuedAt: cert.issued_at.slice(0, 10),
      serialCode: cert.serial_code,
      evaluatorName: cert.evaluator_name,
      evaluationVenue: cert.evaluation_venue,
      mentorComment: cert.mentor_comment,
      capstoneTitle: cert.capstone_title,
      capstoneUrl: cert.capstone_url,
    });
  }

  // Auto-derive stage_verified certificates from progress or interactive license if not already in DB
  for (const state of realmStates) {
    if (state.hasStageCert && !seenStageRealms.has(state.realm.key) && !state.hasOfflineCert) {
      certifications.push({
        id: `auto-stage-${state.realm.key}`,
        tier: "stage_verified",
        realmKey: state.realm.key,
        realmName: state.realm.name,
        title: state.realm.stageCertTitle,
        subtitle:
          state.progressPercent === 100
            ? "대륙 전 단계 완주 · 황동 자격 판각"
            : licensedRealms.has(state.realm.key)
              ? "경력·사전 역량 자격 인증 통과"
              : "핵심 2단계 이상 완수 · 심화 진입 자격",
        issuedAt: "자동 검증됨",
        serialCode: `CP-STG-${state.realm.key.toUpperCase()}`,
        evaluatorName: "compazplay 자동 검증",
        evaluationVenue: "온라인 탐험가 포털",
        mentorComment: state.bundle?.assignment.mentor_summary ?? null,
        capstoneTitle: state.realm.capstoneName,
        capstoneUrl: null,
      });
    }
  }

  const capstones: StudyCapstoneItem[] = realmStates
    .filter((s) => s.bundle !== null || s.hasOfflineCert || licensedRealms.has(s.realm.key))
    .map((s) => {
      let status: StudyCapstoneItem["status"] = "locked";
      if (s.hasOfflineCert) {
        status = "offline_certified";
      } else if (s.progressPercent === 100) {
        status = "completed";
      } else if (s.bundle) {
        status = "in_progress";
      }

      return {
        realmKey: s.realm.key,
        realmName: s.realm.name,
        subject: s.realm.subject,
        capstoneName: s.offlineCert?.capstone_title ?? s.realm.capstoneName,
        relicTitle: s.realm.capstoneRelicTitle,
        relicSummary: s.realm.capstoneRelicSummary,
        status,
        progressPercent: s.hasOfflineCert ? 100 : s.progressPercent,
        capstoneUrl: s.offlineCert?.capstone_url ?? null,
        serialCode: s.offlineCert?.serial_code ?? null,
        offlineCert: s.offlineCert,
      };
    });

  const offlineCertifications = certifications.filter((c) => c.tier === "offline_official");
  const stageCertCount = certifications.filter((c) => c.tier === "stage_verified").length;
  const completedRealmsCount = capstones.filter(
    (c) => c.status === "completed" || c.status === "offline_certified"
  ).length;

  let levelNum: 1 | 2 | 3 | 4 | 5 = 1;
  if (offlineCertifications.length > 0) {
    levelNum = 5;
  } else if (completedRealmsCount > 0) {
    levelNum = 4;
  } else if (stageCertCount > 0 || totalCompletedSteps >= 3) {
    levelNum = 3;
  } else if (totalCompletedSteps >= 1) {
    levelNum = 2;
  }

  const currentLevel = STUDY_LEVELS[levelNum - 1];
  const nextLevel = levelNum < 5 ? STUDY_LEVELS[levelNum] : null;

  return {
    currentLevel,
    nextLevel,
    totalCompletedSteps,
    totalAssignedSteps,
    completedRealmsCount,
    stageCertCount,
    offlineCertCount: offlineCertifications.length,
    books,
    capstones,
    certifications,
    offlineCertifications,
  };
}

/** Rich realistic preview dataset for empty accounts or unconfigured preview mode. */
export function buildExplorerPreviewData(): {
  bundles: StudentRoadmapBundle[];
  certifications: PortalCertification[];
} {
  const ping9Roadmap: PortalRoadmap = {
    id: "preview-roadmap-ping9",
    slug: "ping9-network-basics",
    title: "남극 Ping9 네트워크 기초 탐험",
    description:
      "남극 빙하 관측 기지에서 ICMP Ping, IPv4 서브넷 마스크, ARP, VLAN 분리 설계까지 실습으로 정복하는 기초 권역입니다.",
    level: "beginner",
    is_active: true,
  };

  const ping9Steps: PortalRoadmapStep[] = [
    {
      id: "prev-n1",
      roadmap_id: ping9Roadmap.id,
      step_order: 10,
      title: "1단계: 첫 번째 Ping 극지 교신",
      description: "남극 기지에서 첫 ICMP Echo 요청과 응답 흐름을 확인합니다.",
      site_id: "ping9",
      site_slug: "ping9-edu",
      site_title: "Ping9 Edu",
      external_url: null,
      linked_lesson_id: "n1-first-ping",
      estimated_hours: 1.5,
    },
    {
      id: "prev-n2",
      roadmap_id: ping9Roadmap.id,
      step_order: 20,
      title: "2단계: IP 클래스와 서브넷 빙하 경계",
      description: "IPv4 주소 체계와 서브넷 마스크 계산 및 디버깅을 수행합니다.",
      site_id: "ping9",
      site_slug: "ping9-edu",
      site_title: "Ping9 Edu",
      external_url: null,
      linked_lesson_id: "n1-classful-masks",
      estimated_hours: 2,
    },
    {
      id: "prev-n3",
      roadmap_id: ping9Roadmap.id,
      step_order: 30,
      title: "3단계: ARP 관측소 이웃 탐색",
      description: "MAC 주소 해석 과정과 ARP 테이블 동작 원리를 실습합니다.",
      site_id: "ping9",
      site_slug: "ping9-edu",
      site_title: "Ping9 Edu",
      external_url: null,
      linked_lesson_id: "n2-arp-neighbor",
      estimated_hours: 2,
    },
    {
      id: "prev-n4",
      roadmap_id: ping9Roadmap.id,
      step_order: 40,
      title: "4단계: VLAN 빙산 군도 분리 설계",
      description: "브로드캐스트 도메인 분리와 팀별 VLAN 구성 캡스톤을 완수합니다.",
      site_id: "ping9",
      site_slug: "ping9-edu",
      site_title: "Ping9 Edu",
      external_url: null,
      linked_lesson_id: "n3-vlan-split",
      estimated_hours: 2.5,
    },
  ];

  const mergedPing9 = mergeRoadmapSteps(
    ping9Steps,
    [
      {
        id: "prev-prog-n1",
        student_roadmap_id: "preview-sr-ping9",
        user_id: "preview-user",
        step_id: "prev-n1",
        custom_title: null,
        custom_description: null,
        custom_url: null,
        custom_order: null,
        status: "completed",
        due_date: null,
        student_note: "ICMP Echo 왕복 지연과 TTL 개념을 정리했습니다.",
        mentor_feedback: "남극 기지 1차 교신 통과 확인했습니다.",
        completed_at: "2026-11-18T10:00:00Z",
      },
      {
        id: "prev-prog-n2",
        student_roadmap_id: "preview-sr-ping9",
        user_id: "preview-user",
        step_id: "prev-n2",
        custom_title: null,
        custom_description: null,
        custom_url: null,
        custom_order: null,
        status: "in_progress",
        due_date: null,
        student_note: "CIDR /26 서브넷 분할 연습 중입니다.",
        mentor_feedback: "네트워크 ID와 브로드캐스트 주소를 함께 검증해 보세요.",
        completed_at: null,
      },
    ],
    new Set(["n1-first-ping"])
  );

  const sqlRoadmap: PortalRoadmap = {
    id: "preview-roadmap-sql",
    slug: "sql-database-foundation",
    title: "타불라 반도 SQL 데이터베이스 탐험",
    description:
      "관계형 데이터 조회(SELECT), 테이블 결합(JOIN), 집계(GROUP BY), 인덱스 최적화까지 완주하는 북부 기초 권역입니다.",
    level: "beginner",
    is_active: true,
  };

  const sqlSteps: PortalRoadmapStep[] = [
    {
      id: "prev-q1",
      roadmap_id: sqlRoadmap.id,
      step_order: 10,
      title: "1단계: SELECT 필터링과 정렬",
      description: "핵심 조건절과 정렬로 원하는 행을 정확히 조회합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 1.5,
    },
    {
      id: "prev-q2",
      roadmap_id: sqlRoadmap.id,
      step_order: 20,
      title: "2단계: JOIN 아치교 테이블 결합",
      description: "PK·FK 관계를 이해하고 INNER/LEFT JOIN을 설계합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2,
    },
    {
      id: "prev-q3",
      roadmap_id: sqlRoadmap.id,
      step_order: 30,
      title: "3단계: GROUP BY 집계와 HAVING",
      description: "대량 트랜잭션 데이터를 지표 단위로 요약합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2,
    },
    {
      id: "prev-q4",
      roadmap_id: sqlRoadmap.id,
      step_order: 40,
      title: "4단계: 인덱스 성소와 실행 계획 최적화",
      description: "복합 인덱스와 윈도우 함수로 실전 쿼리 캡스톤을 완료합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2.5,
    },
  ];

  const mergedSql = mergeRoadmapSteps(
    sqlSteps,
    sqlSteps.map((st, idx) => ({
      id: `prev-prog-q${idx + 1}`,
      student_roadmap_id: "preview-sr-sql",
      user_id: "preview-user",
      step_id: st.id,
      custom_title: null,
      custom_description: null,
      custom_url: null,
      custom_order: null,
      status: "completed",
      due_date: null,
      student_note: "실습 쿼리 검증 완료",
      mentor_feedback: idx === 3 ? "실행 계획 분석과 인덱스 설계가 매우 깔끔합니다." : null,
      completed_at: `2026-11-${String(10 + idx * 2).padStart(2, "0")}T12:00:00Z`,
    })),
    new Set()
  );

  const gitRoadmap: PortalRoadmap = {
    id: "preview-roadmap-git",
    slug: "git-version-control",
    title: "북극 Git 보관소 · Git 사용법 마일스톤",
    description:
      "북극 코드 보관소에서 로컬 커밋(init·add·commit), 브랜치 분기·병합, GitHub PR 협업, 충돌 해결과 릴리즈 태그까지 실전 Git 사용법을 익히는 기초 권역입니다.",
    level: "beginner",
    is_active: true,
  };

  const gitSteps: PortalRoadmapStep[] = [
    {
      id: "prev-g1",
      roadmap_id: gitRoadmap.id,
      step_order: 10,
      title: "1단계: Git 저장소 초기화와 첫 커밋 (init · add · commit)",
      description: "작업 디렉토리, 스테이징 영역, 커밋 히스토리의 3단계 흐름과 좋은 커밋 메시지를 익힙니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 1.5,
    },
    {
      id: "prev-g2",
      roadmap_id: gitRoadmap.id,
      step_order: 20,
      title: "2단계: 브랜치 분기와 안전한 병합 (branch · switch · merge)",
      description: "기능별 작업 브랜치를 생성하고 Fast-Forward 및 3-Way 병합 흐름을 실습합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2,
    },
    {
      id: "prev-g3",
      roadmap_id: gitRoadmap.id,
      step_order: 30,
      title: "3단계: 원격 저장소 연동과 Pull Request 협업 (push · pull · PR)",
      description: "GitHub 원격 저장소에 브랜치를 올리고 코드 리뷰와 PR 머지 절차를 수행합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2,
    },
    {
      id: "prev-g4",
      roadmap_id: gitRoadmap.id,
      step_order: 40,
      title: "4단계: 병합 충돌 해결과 되돌리기·릴리즈 (conflict · revert · tag)",
      description: "충돌 구간을 직접 해결하고 안전한 이력 복구(restore/revert) 및 버전 태그 캡스톤을 완수합니다.",
      site_id: null,
      external_url: null,
      linked_lesson_id: null,
      estimated_hours: 2.5,
    },
  ];

  const mergedGit = mergeRoadmapSteps(
    gitSteps,
    [
      {
        id: "prev-prog-g1",
        student_roadmap_id: "preview-sr-git",
        user_id: "preview-user",
        step_id: "prev-g1",
        custom_title: null,
        custom_description: null,
        custom_url: null,
        custom_order: null,
        status: "completed",
        due_date: null,
        student_note: "git status와 git log --oneline으로 커밋 이력을 확인했습니다.",
        mentor_feedback: "원자적 커밋 단위 구분이 깔끔합니다.",
        completed_at: "2026-11-20T09:30:00Z",
      },
      {
        id: "prev-prog-g2",
        student_roadmap_id: "preview-sr-git",
        user_id: "preview-user",
        step_id: "prev-g2",
        custom_title: null,
        custom_description: null,
        custom_url: null,
        custom_order: null,
        status: "completed",
        due_date: null,
        student_note: "feature 브랜치 생성 후 main에 merge 완료했습니다.",
        mentor_feedback: "핵심 2단계 완료! Git 버전 관리 탐험 자격이 자동 활성화되었습니다.",
        completed_at: "2026-11-23T14:00:00Z",
      },
      {
        id: "prev-prog-g3",
        student_roadmap_id: "preview-sr-git",
        user_id: "preview-user",
        step_id: "prev-g3",
        custom_title: null,
        custom_description: null,
        custom_url: null,
        custom_order: null,
        status: "in_progress",
        due_date: null,
        student_note: "팀 저장소 PR 리뷰 코멘트 반영 연습 중입니다.",
        mentor_feedback: null,
        completed_at: null,
      },
    ],
    new Set()
  );

  const bundles: StudentRoadmapBundle[] = [
    {
      assignment: {
        id: "preview-sr-ping9",
        user_id: "preview-user",
        roadmap_id: ping9Roadmap.id,
        class_id: null,
        status: "active",
        target_date: null,
        mentor_summary:
          "남극 Ping9 1단계 실습 통과를 확인했습니다. 2단계 서브넷 경계까지 마치고 다음 심화 대륙을 열어 보세요.",
      },
      roadmap: ping9Roadmap,
      steps: mergedPing9,
      stats: calculateRoadmapStats(mergedPing9),
    },
    {
      assignment: {
        id: "preview-sr-git",
        user_id: "preview-user",
        roadmap_id: gitRoadmap.id,
        class_id: null,
        status: "active",
        target_date: null,
        mentor_summary:
          "북극 Git 보관소 1·2단계(커밋·브랜치)를 완수했습니다. PR 협업과 충돌 해결 캡스톤까지 이어가 보세요.",
      },
      roadmap: gitRoadmap,
      steps: mergedGit,
      stats: calculateRoadmapStats(mergedGit),
    },
    {
      assignment: {
        id: "preview-sr-sql",
        user_id: "preview-user",
        roadmap_id: sqlRoadmap.id,
        class_id: null,
        status: "completed",
        target_date: null,
        mentor_summary:
          "타불라 반도 SQL 전 단계 완주 및 오프라인 실전 평가를 우수한 성적으로 통과했습니다.",
      },
      roadmap: sqlRoadmap,
      steps: mergedSql,
      stats: calculateRoadmapStats(mergedSql),
    },
  ];

  const certifications: PortalCertification[] = [
    {
      id: "preview-cert-sql-offline",
      user_id: "preview-user",
      roadmap_id: sqlRoadmap.id,
      realm_key: "sql",
      cert_tier: "offline_official",
      title: "컴파즈플레이 SQL 데이터 실전 공인인증",
      serial_code: "CP-OFF-2026-0104",
      capstone_title: "실전 비즈니스 데이터 모델링 & 쿼리 최적화",
      capstone_url: null,
      evaluator_name: "컴파즈플레이 수석 평가관",
      evaluation_venue: "컴파즈플레이 서울 오프라인 평가장",
      mentor_comment:
        "현장 실기 쿼리 설계 및 인덱스 튜닝 구술 검증을 모두 통과하여 공식 밀랍 봉인을 수여합니다.",
      issued_at: "2026-11-28T09:00:00Z",
    },
  ];

  return { bundles, certifications };
}

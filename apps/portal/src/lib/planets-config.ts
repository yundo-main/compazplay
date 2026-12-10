import {
  EXPLORER_REALMS,
  REALM_LANDFORMS,
  REALM_LANDFORM_BY_KEY,
  type RealmKey,
  type RealmLandform,
} from "./explorer-world.ts";
import {
  DEFAULT_REALM_UNITS,
  type EffectiveRealmManifest,
  type RealmControlStatus,
  type RealmUnitType,
} from "./realm-control.ts";
import {
  REKCAH_CREW_ROSTER,
  VOYAGE_PLANET_TARGETS,
  type ConstellationStar,
  type RekcahCrewId,
  type RekcahUnlockSource,
} from "./voyage.ts";

/**
 * 7대 행성 (지구 + 6대 길드 행성) 단일 SSOT 데이터 계층
 *
 * 기준 문서:
 * - packages/registry/STORYBOARD.md
 * - packages/registry/storyboard/02-landforms.md
 * - packages/registry/storyboard/06-earth.md
 * - packages/registry/storyboard/07-characters.md
 * - packages/registry/storyboard/08-planets.md
 * - packages/registry/storyboard/12-voyage.md
 */

export type PlanetKey =
  | "earth"
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export type GuildPlanetKey = Exclude<PlanetKey, "earth">;

export type PlanetGuildKey =
  | "security"
  | "infra"
  | "frontend"
  | "fullstack"
  | "data"
  | "ai";

export type GuildRankKey = "apprentice" | "journeyman" | "artisan" | "elder";

export const PLANET_ORDER: readonly PlanetKey[] = [
  "earth",
  "secura",
  "hexaris",
  "asciia",
  "boolia",
  "logica",
  "langlia",
] as const;

export const GUILD_PLANET_ORDER: readonly GuildPlanetKey[] = [
  "secura",
  "hexaris",
  "asciia",
  "boolia",
  "logica",
  "langlia",
] as const;

const VALID_PLANET_KEYS = new Set<string>(PLANET_ORDER);
const VALID_GUILD_PLANET_KEYS = new Set<string>(GUILD_PLANET_ORDER);

export function isValidPlanetKey(
  key: string | null | undefined,
): key is PlanetKey {
  return typeof key === "string" && VALID_PLANET_KEYS.has(key);
}

export function isGuildPlanetKey(
  key: string | null | undefined,
): key is GuildPlanetKey {
  return typeof key === "string" && VALID_GUILD_PLANET_KEYS.has(key);
}

export interface PlanetPalette {
  readonly bgFrom: string;
  readonly bgVia: string;
  readonly bgTo: string;
  readonly glowRgba: string;
  readonly oceanLight: string;
  readonly oceanMid: string;
  readonly oceanDark: string;
  readonly landLight: string;
  readonly landMid: string;
  readonly landDark: string;
  readonly landFill: string;
  readonly landStroke: string;
  readonly cloudFill: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly ringStroke: string;
  readonly badgeBg: string;
}

export interface PlanetStarSeaLayout {
  readonly cx: number;
  readonly cy: number;
  readonly radius: number;
  readonly ringTilt: number;
  readonly routeCtrlOffset: { readonly dx: number; readonly dy: number };
}

export interface PlanetHarbor {
  readonly name: string;
  readonly location: string;
  readonly description: string;
  readonly pinX: number;
  readonly pinY: number;
}

export interface PlanetAtlasPoint {
  readonly x: number;
  readonly y: number;
}

export interface PlanetAtlasOceanLabel {
  readonly label: string;
  readonly sub: string;
  readonly x: number;
  readonly y: number;
}

export interface PlanetAtlas2DConfig {
  readonly mapImage: string;
  readonly harborPos: PlanetAtlasPoint;
  readonly warpGatePos: PlanetAtlasPoint;
  readonly oceanLabel: PlanetAtlasOceanLabel;
}

export interface PlanetConstellation {
  readonly name: string;
  readonly latinName: string;
  readonly fullName: string;
  readonly angleDeg: number;
  readonly stars: readonly ConstellationStar[];
}

export interface PlanetCharacter {
  readonly id: string;
  readonly name: string;
  readonly englishName: string;
  readonly role: string;
  readonly location: string;
  readonly specialty: string;
  readonly quote: string;
  readonly realmKey?: RealmKey;
  readonly isGuildMaster?: boolean;
  readonly image?: string;
}

export interface PlanetMascot {
  readonly id: RekcahCrewId;
  readonly name: string;
  readonly englishName: string;
  readonly species: string;
  readonly planetKey: PlanetKey;
  readonly location: string;
  readonly unlockSource: RekcahUnlockSource;
  readonly unlockCondition: string;
  readonly greeting: string;
  readonly boardingLine: string;
  readonly image: string;
}

export interface PlanetCurriculumUnit {
  readonly unitKey: string;
  readonly unitType: RealmUnitType;
  readonly title: string;
  readonly summary: string;
  readonly sortOrder: number;
  readonly visible: boolean;
}

export interface PlanetContinentConfig {
  readonly realmKey: RealmKey;
  readonly planetKey: PlanetKey;
  readonly name: string;
  readonly englishName: string;
  readonly landform: RealmLandform;
  readonly landformLabel: string;
  readonly landformIcon: string;
  readonly travelVerb: string;
  readonly subject: string;
  readonly defaultStatus: RealmControlStatus;
  readonly defaultHref: string | null;
  readonly external: boolean;
  readonly coordinateLabel: string;
  readonly alignmentAngle: number;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly prereqs: readonly RealmKey[];
  readonly prereqText: string;
  readonly leadCharacterId: string;
  readonly characterIds: readonly string[];
  readonly curriculumUnits: readonly PlanetCurriculumUnit[];
  readonly capstoneRelicTitle: string;
  readonly capstoneRelicSummary: string;
  readonly stageCertTitle: string;
  readonly pinX: number;
  readonly pinY: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly atlasX: number;
  readonly atlasY: number;
}

export interface PlanetIntraRoute {
  readonly from: RealmKey;
  readonly to: RealmKey;
  readonly label?: string;
}

export interface EarthDomainSubLink {
  readonly id: string;
  readonly name: string;
  readonly subject: string;
  readonly characterId?: string;
  readonly href: string;
}

export interface EarthDomainConfig {
  readonly id:
    | "astrolabe-ring"
    | "dawn-peninsula"
    | "scholar-archipelago"
    | "guild-continent"
    | "expedition-plains"
    | "sanctuary-isle"
    | "mercenary-harbor";
  readonly name: string;
  readonly englishName: string;
  readonly terrainLabel: string;
  readonly landformIcon: string;
  readonly facilities: string;
  readonly roleSummary: string;
  readonly href: string | null;
  readonly status: RealmControlStatus;
  readonly realmControlKey?: string;
  readonly pinX: number;
  readonly pinY: number;
  readonly subLinks?: readonly EarthDomainSubLink[];
}

export interface PlanetConfig {
  readonly key: PlanetKey;
  readonly isEarth: boolean;
  readonly name: string;
  readonly shortName: string;
  readonly englishName: string;
  readonly etymology: string;
  readonly guildKey: PlanetGuildKey | null;
  readonly guildName: string;
  readonly guildMission: string;
  readonly guildMasterId: string | null;
  readonly overview: string;
  readonly routePath: string;
  readonly palette: PlanetPalette;
  readonly starSea: PlanetStarSeaLayout;
  readonly atlas2d: PlanetAtlas2DConfig;
  readonly harbor: PlanetHarbor;
  readonly constellation: PlanetConstellation | null;
  readonly characters: readonly PlanetCharacter[];
  readonly mascots: readonly PlanetMascot[];
  readonly continents: readonly PlanetContinentConfig[];
  readonly intraRoutes: readonly PlanetIntraRoute[];
  readonly earthDomains?: readonly EarthDomainConfig[];
}

export interface ResolvedContinentState {
  readonly realmKey: RealmKey;
  readonly planetKey: PlanetKey;
  readonly name: string;
  readonly englishName: string;
  readonly landform: RealmLandform;
  readonly landformLabel: string;
  readonly landformIcon: string;
  readonly travelVerb: string;
  readonly subject: string;
  readonly status: RealmControlStatus;
  readonly accessible: boolean;
  readonly isHidden: boolean;
  readonly href: string | null;
  readonly external: boolean;
  readonly noticeBanner: string | null;
  readonly coordinateLabel: string;
  readonly alignmentAngle: number;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly prereqs: readonly RealmKey[];
  readonly prereqText: string;
  readonly leadCharacterId: string;
  readonly characterIds: readonly string[];
  readonly units: readonly PlanetCurriculumUnit[];
  readonly capstoneRelicTitle: string;
  readonly capstoneRelicSummary: string;
  readonly stageCertTitle: string;
  readonly pinX: number;
  readonly pinY: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly atlasX: number;
  readonly atlasY: number;
  readonly progressPercent?: number;
}

export interface ResolvedPlanetState {
  readonly planet: PlanetConfig;
  readonly continents: readonly ResolvedContinentState[];
  readonly allContinents: readonly ResolvedContinentState[];
  readonly openCount: number;
  readonly totalCount: number;
  readonly isPlanetHidden: boolean;
  readonly isAdminView: boolean;
}

// ---------------------------------------------------------------------------
// 8파트너 마스코트 SSOT (07-characters.md · 12-voyage.md)
// ---------------------------------------------------------------------------

const MASCOT_META_BY_ID: Record<
  RekcahCrewId,
  {
    readonly englishName: string;
    readonly location: string;
    readonly unlockCondition: string;
    readonly greeting: string;
  }
> = {
  pingu: {
    englishName: "Pingu",
    location: "남극 Ping9 기지",
    unlockCondition: "지구 탐사 완주 (초보 탐험가 증명서)",
    greeting: "삐약! 남극 기지 통신 준비 완료! 함께 패킷을 날려 봐요!",
  },
  pully: {
    englishName: "Pully",
    location: "북극 Git 보관소",
    unlockCondition: "지구 탐사 완주 (초보 탐험가 증명서)",
    greeting: "영차! 원격 보관소에서 최신 기록 끌어왔어요!",
  },
  shelby: {
    englishName: "Shelby",
    location: "쉘리아 대륙 · 관문 성채",
    unlockCondition: "보안 길드 장인(Artisan) 인증",
    greeting: "천천히 가도 괜찮아요. 문단속은 꼼꼼하게!",
  },
  hexy: {
    englishName: "Hexy",
    location: "헬름스피어 군도",
    unlockCondition: "인프라 길드 장인(Artisan) 인증",
    greeting: "한 칸씩 쌓으면 튼튼한 벌집이 돼요. 윙윙!",
  },
  styley: {
    englishName: "Styley",
    location: "히페리아 대륙 · 제도 공방",
    unlockCondition: "프론트엔드 길드 장인(Artisan) 인증",
    greeting: "색 하나만 바꿔도 화면이 확 달라져요!",
  },
  stacky: {
    englishName: "Stacky",
    location: "톱니바퀴 조선소",
    unlockCondition: "풀스택 길드 장인(Artisan) 인증",
    greeting: "아래부터 차곡차곡! 통나무 하나도 허투루 안 쌓아요.",
  },
  query: {
    englishName: "Query",
    location: "메트리카 평원 · 측량 본부",
    unlockCondition: "데이터 길드 장인(Artisan) 인증",
    greeting: "모아 둔 도토리, 딱 필요한 것만 쏙 꺼내 올게요!",
  },
  llama: {
    englishName: "Llama",
    location: "랑글리아 항구",
    unlockCondition: "AI 길드 장인(Artisan) 인증",
    greeting: "짐은 가볍게, 토큰은 알뜰하게! 라마가 날라 줄게요.",
  },
};

export const PLANET_MASCOTS: readonly PlanetMascot[] = REKCAH_CREW_ROSTER.map(
  (crew) => {
    const meta = MASCOT_META_BY_ID[crew.id];
    return {
      id: crew.id,
      name: crew.name,
      englishName: meta.englishName,
      species: crew.species,
      planetKey: crew.planetKey as PlanetKey,
      location: meta.location,
      unlockSource: crew.unlockSource,
      unlockCondition: meta.unlockCondition,
      greeting: meta.greeting,
      boardingLine: crew.boardingLine,
      image: crew.image,
    };
  },
);

function getMascotsForPlanet(planetKey: PlanetKey): readonly PlanetMascot[] {
  return PLANET_MASCOTS.filter((m) => m.planetKey === planetKey);
}

// ---------------------------------------------------------------------------
// 별자리 헬퍼 (voyage.ts SSOT 연동)
// ---------------------------------------------------------------------------

function buildConstellation(planetKey: GuildPlanetKey): PlanetConstellation {
  const target = VOYAGE_PLANET_TARGETS.find((t) => t.key === planetKey);
  if (!target) {
    throw new Error(`Missing voyage target for guild planet: ${planetKey}`);
  }
  const match = target.constellationName.match(/^(.+?)\s*\((.+?)\)$/);
  const name = match ? match[1]!.trim() : target.constellationName;
  const latinName = match ? match[2]!.trim() : target.englishName;
  return {
    name,
    latinName,
    fullName: target.constellationName,
    angleDeg: target.angleDeg,
    stars: target.stars,
  };
}

// ---------------------------------------------------------------------------
// 대륙별 기본 커리큘럼 거점 요약 (DEFAULT_REALM_UNITS + 행성 커리큘럼 시드)
// ---------------------------------------------------------------------------

const EXTRA_CURRICULUM_UNITS: Partial<
  Record<RealmKey, readonly Omit<PlanetCurriculumUnit, "visible">[]>
> = {
  git: [
    { unitKey: "git-1", unitType: "chapter", title: "01 · 저장소 초기화 & 커밋 기록", summary: "git init, status, add, commit 항해일지 작성", sortOrder: 1 },
    { unitKey: "git-2", unitType: "chapter", title: "02 · 브랜치 분기와 병합(Merge)", summary: "branch, switch, merge 충돌 해결 실습", sortOrder: 2 },
    { unitKey: "git-3", unitType: "chapter", title: "03 · 원격 보관소 동기화(Pull/Push)", summary: "remote, fetch, pull, push 협업 흐름", sortOrder: 3 },
    { unitKey: "git-4", unitType: "chapter", title: "04 · PR 코드 리뷰 & 팀 브랜치 전략", summary: "Pull Request · Git Flow · 릴리즈 태그", sortOrder: 4 },
  ],
  network: [
    { unitKey: "net-1", unitType: "chapter", title: "01 · 패킷과 IP 주소 기초", summary: "IPv4 구조 · 서브넷 마스크 · Ping 진단", sortOrder: 1 },
    { unitKey: "net-2", unitType: "chapter", title: "02 · 스위칭과 ARP · VLAN 격리", summary: "MAC 테이블 · ARP 요청 · 멀티 VLAN 설계", sortOrder: 2 },
    { unitKey: "net-3", unitType: "chapter", title: "03 · 라우팅과 게이트웨이 항로", summary: "정적/동적 라우팅 · NAT · DNS 해석", sortOrder: 3 },
    { unitKey: "net-4", unitType: "chapter", title: "04 · TCP/UDP와 방화벽·VPN 기초", summary: "3-Way Handshake · 포트 제어 · 보안 터널", sortOrder: 4 },
  ],
  crypto: [
    { unitKey: "cry-1", unitType: "chapter", title: "01 · 해시·대칭키·공개키 원리", summary: "SHA-256 · AES · RSA · TLS Handshake", sortOrder: 1 },
    { unitKey: "cry-2", unitType: "chapter", title: "02 · 인증과 인가 (세션 · JWT · OAuth2)", summary: "토큰 서명 검증 · PKCE · 권한 경계 설계", sortOrder: 2 },
    { unitKey: "cry-3", unitType: "chapter", title: "03 · 웹 취약점 방어 (OWASP Top 10)", summary: "XSS · CSRF · SQL Injection 차단 실습", sortOrder: 3 },
  ],
  virtualization: [
    { unitKey: "virt-1", unitType: "chapter", title: "01 · 하이퍼바이저와 가상 머신 구조", summary: "Type 1 / Type 2 하이퍼바이저 · CPU/메모리 격리", sortOrder: 1 },
    { unitKey: "virt-2", unitType: "chapter", title: "02 · 가상 네트워크 브리지와 NAT", summary: "멀티 VM 격리망 · 포트 포워딩 설계", sortOrder: 2 },
    { unitKey: "virt-3", unitType: "chapter", title: "03 · 스냅샷 백업과 장애 복구", summary: "이미지 복제 · 상태 롤백 · 자원 할당", sortOrder: 3 },
  ],
  docker: [
    { unitKey: "doc-1", unitType: "chapter", title: "01 · 컨테이너 규격과 이미지 레이어", summary: "docker run, ps, logs, exec 기초 선적", sortOrder: 1 },
    { unitKey: "doc-2", unitType: "chapter", title: "02 · Dockerfile 멀티스테이지 빌드", summary: "캐시 최적화 · 경량 이미지 봉인", sortOrder: 2 },
    { unitKey: "doc-3", unitType: "chapter", title: "03 · 볼륨 영속성과 브리지 네트워크", summary: "데이터 볼륨 마운트 · 컨테이너 간 통신", sortOrder: 3 },
    { unitKey: "doc-4", unitType: "chapter", title: "04 · Docker Compose 멀티 컨테이너", summary: "웹·API·DB 스택 일괄 선언 및 기동", sortOrder: 4 },
  ],
  kubernetes: [
    { unitKey: "k8s-1", unitType: "chapter", title: "01 · Pod · ReplicaSet · Deployment", summary: "선언적 명세와 함대 진형 유지", sortOrder: 1 },
    { unitKey: "k8s-2", unitType: "chapter", title: "02 · Service와 Ingress 항로 관제", summary: "ClusterIP · LoadBalancer · 도메인 라우팅", sortOrder: 2 },
    { unitKey: "k8s-3", unitType: "chapter", title: "03 · Self-healing · Rolling Update · HPA", summary: "무중단 배포와 부하 기반 자동 확장", sortOrder: 3 },
    { unitKey: "k8s-4", unitType: "chapter", title: "04 · ConfigMap · Secret · Helm 차트", summary: "환경 분리와 패키지 배포 자동화", sortOrder: 4 },
  ],
  cloud: [
    { unitKey: "cld-1", unitType: "chapter", title: "01 · Multi-AZ VPC 네트워크 설계", summary: "퍼블릭/프라이빗 서브넷 · 라우팅 테이블", sortOrder: 1 },
    { unitKey: "cld-2", unitType: "chapter", title: "02 · 최소 권한 IAM과 클라우드 보안", summary: "역할(Role) 분리 · 보안 그룹 · 감사 로그", sortOrder: 2 },
    { unitKey: "cld-3", unitType: "chapter", title: "03 · 코드형 인프라(IaC)와 관측성", summary: "Terraform 선언적 구축 · 모니터링 알람", sortOrder: 3 },
  ],
  hyperia: [
    { unitKey: "hyp-1", unitType: "chapter", title: "01 · 시맨틱 HTML과 웹 접근성", summary: "문서 뼈대 · 랜드마크 · 키보드 포커스", sortOrder: 1 },
    { unitKey: "hyp-2", unitType: "chapter", title: "02 · 반응형 CSS (Flexbox · Grid · 토큰)", summary: "디자인 변수 · 유동 그리드 · 타이포그래피", sortOrder: 2 },
    { unitKey: "hyp-3", unitType: "chapter", title: "03 · 모던 JavaScript와 비동기 통신", summary: "ES6+ · DOM 이벤트 · Fetch API 실습", sortOrder: 3 },
  ],
  componenta: [
    { unitKey: "cmp-1", unitType: "chapter", title: "01 · 컴포넌트 합성과 Props 설계", summary: "재사용 UI 조각 · 단방향 데이터 흐름", sortOrder: 1 },
    { unitKey: "cmp-2", unitType: "chapter", title: "02 · React Hooks와 상태 관리", summary: "useState · useEffect · 커스텀 훅 패턴", sortOrder: 2 },
    { unitKey: "cmp-3", unitType: "chapter", title: "03 · 서버 상태 · 폼 검증 · 렌더링 최적화", summary: "비동기 캐싱 · 메모이제이션 · UI 테스트", sortOrder: 3 },
  ],
  cicd: [
    { unitKey: "ci-1", unitType: "chapter", title: "01 · CI 자동 검증 파이프라인", summary: "GitHub Actions · 린트 · 단위 테스트 자동화", sortOrder: 1 },
    { unitKey: "ci-2", unitType: "chapter", title: "02 · 빌드 아티팩트와 스테이징 검증", summary: "환경 변수 분리 · 프리뷰 배포 검수", sortOrder: 2 },
    { unitKey: "ci-3", unitType: "chapter", title: "03 · 무중단 배포(Blue/Green · Canary) & 롤백", summary: "점진적 트래픽 전환과 즉시 복구", sortOrder: 3 },
  ],
  serva: [
    { unitKey: "srv-1", unitType: "chapter", title: "01 · RESTful API 계약과 에러 표준", summary: "리소스 설계 · 상태 코드 · 입력 검증", sortOrder: 1 },
    { unitKey: "srv-2", unitType: "chapter", title: "02 · 관계형 DB 모델링과 트랜잭션", summary: "정규화 · 인덱스 · ACID 격리 수준", sortOrder: 2 },
    { unitKey: "srv-3", unitType: "chapter", title: "03 · 인증·캐싱·백엔드 성능 최적화", summary: "세션/JWT 인가 · 쿼리 튜닝 · Rate Limit", sortOrder: 3 },
  ],
  ml: [
    { unitKey: "ml-1", unitType: "chapter", title: "01 · 경사 하강법과 회귀·분류 모델", summary: "손실 함수 · 선형/로지스틱 회귀 · 트리 모델", sortOrder: 1 },
    { unitKey: "ml-2", unitType: "chapter", title: "02 · 교차 검증과 평가 지표 해석", summary: "정밀도·재현율 · F1 · ROC-AUC · 과적합 방지", sortOrder: 2 },
    { unitKey: "ml-3", unitType: "chapter", title: "03 · 피처 엔지니어링과 앙상블 튜닝", summary: "특성 스케일링 · 부스팅 · 하이퍼파라미터 탐색", sortOrder: 3 },
  ],
  agent: [
    { unitKey: "agt-1", unitType: "chapter", title: "01 · 프롬프트 설계와 구조화 출력", summary: "시스템 프롬프트 · 스키마 검증 · 컨텍스트 관리", sortOrder: 1 },
    { unitKey: "agt-2", unitType: "chapter", title: "02 · 도구 호출(Tool Calling)과 RAG 서고", summary: "외부 함수 바인딩 · 임베딩 검색 · 근거 인용", sortOrder: 2 },
    { unitKey: "agt-3", unitType: "chapter", title: "03 · LangGraph 상태 그래프와 멀티 에이전트", summary: "조건 분기 · 체크포인트 기억 · 실패 복구 오케스트레이션", sortOrder: 3 },
  ],
};

function getDefaultCurriculumUnits(
  realmKey: RealmKey,
): readonly PlanetCurriculumUnit[] {
  const fromControl = DEFAULT_REALM_UNITS[realmKey];
  if (fromControl && fromControl.length > 0) {
    return fromControl.map((u) => ({
      unitKey: u.unitKey,
      unitType: u.unitType,
      title: u.title,
      summary: u.summary,
      sortOrder: u.sortOrder,
      visible: true,
    }));
  }
  const extra = EXTRA_CURRICULUM_UNITS[realmKey] ?? [];
  return extra.map((u) => ({ ...u, visible: true }));
}

function makeContinent(params: {
  readonly realmKey: RealmKey;
  readonly planetKey: PlanetKey;
  readonly englishName: string;
  readonly subject?: string;
  readonly coordinateLabel: string;
  readonly alignmentAngle: number;
  readonly summary: string;
  readonly highlights: readonly string[];
  readonly leadCharacterId: string;
  readonly characterIds: readonly string[];
  readonly pinX: number;
  readonly pinY: number;
  readonly labelX: number;
  readonly labelY: number;
  readonly atlasX: number;
  readonly atlasY: number;
}): PlanetContinentConfig {
  const realm = EXPLORER_REALMS[params.realmKey];
  const landformKey = REALM_LANDFORM_BY_KEY[params.realmKey].landform;
  const landformMeta = REALM_LANDFORMS[landformKey];
  const defaultHref = realm.directSiteUrl ?? null;
  const defaultStatus: RealmControlStatus = defaultHref ? "open" : "coming_soon";
  const external = defaultHref ? /^https?:\/\//i.test(defaultHref) : false;

  return {
    realmKey: params.realmKey,
    planetKey: params.planetKey,
    name: realm.name,
    englishName: params.englishName,
    landform: landformKey,
    landformLabel: landformMeta.label,
    landformIcon: landformMeta.icon,
    travelVerb: landformMeta.travelVerb,
    subject: params.subject ?? realm.subject,
    defaultStatus,
    defaultHref,
    external,
    coordinateLabel: params.coordinateLabel,
    alignmentAngle: params.alignmentAngle,
    summary: params.summary,
    highlights: params.highlights,
    prereqs: realm.prereqs,
    prereqText: realm.prereqText,
    leadCharacterId: params.leadCharacterId,
    characterIds: params.characterIds,
    curriculumUnits: getDefaultCurriculumUnits(params.realmKey),
    capstoneRelicTitle: realm.capstoneRelicTitle,
    capstoneRelicSummary: realm.capstoneRelicSummary,
    stageCertTitle: realm.stageCertTitle,
    pinX: params.pinX,
    pinY: params.pinY,
    labelX: params.labelX,
    labelY: params.labelY,
    atlasX: params.atlasX,
    atlasY: params.atlasY,
  };
}

// ---------------------------------------------------------------------------
// 지구 영지 7곳 SSOT (06-earth.md · 02-landforms.md)
// ---------------------------------------------------------------------------

export const EARTH_DOMAINS: readonly EarthDomainConfig[] = [
  {
    id: "astrolabe-ring",
    name: "아스트롤라베 환성",
    englishName: "Astrolabe Ring",
    terrainLabel: "해상 성채",
    landformIcon: "✦",
    facilities: "출항 부두 · 워프게이트(앞바다)",
    roleSummary: "비나리아 대양 한가운데 자리한 지구의 중심 항구이자 리카호 출항지입니다.",
    href: "/",
    status: "open",
    pinX: 254,
    pinY: 250,
  },
  {
    id: "dawn-peninsula",
    name: "여명 반도",
    englishName: "Dawn Peninsula",
    terrainLabel: "반도 (환성 부속)",
    landformIcon: "◗",
    facilities: "나침반 광장 · 봉화 등대 언덕 · 장인의 공방 터 · 여명 출항 부두",
    roleSummary: "환성과 육로로 연결된 도보 입문 구역으로, 성향 진단과 길드 추천을 거쳐 첫 출항을 준비합니다.",
    href: "/expedition/nearfield",
    status: "open",
    realmControlKey: "nearfield",
    pinX: 190,
    pinY: 236,
  },
  {
    id: "scholar-archipelago",
    name: "학문 군도",
    englishName: "Scholar Archipelago",
    terrainLabel: "군도",
    landformIcon: "⁂",
    facilities: "피토니아 공방(Python · 인덴타) · 타불라 서고(SQL · 셀렉타)",
    roleSummary: "지구 공통 기초인 Python과 SQL을 순서 자유롭게 실습하는 학문 섬 묶음입니다.",
    href: "/python",
    status: "open",
    pinX: 320,
    pinY: 236,
    subLinks: [
      {
        id: "pythonia",
        name: "피토니아 공방",
        subject: "Python 3 기초 실습 (인덴타)",
        characterId: "indenta",
        href: "/python",
      },
      {
        id: "tabula",
        name: "타불라 서고",
        subject: "SQL 기초 실습 (셀렉타)",
        characterId: "selecta",
        href: "/expedition/nearfield#tabula",
      },
    ],
  },
  {
    id: "guild-continent",
    name: "길드 대륙",
    englishName: "Guild Continent",
    terrainLabel: "대륙",
    landformIcon: "⛰",
    facilities: "길드 전당 · 장인 시험장",
    roleSummary: "6대 길드 등록, 길드 의뢰 수락, 견습→기능공→장인 온라인 인증을 진행합니다.",
    href: "/guilds",
    status: "open",
    pinX: 174,
    pinY: 304,
  },
  {
    id: "expedition-plains",
    name: "원정 평원",
    englishName: "Expedition Plains",
    terrainLabel: "대륙 (평원)",
    landformIcon: "⛰",
    facilities: "탐험대 집결소 · 개척 기록판",
    roleSummary: "강사가 이끄는 원정대(반) 결성·합류와 정찰대 대항전 순위를 확인합니다.",
    href: "/muster",
    status: "open",
    pinX: 334,
    pinY: 304,
  },
  {
    id: "sanctuary-isle",
    name: "생츄어리 섬",
    englishName: "Sanctuary Isle",
    terrainLabel: "섬",
    landformIcon: "◉",
    facilities: "마스터 인증실 · 별의 회랑 · 그랜드마스터 전당",
    roleSummary: "장인 이상 탐험가를 위한 최상위 오프라인 인증 기관(마스터 ★1~★3 · 그랜드마스터)입니다.",
    href: "/sanctuary",
    status: "open",
    pinX: 254,
    pinY: 322,
  },
  {
    id: "mercenary-harbor",
    name: "용병 항구",
    englishName: "Mercenary Harbor",
    terrainLabel: "항구 도시",
    landformIcon: "◉",
    facilities: "용병 주점 (비활성 · 추후 개방)",
    roleSummary: "반 밖 자유 스터디그룹(용병단)을 결성하는 항구 도시로, 추후 개방 예정입니다.",
    href: null,
    status: "coming_soon",
    pinX: 186,
    pinY: 186,
  },
] as const;

// ---------------------------------------------------------------------------
// 7대 행성 단일 SSOT 레지스트리 (PLANETS_CONFIG)
// ---------------------------------------------------------------------------

export const PLANETS_CONFIG: Record<PlanetKey, PlanetConfig> = {
  earth: {
    key: "earth",
    isEarth: true,
    name: "지구",
    shortName: "지구",
    englishName: "Earth",
    etymology: "Binaria Ocean (공통 기초)",
    guildKey: null,
    guildName: "공통 기초 (무소속)",
    guildMission: "지구 탐사 · Python · SQL · 북극 Git · 남극 Ping9 · 워프게이트",
    guildMasterId: null,
    overview:
      "모든 탐험가가 처음 발을 딛는 공통 기초 행성입니다. 비나리아 대양의 아스트롤라베 환성을 중심으로 지구 영지 7곳과 남북 극지 기초 대륙이 펼쳐지며, 지구 탐사를 마치면 앞바다 석조 워프게이트에서 리카호를 타고 길드 행성으로 출항합니다.",
    routePath: "/planets/earth",
    palette: {
      bgFrom: "#0b171e",
      bgVia: "#11222b",
      bgTo: "#14110d",
      glowRgba: "rgba(240,201,122,0.14)",
      oceanLight: "#2c6175",
      oceanMid: "#194252",
      oceanDark: "#0c222b",
      landLight: "#e7d8b9",
      landMid: "#c9b186",
      landDark: "#8c744c",
      landFill: "#c9b186",
      landStroke: "#f0e3c6",
      cloudFill: "#d9ecf2",
      accent: "#f0c97a",
      accentSoft: "rgba(240,201,122,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#0d1b24",
    },
    starSea: {
      cx: 480,
      cy: 270,
      radius: 52,
      ringTilt: 0,
      routeCtrlOffset: { dx: 0, dy: 0 },
    },
    atlas2d: {
      mapImage: "/images/portal-world-map-v2.webp",
      harborPos: { x: 50, y: 50 },
      warpGatePos: { x: 50, y: 58 },
      oceanLabel: {
        label: "BINARIA OCEAN",
        sub: "비나리아 대양 · 공통 기초",
        x: 50,
        y: 22,
      },
    },
    harbor: {
      name: "아스트롤라베 환성 출항 부두 · 여명 출항 부두",
      location: "비나리아 대양 중심 · 앞바다 석조 워프게이트",
      description:
        "지구 탐사를 마친 탐험가가 핑구·풀리와 함께 리카호의 돛을 올리고 워프게이트를 통과하는 출발 항구입니다.",
      pinX: 254,
      pinY: 256,
    },
    constellation: null,
    characters: [
      {
        id: "hangyeol",
        name: "한결",
        englishName: "Hangyeol",
        role: "남극 기지 통신 지휘관",
        location: "남극 Ping9 기지",
        specialty: "기초 Ping · 서브넷 · 방화벽 · VPN · Cisco CLI",
        quote: "안정적인 통신망이 열려야 어떤 대륙으로의 항해도 안전하게 이어집니다.",
        realmKey: "network",
      },
      {
        id: "branca",
        name: "브랑카",
        englishName: "Branca",
        role: "버전 기록 보관관",
        location: "북극 Git 보관소 · 빙하 서고",
        specialty: "Git · 브랜치 전략 · 병합 · 협업 흐름",
        quote: "기록되지 않은 변경은 일어나지 않은 것과 같습니다. 커밋은 탐험가의 항해일지예요.",
        realmKey: "git",
      },
      {
        id: "indenta",
        name: "인덴타",
        englishName: "Indenta",
        role: "Python 공방 장인",
        location: "학문 군도 · 피토니아 공방",
        specialty: "Python 기초 · 자료형 · 함수 · 반복 작업 자동화",
        quote: "들여쓰기 한 칸에도 뜻이 있어요. 가지런한 코드가 길을 잃지 않습니다.",
      },
      {
        id: "selecta",
        name: "셀렉타",
        englishName: "Selecta",
        role: "SQL 서고 설계관",
        location: "학문 군도 · 타불라 서고",
        specialty: "SQL 기초 · SELECT · JOIN · 집계 · 테이블 설계",
        quote: "원하는 기록을 정확히 물으면, 서고는 언제나 답을 내어 줍니다.",
      },
    ],
    mascots: getMascotsForPlanet("earth"),
    continents: [
      makeContinent({
        realmKey: "git",
        planetKey: "earth",
        englishName: "Arctic Git Vault",
        subject: "Git 기초 · 브랜치 · PR 협업",
        coordinateLabel: "N-88° · ARCTIC GIT VAULT",
        alignmentAngle: 0,
        summary:
          "모든 개발 항해의 변경 기록을 안전하게 보관하는 북극 빙하 서고입니다. 커밋, 브랜치 분기·병합, 충돌 해결과 PR 협업 흐름을 익힙니다.",
        highlights: [
          "커밋 히스토리와 브랜치 분기·병합 기초",
          "원격 보관소 동기화(fetch · pull · push)",
          "팀 협업 Pull Request 및 충돌 해결 실습",
        ],
        leadCharacterId: "branca",
        characterIds: ["branca"],
        pinX: 254,
        pinY: 132,
        labelX: 254,
        labelY: 174,
        atlasX: 50,
        atlasY: 11,
      }),
      makeContinent({
        realmKey: "network",
        planetKey: "earth",
        englishName: "Antarctic Ping9 Station",
        subject: "네트워크 기초 · 패킷 · VLAN · 라우팅",
        coordinateLabel: "S-88° · ANTARCTIC PING9",
        alignmentAngle: 180,
        summary:
          "남극 빙하 기지에서 통신의 원리를 단계별로 훈련하는 기초 대륙입니다. IP 서브넷, ARP, VLAN 격리, 라우팅과 방화벽 기초를 다집니다.",
        highlights: [
          "IPv4 서브넷·ARP·스위칭 패킷 흐름 실습",
          "멀티 VLAN 격리 및 라우팅 경로 구성",
          "방화벽·VPN·네트워크 장애 진단 훈련",
        ],
        leadCharacterId: "hangyeol",
        characterIds: ["hangyeol"],
        pinX: 254,
        pinY: 382,
        labelX: 254,
        labelY: 422,
        atlasX: 50,
        atlasY: 89,
      }),
    ],
    intraRoutes: [],
    earthDomains: EARTH_DOMAINS,
  },

  secura: {
    key: "secura",
    isEarth: false,
    name: "시큐라 행성",
    shortName: "시큐라",
    englishName: "Secura",
    etymology: "Security (보안)",
    guildKey: "security",
    guildName: "보안 길드",
    guildMission: "리눅스 권한 · 서버 하드닝 · 암호화 · 웹 보안",
    guildMasterId: "cipher",
    overview:
      "Security(보안)에서 이름을 얻은 보안 길드의 요새 행성입니다. 리눅스 시스템의 내부 구조와 권한 체계, 그리고 현대 웹 보안·암호화 방어술을 실전 실습으로 단련합니다.",
    routePath: "/planets/secura",
    palette: {
      bgFrom: "#0b171d",
      bgVia: "#101e24",
      bgTo: "#14110d",
      glowRgba: "rgba(123,211,246,0.12)",
      oceanLight: "#2c586e",
      oceanMid: "#193847",
      oceanDark: "#0c1c24",
      landLight: "#d8cbb0",
      landMid: "#9db4ba",
      landDark: "#4e6d78",
      landFill: "#9eb89e",
      landStroke: "#d9ccb0",
      cloudFill: "#f4ebd9",
      accent: "#7bd3f6",
      accentSoft: "rgba(123,211,246,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#0d1b24",
    },
    starSea: {
      cx: 294,
      cy: 394,
      radius: 29,
      ringTilt: -18,
      routeCtrlOffset: { dx: -26, dy: 52 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-secura.webp",
      harborPos: { x: 23, y: 46 },
      warpGatePos: { x: 20, y: 62 },
      oceanLabel: {
        label: "SECURA",
        sub: "Security · 황동열쇠자리 (Clavis)",
        x: 65,
        y: 26,
      },
    },
    harbor: {
      name: "시큐라 검문 항구",
      location: "서북 방파제",
      description: "보안 길드의 입항 검문소이자 리카호가 닻을 내리는 요새 부두입니다.",
      pinX: 132,
      pinY: 252,
    },
    constellation: buildConstellation("secura"),
    characters: [
      {
        id: "cipher",
        name: "사이퍼",
        englishName: "Cipher",
        role: "암호 요새 수비대장 · 보안 길드장",
        location: "크립토스 요새섬 · 암호 성벽",
        specialty: "암호화 · 인증 · 웹 보안 · 침투 테스트",
        quote: "열쇠 없이 열리는 문은 문이 아니라 구멍입니다.",
        realmKey: "crypto",
        isGuildMaster: true,
        image: "/images/mentors/mentor-cipher.png",
      },
      {
        id: "root",
        name: "루트",
        englishName: "Root",
        role: "쉘 관문 수석 엔지니어",
        location: "쉘리아 대륙 · 관문 성채",
        specialty: "쉘 명령 · 파일 권한 · 프로세스 · 서버 하드닝",
        quote: "권한은 필요한 만큼만. 열쇠를 많이 가진 사람이 가장 위험합니다.",
        realmKey: "linux",
      },
    ],
    mascots: getMascotsForPlanet("secura"),
    continents: [
      makeContinent({
        realmKey: "linux",
        planetKey: "secura",
        englishName: "Shellia Continent",
        subject: "리눅스 · 쉘 실습 · 권한 및 프로세스",
        coordinateLabel: "W-32° N · SHELLIA BASTION",
        alignmentAngle: -28,
        summary:
          "브라우저 리눅스 터미널에서 파일시스템, 권한(chmod/chown), 파이프라인, 프로세스 및 네트워크 진단을 직접 실행하는 실전 대륙입니다.",
        highlights: [
          "10개 챕터 단계별 리눅스 명령어 실습",
          "파일 권한·사용자 계정·프로세스 제어 훈련",
          "서버 하드닝 및 쉘 스크립트 기초",
        ],
        leadCharacterId: "root",
        characterIds: ["root"],
        pinX: 204,
        pinY: 202,
        labelX: 204,
        labelY: 266,
        atlasX: 39,
        atlasY: 34,
      }),
      makeContinent({
        realmKey: "crypto",
        planetKey: "secura",
        englishName: "Kryptos Isle",
        subject: "웹 보안 · 인증 · 암호화 · 침투 테스트",
        coordinateLabel: "E-38° S · KRYPTOS CITADEL",
        alignmentAngle: 44,
        summary:
          "Cryptography(암호화)에서 이름을 딴 요새섬입니다. JWT·OAuth2 인증 흐름, 대칭/비대칭 암호화, OWASP 주요 웹 취약점 방어를 집중 수련합니다.",
        highlights: [
          "해시·대칭키·공개키·TLS Handshake 원리",
          "JWT·세션·OAuth2 인증 취약점 분석",
          "XSS·CSRF·SQL Injection 방어 실습",
        ],
        leadCharacterId: "cipher",
        characterIds: ["cipher"],
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
        atlasX: 66,
        atlasY: 54,
      }),
    ],
    intraRoutes: [{ from: "linux", to: "crypto", label: "보안 심화 항로" }],
  },

  hexaris: {
    key: "hexaris",
    isEarth: false,
    name: "헥사리스 행성",
    shortName: "헥사리스",
    englishName: "Hexaris",
    etymology: "Hexadecimal (16진수)",
    guildKey: "infra",
    guildName: "인프라 길드",
    guildMission: "가상화 · 컨테이너 · 오케스트레이션 · 클라우드 구축",
    guildMasterId: "helm",
    overview:
      "Hexadecimal(16진수)에서 이름을 얻은 인프라 길드의 거대 행성입니다. 가상화·Docker·Kubernetes·클라우드에 이르는 4대 인프라 대륙이 유기적으로 연결되어 있습니다.",
    routePath: "/planets/hexaris",
    palette: {
      bgFrom: "#19130c",
      bgVia: "#1d160f",
      bgTo: "#120e0a",
      glowRgba: "rgba(230,184,106,0.13)",
      oceanLight: "#6f4e25",
      oceanMid: "#473116",
      oceanDark: "#211609",
      landLight: "#efd9b1",
      landMid: "#c99b59",
      landDark: "#87602b",
      landFill: "#d6b372",
      landStroke: "#f4ebd9",
      cloudFill: "#ede2cc",
      accent: "#e6b86a",
      accentSoft: "rgba(230,184,106,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#1b140d",
    },
    starSea: {
      cx: 162,
      cy: 204,
      radius: 31,
      ringTilt: 16,
      routeCtrlOffset: { dx: -22, dy: -56 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-hexaris.webp",
      harborPos: { x: 75, y: 30 },
      warpGatePos: { x: 76, y: 58 },
      oceanLabel: {
        label: "HEXARIS",
        sub: "Hexadecimal · 육각함대자리 (Hexa)",
        x: 48,
        y: 44,
      },
    },
    harbor: {
      name: "컨테이너 자유항 외항",
      location: "동북 부두",
      description: "규격 화물과 인프라 함대가 집결하는 헥사리스의 리카호 정박지입니다.",
      pinX: 368,
      pinY: 186,
    },
    constellation: buildConstellation("hexaris"),
    characters: [
      {
        id: "helm",
        name: "헬름",
        englishName: "Helm",
        role: "대함대 총조타수 · 인프라 길드장",
        location: "헬름스피어 군도",
        specialty: "Kubernetes · Pod/Deployment · Ingress · Self-healing · HPA",
        quote: "배 한 척이 파도에 흔들려도 함대의 진형은 스스로 복구되어야 합니다.",
        realmKey: "kubernetes",
        isGuildMaster: true,
        image: "/images/mentors/mentor-helm.png",
      },
      {
        id: "vern",
        name: "베른",
        englishName: "Vern",
        role: "가상화 격벽 장인장",
        location: "미러포지 계곡",
        specialty: "하이퍼바이저 · 멀티 VM · 브리지 네트워크 · 스냅샷 복구",
        quote: "견고한 격벽 하나가 한 채의 대장간을 열 개의 안전한 작업실로 바꿉니다.",
        realmKey: "virtualization",
      },
      {
        id: "doke",
        name: "도크",
        englishName: "Doke",
        role: "항만 하역감독관",
        location: "컨테이너 자유항",
        specialty: "Dockerfile · 이미지 레이어 · 볼륨 · Docker Compose",
        quote: "어느 항구에 내려도 똑같이 굴러가게 봉인하는 것, 그게 규격 화물의 힘입니다.",
        realmKey: "docker",
      },
      {
        id: "aera",
        name: "아에라",
        englishName: "Aera",
        role: "운해 측량총감",
        location: "스트라투스 고원",
        specialty: "클라우드 아키텍처 · Multi-AZ VPC · 최소권한 IAM · IaC",
        quote: "성채를 직접 쌓기 전에 구름 위 설계도 한 장으로 영지 전체를 재현할 수 있어야 합니다.",
        realmKey: "cloud",
      },
    ],
    mascots: getMascotsForPlanet("hexaris"),
    continents: [
      makeContinent({
        realmKey: "virtualization",
        planetKey: "hexaris",
        englishName: "Mirrorforge Valley",
        subject: "가상화 · 하이퍼바이저 · VM 격리",
        coordinateLabel: "W-44° N · MIRRORFORGE",
        alignmentAngle: -42,
        summary:
          "물리 하드웨어 위에 독립된 가상 머신과 격리 네트워크를 벼려내는 하이퍼바이저 수련 대륙입니다.",
        highlights: [
          "Type 1 / Type 2 하이퍼바이저 구조 이해",
          "가상 네트워크 브리지 및 스냅샷 복구",
          "CPU·메모리 자원 격리와 VM 운영 기초",
        ],
        leadCharacterId: "vern",
        characterIds: ["vern"],
        pinX: 184,
        pinY: 186,
        labelX: 184,
        labelY: 236,
        atlasX: 30,
        atlasY: 31,
      }),
      makeContinent({
        realmKey: "docker",
        planetKey: "hexaris",
        englishName: "Cratehaven Port",
        subject: "Docker · 컨테이너 패키징 · Compose",
        coordinateLabel: "E-28° N · CRATEHAVEN",
        alignmentAngle: 26,
        summary:
          "애플리케이션과 실행 환경을 표준 규격 컨테이너에 봉인해 어디서나 동일하게 선적하는 자유무역항입니다.",
        highlights: [
          "Dockerfile 멀티스테이지 빌드 최적화",
          "볼륨 마운트와 브리지 네트워크 구성",
          "Docker Compose 기반 멀티 컨테이너 스택",
        ],
        leadCharacterId: "doke",
        characterIds: ["doke"],
        pinX: 302,
        pinY: 188,
        labelX: 302,
        labelY: 242,
        atlasX: 62,
        atlasY: 31,
      }),
      makeContinent({
        realmKey: "kubernetes",
        planetKey: "hexaris",
        englishName: "Helmsphere Fleet",
        subject: "Kubernetes · 오케스트레이션 · 자가 치유",
        coordinateLabel: "W-26° S · HELMSPHERE",
        alignmentAngle: -125,
        summary:
          "수많은 Pod와 Service, Ingress 함대를 선언적 명세로 지휘하고 무중단 배포와 자동 확장을 조율하는 군도입니다.",
        highlights: [
          "Pod · Deployment · Service · Ingress 아키텍처",
          "Self-healing · Rolling Update · HPA 자동 확장",
          "ConfigMap · Secret · Helm 차트 배포",
        ],
        leadCharacterId: "helm",
        characterIds: ["helm"],
        pinX: 190,
        pinY: 314,
        labelX: 190,
        labelY: 372,
        atlasX: 36,
        atlasY: 57,
      }),
      makeContinent({
        realmKey: "cloud",
        planetKey: "hexaris",
        englishName: "Stratus Highlands",
        subject: "클라우드 아키텍처 · VPC · IaC",
        coordinateLabel: "E-36° S · STRATUS",
        alignmentAngle: 132,
        summary:
          "구름 위의 고원에서 고가용성 VPC 네트워크, 서버리스, 코드형 인프라(IaC)와 관측 체계를 설계합니다.",
        highlights: [
          "VPC · 서브넷 · 로드밸런서 고가용성 설계",
          "IAM 최소 권한 원칙과 클라우드 보안",
          "Terraform 기반 코드형 인프라(IaC) 자동화",
        ],
        leadCharacterId: "aera",
        characterIds: ["aera"],
        pinX: 312,
        pinY: 314,
        labelX: 312,
        labelY: 372,
        atlasX: 64,
        atlasY: 56,
      }),
    ],
    intraRoutes: [
      { from: "virtualization", to: "docker", label: "컨테이너화" },
      { from: "docker", to: "kubernetes", label: "함대 편성" },
      { from: "kubernetes", to: "cloud", label: "운해 등정" },
    ],
  },

  asciia: {
    key: "asciia",
    isEarth: false,
    name: "아스키아 행성",
    shortName: "아스키아",
    englishName: "Asciia",
    etymology: "ASCII (문자 코드)",
    guildKey: "frontend",
    guildName: "프론트엔드 길드",
    guildMission: "HTML · CSS · JavaScript · React 컴포넌트 아키텍처",
    guildMasterId: "marka",
    overview:
      "ASCII(문자 코드)에서 이름을 얻은 프론트엔드 길드의 해양 행성입니다. 시맨틱 웹 표준에서 시작해 반응형 레이아웃, 모던 JavaScript, React 상태 관리까지 익힙니다.",
    routePath: "/planets/asciia",
    palette: {
      bgFrom: "#0b1821",
      bgVia: "#101f29",
      bgTo: "#14110d",
      glowRgba: "rgba(138,215,245,0.12)",
      oceanLight: "#2e6485",
      oceanMid: "#1a4058",
      oceanDark: "#0c1f2c",
      landLight: "#e3d6bc",
      landMid: "#9bc1d1",
      landDark: "#4c7285",
      landFill: "#94bec2",
      landStroke: "#e6dbc3",
      cloudFill: "#f4ebd9",
      accent: "#8ad7f5",
      accentSoft: "rgba(138,215,245,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#0d1b24",
    },
    starSea: {
      cx: 318,
      cy: 96,
      radius: 28,
      ringTilt: -22,
      routeCtrlOffset: { dx: -44, dy: -26 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-asciia.webp",
      harborPos: { x: 22, y: 44 },
      warpGatePos: { x: 22, y: 60 },
      oceanLabel: {
        label: "ASCIIA",
        sub: "ASCII · 문자격자자리 (Glyphos)",
        x: 66,
        y: 26,
      },
    },
    harbor: {
      name: "히페리아 제도 부두",
      location: "서쪽 연안",
      description: "색 잉크와 격자 제도판이 늘어선 프론트엔드 길드의 정박 부두입니다.",
      pinX: 128,
      pinY: 224,
    },
    constellation: buildConstellation("asciia"),
    characters: [
      {
        id: "marka",
        name: "마르카",
        englishName: "Marka",
        role: "하이퍼텍스트 제도사 · 프론트엔드 길드장",
        location: "히페리아 대륙 · 제도 공방",
        specialty: "HTML · CSS · JavaScript · 반응형 화면",
        quote: "구조가 탄탄해야 꾸밈도 빛납니다. 먼저 뼈대를, 그다음 옷을.",
        realmKey: "hyperia",
        isGuildMaster: true,
        image: "/images/mentors/mentor-marka.png",
      },
      {
        id: "kit",
        name: "킷",
        englishName: "Kit",
        role: "컴포넌트 조립 장인",
        location: "컴포넨타 군도 · 조립 부두",
        specialty: "React 컴포넌트 · Props · 상태 관리 · 재사용 설계",
        quote: "작은 조각을 잘 만들면, 어떤 성채든 다시 쌓을 수 있어요.",
        realmKey: "componenta",
      },
    ],
    mascots: getMascotsForPlanet("asciia"),
    continents: [
      makeContinent({
        realmKey: "hyperia",
        planetKey: "asciia",
        englishName: "Hyperia Continent",
        subject: "HTML · CSS · JavaScript 웹 표준",
        coordinateLabel: "W-28° N · HYPERIA",
        alignmentAngle: -26,
        summary:
          "HyperText에서 이름을 딴 웹 기초 대륙입니다. 시맨틱 HTML, Flexbox/Grid 반응형 CSS, DOM과 비동기 JavaScript를 깊이 다룹니다.",
        highlights: [
          "웹 접근성과 시맨틱 마크업 설계",
          "CSS 레이아웃 · 타이포그래피 · 디자인 토큰",
          "ES6+ · DOM 이벤트 · Fetch 비동기 통신",
        ],
        leadCharacterId: "marka",
        characterIds: ["marka"],
        pinX: 204,
        pinY: 200,
        labelX: 204,
        labelY: 264,
        atlasX: 38,
        atlasY: 35,
      }),
      makeContinent({
        realmKey: "componenta",
        planetKey: "asciia",
        englishName: "Componenta Archipelago",
        subject: "React 컴포넌트 · 훅 · 상태 관리",
        coordinateLabel: "E-36° S · COMPONENTA",
        alignmentAngle: 42,
        summary:
          "Component에서 이름을 딴 섬들의 군도입니다. 재사용 가능한 컴포넌트 합성, 단방향 데이터 흐름, 전역 상태 관리와 성능 최적화를 익힙니다.",
        highlights: [
          "React 컴포넌트 설계와 Props/State 흐름",
          "커스텀 훅 · 서버 상태 · 폼 검증 패턴",
          "렌더링 최적화와 테스트 주도 UI 구축",
        ],
        leadCharacterId: "kit",
        characterIds: ["kit"],
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
        atlasX: 66,
        atlasY: 52,
      }),
    ],
    intraRoutes: [{ from: "hyperia", to: "componenta", label: "컴포넌트 항로" }],
  },

  boolia: {
    key: "boolia",
    isEarth: false,
    name: "불리아 행성",
    shortName: "불리아",
    englishName: "Boolia",
    etymology: "Boolean (참/거짓)",
    guildKey: "fullstack",
    guildName: "풀스택 길드",
    guildMission: "요구사항 → 설계 → 서버/API 구현 → CI/CD 자동 배포",
    guildMasterId: "archim",
    overview:
      "Boolean(참/거짓)에서 이름을 얻은 풀스택 길드의 행성입니다. 청사진 군도의 SW 공학 설계부터 세르바 대륙의 서버·API, 톱니바퀴 조선소의 CI/CD까지 전 주기를 수련합니다.",
    routePath: "/planets/boolia",
    palette: {
      bgFrom: "#18140d",
      bgVia: "#1d170f",
      bgTo: "#120e0a",
      glowRgba: "rgba(240,201,122,0.13)",
      oceanLight: "#695226",
      oceanMid: "#433417",
      oceanDark: "#1f180a",
      landLight: "#f2dfb8",
      landMid: "#cfa861",
      landDark: "#8c692e",
      landFill: "#d7b978",
      landStroke: "#f4ebd9",
      cloudFill: "#ede2cc",
      accent: "#f0c97a",
      accentSoft: "rgba(240,201,122,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#1b150d",
    },
    starSea: {
      cx: 652,
      cy: 96,
      radius: 30,
      ringTilt: 20,
      routeCtrlOffset: { dx: 46, dy: -26 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-boolia.webp",
      harborPos: { x: 50, y: 42 },
      warpGatePos: { x: 23, y: 56 },
      oceanLabel: {
        label: "BOOLIA",
        sub: "Boolean · 청사진천칭자리 (Libra)",
        x: 50,
        y: 23,
      },
    },
    harbor: {
      name: "불리아 청사진 항구",
      location: "중앙 내해",
      description: "청사진 군도·톱니바퀴 조선소·세르바 대륙 세 항로가 교차하는 내해 부두입니다.",
      pinX: 254,
      pinY: 254,
    },
    constellation: buildConstellation("boolia"),
    characters: [
      {
        id: "archim",
        name: "아르킴",
        englishName: "Archim",
        role: "수석 아키텍트 · 풀스택 길드장",
        location: "청사진 군도 · 청사진 본성",
        specialty: "SW 공학 총괄 · 아키텍처 · 디자인 패턴",
        quote: "견고한 성채는 벽돌을 쌓기 전, 제도판 위의 청사진에서 이미 결정됩니다.",
        realmKey: "sweng",
        isGuildMaster: true,
        image: "/images/mentors/mentor-archim.png",
      },
      {
        id: "sera",
        name: "세라",
        englishName: "Sera",
        role: "수석 요구사항 기록관 · BA",
        location: "청사진 군도 · 요구사항 항구",
        specialty: "요구사항 공학 · BRD/SRS · 변경 통제",
        quote: "모호한 문장 한 줄이 개발 후반에는 열 배의 재작업 비용으로 돌아옵니다.",
        realmKey: "sweng",
      },
      {
        id: "marcus",
        name: "마르쿠스",
        englishName: "Marcus",
        role: "공정 항해사 · 애자일 함장",
        location: "청사진 군도 · 공정의 조선소",
        specialty: "SDLC · 애자일 스크럼 · 리스크·배포 전략",
        quote: "바다의 풍랑을 통제할 순 없지만, 짧은 항해와 빠른 회고로 돛의 각도는 바꿀 수 있습니다.",
        realmKey: "sweng",
      },
      {
        id: "lin",
        name: "린",
        englishName: "Lin",
        role: "설계 제도사 · UML/QA 감찰관",
        location: "청사진 군도 · 제도의 천문대",
        specialty: "UML 2.5 · 객체지향 설계 · 테스트 자동화",
        quote: "좋은 다이어그램은 백 페이지의 구두 설명보다 정확하게 팀의 합의를 이끌어냅니다.",
        realmKey: "sweng",
      },
      {
        id: "cog",
        name: "코그",
        englishName: "Cog",
        role: "공정 자동화 기사",
        location: "톱니바퀴 조선소",
        specialty: "CI/CD 파이프라인 · 자동 테스트 · 무중단 배포 · 롤백",
        quote: "손으로 반복하는 배포는 실수를 부르지만, 잘 맞물린 톱니는 새벽에도 흔들리지 않습니다.",
        realmKey: "cicd",
      },
      {
        id: "porta",
        name: "포르타",
        englishName: "Porta",
        role: "서버 관문 관리관",
        location: "세르바 대륙 · 관문 성채",
        specialty: "서버 · REST API · 인증 · DB 연동",
        quote: "모든 요청에는 응답이 있어야 합니다. 침묵하는 서버는 닫힌 성문보다 나빠요.",
        realmKey: "serva",
      },
    ],
    mascots: getMascotsForPlanet("boolia"),
    continents: [
      makeContinent({
        realmKey: "sweng",
        planetKey: "boolia",
        englishName: "Blueprint Archipelago",
        subject: "소프트웨어 공학 · SRS · SDLC · UML · 디자인 패턴",
        coordinateLabel: "W-30° N · BLUEPRINT",
        alignmentAngle: -34,
        summary:
          "6개 영지를 순회하며 요구사항 분석, 애자일 SDLC, 객체지향 UML 설계, 디자인 패턴과 품질 관리를 전략 시뮬레이션으로 체득하는 운영 중 아카데미입니다.",
        highlights: [
          "6개 영지 전략 의사결정(명세·일정·예산·품질)",
          "SRS · UML · SOLID · 디자인 패턴 심화 도감",
          "실무 시나리오 기반 아키텍처 트레이드오프 훈련",
        ],
        leadCharacterId: "archim",
        characterIds: ["archim", "sera", "marcus", "lin"],
        pinX: 198,
        pinY: 194,
        labelX: 198,
        labelY: 254,
        atlasX: 34,
        atlasY: 32,
      }),
      makeContinent({
        realmKey: "cicd",
        planetKey: "boolia",
        englishName: "Clockwork Foundry",
        subject: "CI/CD · 자동화 테스트 · 무중단 배포",
        coordinateLabel: "E-32° N · CLOCKWORK",
        alignmentAngle: 32,
        summary:
          "코드 커밋부터 자동 테스트, 빌드, 스테이징 검증, 카나리 배포와 즉시 롤백까지 황동 톱니처럼 정교한 파이프라인을 구축하는 독립 조선소 섬입니다.",
        highlights: [
          "GitHub Actions 기반 CI 자동 검증 파이프라인",
          "무중단 배포(Blue/Green · Canary) 전략",
          "배포 장애 감지 및 자동 롤백 체계",
        ],
        leadCharacterId: "cog",
        characterIds: ["cog"],
        pinX: 312,
        pinY: 194,
        labelX: 312,
        labelY: 252,
        atlasX: 68,
        atlasY: 33,
      }),
      makeContinent({
        realmKey: "serva",
        planetKey: "boolia",
        englishName: "Serva Continent",
        subject: "서버 · REST API · 트랜잭션 · DB 연동",
        coordinateLabel: "S-12° · SERVA",
        alignmentAngle: 175,
        summary:
          "Server에서 이름을 딴 백엔드 대륙입니다. RESTful API 설계, 인증·인가, 데이터베이스 트랜잭션과 캐싱 전략을 다룹니다.",
        highlights: [
          "REST API 계약 설계와 에러 핸들링 표준",
          "관계형 DB 모델링 · 인덱스 · 트랜잭션 격리",
          "성능 병목 진단 및 백엔드 보안 방어",
        ],
        leadCharacterId: "porta",
        characterIds: ["porta"],
        pinX: 244,
        pinY: 322,
        labelX: 244,
        labelY: 382,
        atlasX: 51,
        atlasY: 59,
      }),
    ],
    intraRoutes: [
      { from: "sweng", to: "serva", label: "백엔드 구현" },
      { from: "sweng", to: "cicd", label: "자동 배포" },
    ],
  },

  logica: {
    key: "logica",
    isEarth: false,
    name: "로지카 행성",
    shortName: "로지카",
    englishName: "Logica",
    etymology: "Logic (논리)",
    guildKey: "data",
    guildName: "데이터 길드",
    guildMission: "EDA · 통계 추론 · 가설검정 · 회귀 · 의사결정 대시보드",
    guildMasterId: "kepler",
    overview:
      "Logic(논리)에서 이름을 얻은 데이터 길드의 행성입니다. 넓은 메트리카 평원 전역에서 탐색적 데이터 분석, 확률·통계, A/B 검정과 의사결정 리포팅을 수련합니다.",
    routePath: "/planets/logica",
    palette: {
      bgFrom: "#0b1a18",
      bgVia: "#10211e",
      bgTo: "#14110d",
      glowRgba: "rgba(126,227,202,0.13)",
      oceanLight: "#25665a",
      oceanMid: "#154038",
      oceanDark: "#0a211d",
      landLight: "#e5dec8",
      landMid: "#94c4b5",
      landDark: "#457567",
      landFill: "#8cc2ab",
      landStroke: "#e7dec8",
      cloudFill: "#f4ebd9",
      accent: "#7ee3ca",
      accentSoft: "rgba(126,227,202,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#0d1f1c",
    },
    starSea: {
      cx: 804,
      cy: 222,
      radius: 28,
      ringTilt: -15,
      routeCtrlOffset: { dx: 24, dy: -48 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-logica.webp",
      harborPos: { x: 27, y: 56 },
      warpGatePos: { x: 75, y: 52 },
      oceanLabel: {
        label: "LOGICA",
        sub: "Logic · 측량컴퍼스자리 (Metrica)",
        x: 50,
        y: 24,
      },
    },
    harbor: {
      name: "측량 본부 연안 부두",
      location: "서남 해안",
      description: "데이터 길드의 관측 장비를 하역하고 메트리카 평원으로 진입하는 부두입니다.",
      pinX: 158,
      pinY: 312,
    },
    constellation: buildConstellation("logica"),
    characters: [
      {
        id: "kepler",
        name: "케플러",
        englishName: "Kepler",
        role: "수석 데이터 전략가 · 데이터 길드장",
        location: "메트리카 평원 · 측량 본부",
        specialty: "분석 설계 · 통계 직관 · 데이터 거버넌스",
        quote: "좋은 질문 없이 수집한 수백만 건의 로그는 통찰이 아니라 소음일 뿐입니다.",
        realmKey: "data",
        isGuildMaster: true,
        image: "/images/mentors/mentor-kepler.png",
      },
      {
        id: "yuna",
        name: "유나",
        englishName: "Yuna",
        role: "수석 탐색 분석관 · EDA 정찰대장",
        location: "메트리카 평원 · EDA 분지 · 정제 공방",
        specialty: "NumPy · Pandas · EDA · 데이터 정제",
        quote: "평균 하나만 보고 결론 내리지 마세요. 분포와 결측치 속에 진짜 이야기가 숨어 있습니다.",
        realmKey: "data",
      },
      {
        id: "theo",
        name: "테오",
        englishName: "Theo",
        role: "수리 통계관 · 가설 심판관",
        location: "메트리카 평원 · 가설 심판소 · 회귀 관측탑",
        specialty: "가설검정 · A/B 테스트 · 회귀분석 · 정규화",
        quote: "우연과 유의미한 차이를 가르는 것은 직감이 아니라 p-value와 검정력입니다.",
        realmKey: "data",
      },
      {
        id: "clara",
        name: "클라라",
        englishName: "Clara",
        role: "시각화 총괄 · 대시보드 제도사",
        location: "메트리카 평원 · 대시보드 총사령부",
        specialty: "KPI 설계 · 데이터 시각화 · 의사결정 대시보드",
        quote: "최고의 대시보드는 차트를 많이 채운 화면이 아니라, 의사결정자가 5초 안에 행동을 정할 수 있는 화면입니다.",
        realmKey: "data",
      },
    ],
    mascots: getMascotsForPlanet("logica"),
    continents: [
      makeContinent({
        realmKey: "data",
        planetKey: "logica",
        englishName: "Metrica Plains",
        subject: "EDA · 통계 · 가설검정 · 회귀 · 지표 대시보드",
        coordinateLabel: "0° EQ · METRICA PLAINS",
        alignmentAngle: 0,
        summary:
          "탐색적 데이터 분석(EDA)부터 분포 해석, 가설검정·A/B 테스트, 회귀 분석과 의사결정 대시보드까지 6개 영지를 순회하는 운영 중 데이터 분석 아카데미입니다.",
        highlights: [
          "6개 영지 전략 의사결정(정확도·해석력·속도·신뢰도)",
          "결측치·이상치 진단 및 통계 검정 심화 도감",
          "실무 지표 대시보드와 실험 설계 케이스 스터디",
        ],
        leadCharacterId: "kepler",
        characterIds: ["kepler", "yuna", "theo", "clara"],
        pinX: 254,
        pinY: 248,
        labelX: 254,
        labelY: 356,
        atlasX: 51,
        atlasY: 43,
      }),
    ],
    intraRoutes: [],
  },

  langlia: {
    key: "langlia",
    isEarth: false,
    name: "랑글리아 행성",
    shortName: "랑글리아",
    englishName: "Langlia",
    etymology: "Language (언어 모델)",
    guildKey: "ai",
    guildName: "AI 길드",
    guildMission: "머신러닝 모델 · LangChain · LangGraph · 멀티 에이전트",
    guildMasterId: "aria",
    overview:
      "Language(언어 모델)에서 이름을 얻은 AI 길드의 행성입니다. 예측 모델링을 단련하는 그라디엔트 고원과 멀티 에이전트를 설계하는 오라클 그래프 성채 두 대륙이 자리합니다.",
    routePath: "/planets/langlia",
    palette: {
      bgFrom: "#15101b",
      bgVia: "#191320",
      bgTo: "#130f0c",
      glowRgba: "rgba(217,179,255,0.12)",
      oceanLight: "#6b4c80",
      oceanMid: "#432f52",
      oceanDark: "#1e1426",
      landLight: "#ebd9b8",
      landMid: "#b698bf",
      landDark: "#6a4f78",
      landFill: "#c2a8b4",
      landStroke: "#ede2cc",
      cloudFill: "#f4ebd9",
      accent: "#d9b3ff",
      accentSoft: "rgba(217,179,255,0.22)",
      ringStroke: "#c9a252",
      badgeBg: "#1a141d",
    },
    starSea: {
      cx: 730,
      cy: 394,
      radius: 30,
      ringTilt: 19,
      routeCtrlOffset: { dx: 36, dy: 44 },
    },
    atlas2d: {
      mapImage: "/images/planets/planet-map-langlia.webp",
      harborPos: { x: 24, y: 56 },
      warpGatePos: { x: 22, y: 34 },
      oceanLabel: {
        label: "LANGLIA",
        sub: "Language · 신탁고리자리 (Oraculum)",
        x: 66,
        y: 26,
      },
    },
    harbor: {
      name: "랑글리아 항구",
      location: "코데스 대장간 · 라마 마중 부두",
      description:
        "코드 대장장이 코데스의 대장간과 꼬마 라마가 리카호 입항을 맞이하는 AI 길드 항구입니다.",
      pinX: 146,
      pinY: 316,
    },
    constellation: buildConstellation("langlia"),
    characters: [
      {
        id: "aria",
        name: "아리아",
        englishName: "Aria",
        role: "에이전트 그래프 직조사 · AI 길드장",
        location: "오라클 그래프 성채",
        specialty: "LangChain · LangGraph · 도구 호출 · RAG · 멀티 에이전트",
        quote: "단순한 문답을 넘어, 상태와 분기와 기억을 엮는 순간 에이전트는 스스로 항로를 찾습니다.",
        realmKey: "agent",
        isGuildMaster: true,
        image: "/images/mentors/mentor-aria.png",
      },
      {
        id: "descen",
        name: "데센",
        englishName: "Descen",
        role: "예측 모델 탐사대장",
        location: "그라디엔트 고원 · 경사 관측소",
        specialty: "머신러닝 · 모델 학습 · 평가 · 하이퍼파라미터",
        quote: "한 번에 정상에 오르는 길은 없습니다. 작은 걸음으로 오차를 줄여 가는 거죠.",
        realmKey: "ml",
      },
      {
        id: "gemmius",
        name: "제미우스",
        englishName: "Gemmius",
        role: "다중 감각 관측사",
        location: "그라디엔트 고원 · 보석 관측소",
        specialty: "멀티모달 · 이미지/음성/텍스트 입력 · 임베딩",
        quote: "글만 보면 반만 본 거예요. 그림과 소리까지 함께 읽어야 전체가 보여요.",
        realmKey: "ml",
      },
      {
        id: "qianwong",
        name: "치엔웡",
        englishName: "Qianwong",
        role: "문답 서고의 현자",
        location: "오라클 그래프 성채 · 문답 서고",
        specialty: "프롬프트 설계 · 질의응답 · 다국어",
        quote: "좋은 답은 좋은 질문에서 나옵니다. 천 번 물어도 지치지 마세요.",
        realmKey: "agent",
      },
      {
        id: "clodi",
        name: "클로디",
        englishName: "Clodi",
        role: "성채의 서기관",
        location: "오라클 그래프 성채 · 기록실",
        specialty: "긴 문서 이해 · 요약 · 컨텍스트 관리 · 정직한 답변",
        quote: "서두르지 않아도 괜찮아요. 끝까지 읽고, 정직하게 답하는 것이 먼저입니다.",
        realmKey: "agent",
      },
      {
        id: "codes",
        name: "코데스",
        englishName: "Codes",
        role: "코드 대장장이",
        location: "랑글리아 항구 · 대장간",
        specialty: "AI 코드 생성 · 코드 리뷰 · 자동화 에이전트",
        quote: "말로 설계도를 주세요. 쇠를 두드리듯 코드를 벼려 드리죠.",
        realmKey: "agent",
      },
    ],
    mascots: getMascotsForPlanet("langlia"),
    continents: [
      makeContinent({
        realmKey: "ml",
        planetKey: "langlia",
        englishName: "Gradientia Highlands",
        subject: "머신러닝 · 모델 학습 · 평가 · 하이퍼파라미터",
        coordinateLabel: "W-24° N · GRADIENTIA",
        alignmentAngle: -28,
        summary:
          "계단식 고원 지형을 따라 오차의 능선을 측량하며 지도 학습, 교차 검증, 피처 엔지니어링과 앙상블 모델링을 단련하는 머신러닝 고원입니다.",
        highlights: [
          "회귀·분류 모델과 경사 하강법 원리",
          "교차 검증 · 정밀도/재현율 · ROC-AUC 해석",
          "피처 엔지니어링과 하이퍼파라미터 튜닝",
        ],
        leadCharacterId: "descen",
        characterIds: ["descen", "gemmius"],
        pinX: 204,
        pinY: 202,
        labelX: 204,
        labelY: 266,
        atlasX: 39,
        atlasY: 34,
      }),
      makeContinent({
        realmKey: "agent",
        planetKey: "langlia",
        englishName: "Oracle Graph Citadel",
        subject: "LangChain · LangGraph · 도구 호출 · RAG · 멀티 에이전트",
        coordinateLabel: "E-38° S · ORACLE CITADEL",
        alignmentAngle: 42,
        summary:
          "언어 모델과 외부 도구, 지식 검색(RAG), 상태 그래프와 기억을 하나의 성채 회랑처럼 설계하는 에이전트 신대륙입니다.",
        highlights: [
          "프롬프트 체인 · 구조화 출력 · 도구 바인딩",
          "RAG 지식 서고와 LangGraph 상태·분기 그래프",
          "멀티 에이전트 오케스트레이션과 실패 복구",
        ],
        leadCharacterId: "aria",
        characterIds: ["aria", "qianwong", "clodi", "codes"],
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
        atlasX: 66,
        atlasY: 53,
      }),
    ],
    intraRoutes: [{ from: "ml", to: "agent", label: "에이전트 개척 항로" }],
  },
};

export const PLANETS_LIST: readonly PlanetConfig[] = PLANET_ORDER.map(
  (key) => PLANETS_CONFIG[key],
);

export const GUILD_PLANETS_LIST: readonly PlanetConfig[] = GUILD_PLANET_ORDER.map(
  (key) => PLANETS_CONFIG[key],
);

export const CONTINENT_PLANET_BY_REALM_KEY: Record<RealmKey, PlanetKey> = {
  git: "earth",
  network: "earth",
  linux: "secura",
  crypto: "secura",
  virtualization: "hexaris",
  docker: "hexaris",
  kubernetes: "hexaris",
  cloud: "hexaris",
  hyperia: "asciia",
  componenta: "asciia",
  sweng: "boolia",
  cicd: "boolia",
  serva: "boolia",
  data: "logica",
  ml: "langlia",
  agent: "langlia",
};

export function getPlanetConfig(
  key: string | null | undefined,
): PlanetConfig | null {
  if (!isValidPlanetKey(key)) return null;
  return PLANETS_CONFIG[key];
}

export function getPlanetKeyForRealm(realmKey: RealmKey): PlanetKey {
  return CONTINENT_PLANET_BY_REALM_KEY[realmKey];
}

export function getPlanetCharacterById(
  planetKey: PlanetKey,
  characterId: string,
): PlanetCharacter | null {
  return (
    PLANETS_CONFIG[planetKey].characters.find((c) => c.id === characterId) ??
    null
  );
}

// ---------------------------------------------------------------------------
// Fallback-First 관리자 통제(EffectiveRealmManifest) 병합 순수 함수
// ---------------------------------------------------------------------------

function mergeContinentUnits(
  continent: PlanetContinentConfig,
  manifest: EffectiveRealmManifest | null | undefined,
): readonly PlanetCurriculumUnit[] {
  if (!manifest) {
    return continent.curriculumUnits;
  }

  const overrideUnits = manifest.units.filter(
    (u) => u.realm_key === continent.realmKey,
  );
  if (overrideUnits.length === 0) {
    return continent.curriculumUnits;
  }

  const byKey = new Map(overrideUnits.map((u) => [u.unit_key, u]));
  const merged = new Map<string, PlanetCurriculumUnit>();

  for (const base of continent.curriculumUnits) {
    const ov = byKey.get(base.unitKey);
    const visible = ov ? (ov.effective_visible ?? ov.is_visible) : base.visible;
    if (!visible) continue;
    merged.set(base.unitKey, {
      unitKey: base.unitKey,
      unitType: ov?.unit_type ?? base.unitType,
      title: ov?.title?.trim() ? ov.title.trim() : base.title,
      summary: ov?.summary?.trim() ? ov.summary.trim() : base.summary,
      sortOrder: ov?.sort_order ?? base.sortOrder,
      visible: true,
    });
  }

  for (const ov of overrideUnits) {
    if (merged.has(ov.unit_key)) continue;
    const visible = ov.effective_visible ?? ov.is_visible;
    if (!visible) continue;
    merged.set(ov.unit_key, {
      unitKey: ov.unit_key,
      unitType: ov.unit_type,
      title: ov.title,
      summary: ov.summary ?? "",
      sortOrder: ov.sort_order,
      visible: true,
    });
  }

  return [...merged.values()].sort((a, b) => a.sortOrder - b.sortOrder);
}

function resolveSingleContinent(
  continent: PlanetContinentConfig,
  manifest: EffectiveRealmManifest | null | undefined,
  realmProgressByKey?: Partial<Record<RealmKey, number>>,
): ResolvedContinentState {
  const override = manifest?.realms.find(
    (r) => r.realm_key === continent.realmKey,
  );

  const status: RealmControlStatus = override?.status ?? continent.defaultStatus;
  const isHidden = status === "hidden";

  const name = override?.display_name?.trim()
    ? override.display_name.trim()
    : continent.name;
  const subject = override?.subtitle?.trim()
    ? override.subtitle.trim()
    : continent.subject;
  const noticeBanner = override?.notice_banner?.trim()
    ? override.notice_banner.trim()
    : null;
  const href = override?.direct_site_url?.trim()
    ? override.direct_site_url.trim()
    : continent.defaultHref;
  const external = href ? /^https?:\/\//i.test(href) : continent.external;

  const accessible =
    override !== undefined
      ? typeof override.effective_accessible === "boolean"
        ? override.effective_accessible
        : status === "open" || status === "beta"
      : status === "open" || status === "beta";

  const units = mergeContinentUnits(continent, manifest);
  const progressPercent = realmProgressByKey?.[continent.realmKey];

  return {
    realmKey: continent.realmKey,
    planetKey: continent.planetKey,
    name,
    englishName: continent.englishName,
    landform: continent.landform,
    landformLabel: continent.landformLabel,
    landformIcon: continent.landformIcon,
    travelVerb: continent.travelVerb,
    subject,
    status,
    accessible,
    isHidden,
    href,
    external,
    noticeBanner,
    coordinateLabel: continent.coordinateLabel,
    alignmentAngle: continent.alignmentAngle,
    summary: continent.summary,
    highlights: continent.highlights,
    prereqs: continent.prereqs,
    prereqText: continent.prereqText,
    leadCharacterId: continent.leadCharacterId,
    characterIds: continent.characterIds,
    units,
    capstoneRelicTitle: continent.capstoneRelicTitle,
    capstoneRelicSummary: continent.capstoneRelicSummary,
    stageCertTitle: continent.stageCertTitle,
    pinX: continent.pinX,
    pinY: continent.pinY,
    labelX: continent.labelX,
    labelY: continent.labelY,
    atlasX: continent.atlasX,
    atlasY: continent.atlasY,
    ...(typeof progressPercent === "number" ? { progressPercent } : {}),
  };
}

/**
 * 단일 행성의 소속 대륙·거점 상태를 EffectiveRealmManifest와 Fallback-First로 병합합니다.
 * - manifest가 null/undefined이면 정적 SSOT 기본값을 반환합니다.
 * - 비관리자 기준 `status === "hidden"` 대륙은 `continents` 목록에서 제외됩니다.
 * - 관리자(`manifest.is_admin === true`)에게는 숨김 대륙도 `isHidden: true` 상태로 노출됩니다.
 */
export function resolvePlanetRealmsWithManifest(
  planetKey: PlanetKey,
  manifest: EffectiveRealmManifest | null | undefined,
  realmProgressByKey?: Partial<Record<RealmKey, number>>,
): ResolvedPlanetState {
  const planet = PLANETS_CONFIG[planetKey];
  const isAdminView = Boolean(manifest?.is_admin);

  const allContinents = planet.continents.map((c) =>
    resolveSingleContinent(c, manifest, realmProgressByKey),
  );
  const continents = isAdminView
    ? allContinents
    : allContinents.filter((c) => !c.isHidden);

  const openCount = continents.filter(
    (c) => !c.isHidden && (c.status === "open" || c.status === "beta"),
  ).length;

  const isPlanetHidden =
    !planet.isEarth && !isAdminView && continents.length === 0;

  return {
    planet,
    continents,
    allContinents,
    openCount,
    totalCount: continents.length,
    isPlanetHidden,
    isAdminView,
  };
}

/**
 * SPEC-003 호환 헬퍼: 특정 행성의 노출 대륙 배열만 바로 반환합니다.
 */
export function resolvePlanetContinents(
  planetKey: PlanetKey,
  manifest: EffectiveRealmManifest | null | undefined,
  realmProgressByKey?: Partial<Record<RealmKey, number>>,
): readonly ResolvedContinentState[] {
  return resolvePlanetRealmsWithManifest(
    planetKey,
    manifest,
    realmProgressByKey,
  ).continents;
}

/**
 * 전 7대 행성의 상태를 EffectiveRealmManifest와 Fallback-First로 일괄 병합합니다.
 */
export function resolveAllPlanetsWithManifest(
  manifest: EffectiveRealmManifest | null | undefined,
  realmProgressByKey?: Partial<Record<RealmKey, number>>,
): Record<PlanetKey, ResolvedPlanetState> {
  return {
    earth: resolvePlanetRealmsWithManifest("earth", manifest, realmProgressByKey),
    secura: resolvePlanetRealmsWithManifest("secura", manifest, realmProgressByKey),
    hexaris: resolvePlanetRealmsWithManifest("hexaris", manifest, realmProgressByKey),
    asciia: resolvePlanetRealmsWithManifest("asciia", manifest, realmProgressByKey),
    boolia: resolvePlanetRealmsWithManifest("boolia", manifest, realmProgressByKey),
    logica: resolvePlanetRealmsWithManifest("logica", manifest, realmProgressByKey),
    langlia: resolvePlanetRealmsWithManifest("langlia", manifest, realmProgressByKey),
  };
}

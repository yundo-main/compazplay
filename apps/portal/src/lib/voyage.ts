export const FIRST_VOYAGE_STORAGE_KEY = "compaz_rekcah_first_voyage_done";

export type VoyagePlanetKey =
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export interface ConstellationStar {
  readonly x: number;
  readonly y: number;
}

export interface VoyagePlanetMascot {
  readonly id: string;
  readonly name: string;
  readonly species: string;
  readonly greeting: string;
  readonly image: string;
}

export interface VoyagePlanetTarget {
  readonly key: VoyagePlanetKey;
  readonly planetName: string;
  readonly englishName: string;
  readonly constellationName: string;
  readonly guildName: string;
  readonly guildMaster: string;
  readonly guildMasterTitle: string;
  readonly welcomeQuote: string;
  readonly arrivalUrl: string;
  readonly continents: readonly string[];
  readonly angleDeg: number;
  readonly accentColor: string;
  readonly stars: readonly ConstellationStar[];
  readonly mascot: VoyagePlanetMascot;
}

export const VOYAGE_PLANET_TARGETS: readonly VoyagePlanetTarget[] = [
  {
    key: "secura",
    planetName: "시큐라 행성",
    englishName: "Secura",
    constellationName: "황동열쇠자리 (Clavis)",
    guildName: "보안 길드",
    guildMaster: "사이퍼",
    guildMasterTitle: "암호 요새 수비대장 · 보안 길드장",
    welcomeQuote:
      "시큐라 항구에 무사히 정박했군요. 열쇠 없이 열리는 문은 문이 아니라 구멍입니다. 쉘리아 대륙과 크립토스 요새섬에서 권한과 방어의 원칙을 다져 봅시다.",
    arrivalUrl: "/planets/secura",
    continents: ["쉘리아 대륙", "크립토스 요새섬"],
    angleDeg: 0,
    accentColor: "#d4a657",
    stars: [
      { x: 26, y: 34 },
      { x: 46, y: 26 },
      { x: 64, y: 40 },
      { x: 52, y: 64 },
      { x: 74, y: 68 },
    ],
    mascot: {
      id: "shelby",
      name: "쉘비",
      species: "꼬마 거북이",
      greeting: "천천히 가도 괜찮아요. 문단속은 꼼꼼하게!",
      image: "/images/mascots/mascot-shelby.png",
    },
  },
  {
    key: "hexaris",
    planetName: "헥사리스 행성",
    englishName: "Hexaris",
    constellationName: "육각함대자리 (Hexa)",
    guildName: "인프라 길드",
    guildMaster: "헬름",
    guildMasterTitle: "대함대 총조타수 · 인프라 길드장",
    welcomeQuote:
      "리카호의 항해 실력이 훌륭합니다. 배 한 척이 파도에 흔들려도 함대의 진형은 스스로 복구되어야 하지요. 헥사리스의 4대 인프라 대륙을 안내하겠습니다.",
    arrivalUrl: "/planets/hexaris",
    continents: [
      "미러포지 계곡",
      "컨테이너 자유항",
      "헬름스피어 군도",
      "스트라투스 고원",
    ],
    angleDeg: 60,
    accentColor: "#7ee3ca",
    stars: [
      { x: 50, y: 20 },
      { x: 72, y: 34 },
      { x: 72, y: 60 },
      { x: 50, y: 76 },
      { x: 28, y: 60 },
      { x: 28, y: 34 },
    ],
    mascot: {
      id: "hexy",
      name: "헥시",
      species: "꼬마 꿀벌",
      greeting: "한 칸씩 쌓으면 튼튼한 벌집이 돼요. 윙윙!",
      image: "/images/mascots/mascot-hexy.png",
    },
  },
  {
    key: "asciia",
    planetName: "아스키아 행성",
    englishName: "Asciia",
    constellationName: "문자격자자리 (Glyphos)",
    guildName: "프론트엔드 길드",
    guildMaster: "마르카",
    guildMasterTitle: "하이퍼텍스트 제도사 · 프론트엔드 길드장",
    welcomeQuote:
      "아스키아 행성에 오신 것을 환영해요! 구조가 탄탄해야 꾸밈도 빛납니다. 히페리아 대륙과 컴포넨타 군도에서 먼저 뼈대를, 그다음 옷을 지어 봅시다.",
    arrivalUrl: "/planets/asciia",
    continents: ["히페리아 대륙", "컴포넨타 군도"],
    angleDeg: 120,
    accentColor: "#e29d47",
    stars: [
      { x: 28, y: 68 },
      { x: 42, y: 36 },
      { x: 56, y: 24 },
      { x: 68, y: 50 },
      { x: 74, y: 70 },
    ],
    mascot: {
      id: "styley",
      name: "스타일리",
      species: "꼬마 카멜레온",
      greeting: "색 하나만 바꿔도 화면이 확 달라져요!",
      image: "/images/mascots/mascot-styley.png",
    },
  },
  {
    key: "boolia",
    planetName: "불리아 행성",
    englishName: "Boolia",
    constellationName: "청사진천칭자리 (Libra)",
    guildName: "풀스택 길드",
    guildMaster: "아르킴",
    guildMasterTitle: "수석 아키텍트 · 풀스택 길드장",
    welcomeQuote:
      "불리아 행성 항구에 도착하셨군요. 견고한 성채는 벽돌을 쌓기 전, 제도판 위의 청사진에서 이미 결정됩니다. 설계부터 서버·배포까지 함께 완성해 봅시다.",
    arrivalUrl: "/planets/boolia",
    continents: ["청사진 군도", "톱니바퀴 조선소", "세르바 대륙"],
    angleDeg: 180,
    accentColor: "#f0c97a",
    stars: [
      { x: 30, y: 42 },
      { x: 50, y: 24 },
      { x: 70, y: 42 },
      { x: 50, y: 68 },
    ],
    mascot: {
      id: "stacky",
      name: "스태키",
      species: "꼬마 비버",
      greeting: "아래부터 차곡차곡! 통나무 하나도 허투루 안 쌓아요.",
      image: "/images/mascots/mascot-stacky.png",
    },
  },
  {
    key: "logica",
    planetName: "로지카 행성",
    englishName: "Logica",
    constellationName: "측량컴퍼스자리 (Metrica)",
    guildName: "데이터 길드",
    guildMaster: "케플러",
    guildMasterTitle: "수석 데이터 전략가 · 데이터 길드장",
    welcomeQuote:
      "별바다를 건너 로지카 행성에 당도하셨습니다. 좋은 질문 없이 수집한 수백만 건의 로그는 소음일 뿐이지요. 메트리카 평원에서 근거 있는 통찰을 측량해 봅시다.",
    arrivalUrl: "/planets/logica",
    continents: ["메트리카 평원"],
    angleDeg: 240,
    accentColor: "#6db8d4",
    stars: [
      { x: 24, y: 64 },
      { x: 42, y: 48 },
      { x: 58, y: 38 },
      { x: 76, y: 24 },
      { x: 62, y: 64 },
    ],
    mascot: {
      id: "query",
      name: "쿼리",
      species: "꼬마 다람쥐",
      greeting: "모아 둔 도토리, 딱 필요한 것만 쏙 꺼내 올게요!",
      image: "/images/mascots/mascot-query.png",
    },
  },
  {
    key: "langlia",
    planetName: "랑글리아 행성",
    englishName: "Langlia",
    constellationName: "신탁고리자리 (Oraculum)",
    guildName: "AI 길드",
    guildMaster: "아리아",
    guildMasterTitle: "에이전트 그래프 직조사 · AI 길드장",
    welcomeQuote:
      "랑글리아 성좌의 항구에 오신 것을 환영합니다. 상태와 분기와 기억을 엮는 순간 에이전트는 스스로 항로를 찾지요. 그라디엔트 고원과 오라클 그래프 성채로 안내하겠습니다.",
    arrivalUrl: "/planets/langlia",
    continents: ["그라디엔트 고원", "오라클 그래프 성채"],
    angleDeg: 300,
    accentColor: "#d9b06a",
    stars: [
      { x: 50, y: 22 },
      { x: 30, y: 46 },
      { x: 50, y: 52 },
      { x: 72, y: 44 },
      { x: 50, y: 74 },
    ],
    mascot: {
      id: "llama",
      name: "라마",
      species: "꼬마 라마",
      greeting: "짐은 가볍게, 토큰은 알뜰하게! 라마가 날라 줄게요.",
      image: "/images/mascots/mascot-llama.png",
    },
  },
] as const;

export type VoyageSceneId =
  | "expedition-complete"
  | "boarding"
  | "departure"
  | "constellation"
  | "warp-gate"
  | "arrival";

export interface VoyageScene {
  readonly id: VoyageSceneId;
  readonly step: number;
  readonly title: string;
  readonly badge: string;
  readonly speaker: string;
  readonly speakerRole: string;
  readonly description: string;
  readonly companionLine?: string;
}

export const FIRST_VOYAGE_SCENES: readonly VoyageScene[] = [
  {
    id: "expedition-complete",
    step: 1,
    title: "1. 탐사 완료",
    badge: "여행자 승급 · 출항 허가",
    speaker: "오리온",
    speakerRole: "쉘터 수석 안내관",
    description:
      "지구 탐사를 훌륭히 마치셨습니다! 「초보 탐험가 증명서」와 함께 탐험 등급이 ‘여행자’로 승급되었으며, 이제 아스트롤라베 환성 앞바다의 고대 워프게이트 출항 허가가 열렸습니다.",
  },
  {
    id: "boarding",
    step: 2,
    title: "2. 승선",
    badge: "리카호 동료 합류",
    speaker: "핑구 & 풀리",
    speakerRole: "남극·북극 극지 마스코트",
    description:
      "남극 Ping9 기지에서 뛰어온 꼬마 황제펭귄 핑구와 북극 Git 보관소에서 작은 얼음 썰매를 끌고 온 꼬마 북극곰 풀리가 리카호 갑판에 오릅니다. 두 동료는 앞으로의 모든 성간 항해에 함께합니다.",
    companionLine:
      '핑구: "삐약! 저도 갈래요!" · 풀리: "영차! 얼음 썰매에 항해일지 실어 왔어요!"',
  },
  {
    id: "departure",
    step: 3,
    title: "3. 출항",
    badge: "여명 출항 부두",
    speaker: "오리온",
    speakerRole: "쉘터 수석 안내관",
    description:
      "여명 출항 부두에 아침 안개가 걷히고, 황동 나침반을 뱃머리에 단 범선 ‘리카호(Rekcah)’가 돛을 올립니다. 비나리아 대양 너머 반쯤 잠긴 고대 석조 고리 — 워프게이트가 보입니다.",
  },
  {
    id: "constellation",
    step: 4,
    title: "4. 별자리 맞추기",
    badge: "아스트롤라베 항로 정렬",
    speaker: "오리온",
    speakerRole: "쉘터 수석 안내관",
    description:
      "황동 아스트롤라베의 고리를 돌려 향할 길드 행성의 별자리를 맞추어 보세요. 별자리가 정확히 맞물리면 워프게이트의 고대 문양이 빛나며 성간 항로가 열립니다.",
  },
  {
    id: "warp-gate",
    step: 5,
    title: "5. 워프게이트 통과",
    badge: "성간 항로 · 프로토콜라",
    speaker: "핑구 & 풀리",
    speakerRole: "리카호 항해 동료",
    description:
      "별자리 문양이 새겨진 거대한 석조 고리가 황금빛으로 깨어나고, 리카호의 돛에 별빛이 차오릅니다. 뱃머리에서 핑구가 날개를 퍼덕이고 풀리가 돛줄을 단단히 붙잡은 채 별바다(프로토콜라)로 미끄러집니다.",
    companionLine:
      '핑구: "삐약! 바다가 온통 별빛으로 변했어요!" · 풀리: "돛줄은 제가 꽉 잡고 있을게요!"',
  },
  {
    id: "arrival",
    step: 6,
    title: "6. 도착",
    badge: "길드 행성 정박",
    speaker: "길드장",
    speakerRole: "목적지 행성 맞이",
    description:
      "별바다를 가로지른 리카호가 목적지 행성 항구에 조용히 닻을 내립니다. 항구에서 기다리던 길드장이 새로운 여행자를 맞이합니다.",
  },
] as const;

export const SHORT_VOYAGE_SCENES: readonly VoyageScene[] = [
  {
    ...FIRST_VOYAGE_SCENES[3]!,
    step: 1,
    title: "1. 별자리 맞추기",
  },
  {
    ...FIRST_VOYAGE_SCENES[4]!,
    step: 2,
    title: "2. 워프게이트 통과",
  },
  {
    ...FIRST_VOYAGE_SCENES[5]!,
    step: 3,
    title: "3. 도착",
  },
] as const;

export function getVoyageScenes(
  hasCompletedFirstVoyage: boolean,
): readonly VoyageScene[] {
  return hasCompletedFirstVoyage ? SHORT_VOYAGE_SCENES : FIRST_VOYAGE_SCENES;
}

export function getVoyageTarget(
  planetKey: string | null | undefined,
): VoyagePlanetTarget | null {
  if (!planetKey) return null;
  return VOYAGE_PLANET_TARGETS.find((target) => target.key === planetKey) ?? null;
}

export function loadFirstVoyageDone(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(FIRST_VOYAGE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function markFirstVoyageDone(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FIRST_VOYAGE_STORAGE_KEY, "1");
  } catch {
    // ignore storage errors
  }
}

export type RekcahCrewId =
  | "pingu"
  | "pully"
  | "shelby"
  | "hexy"
  | "styley"
  | "stacky"
  | "query"
  | "llama";

export type RekcahGuildUnlockKey =
  | "security"
  | "infra"
  | "frontend"
  | "fullstack"
  | "data"
  | "ai";

export type RekcahUnlockSource = "earth" | RekcahGuildUnlockKey;

export interface RekcahCrewMember {
  readonly id: RekcahCrewId;
  readonly name: string;
  readonly species: string;
  readonly planetKey: "earth" | VoyagePlanetKey;
  readonly planetName: string;
  readonly unlockSource: RekcahUnlockSource;
  readonly image: string;
  readonly boardingLine: string;
}

export interface RekcahCrewMemberStatus extends RekcahCrewMember {
  readonly boarded: boolean;
}

export interface RekcahCrewSummary {
  readonly roster: readonly RekcahCrewMemberStatus[];
  readonly boardedCrew: readonly RekcahCrewMemberStatus[];
  readonly waitingCrew: readonly RekcahCrewMemberStatus[];
  readonly boardedCount: number;
  readonly totalCount: number;
  readonly isFullCrew: boolean;
}

export const REKCAH_CREW_ROSTER: readonly RekcahCrewMember[] = [
  {
    id: "pingu",
    name: "핑구",
    species: "꼬마 황제펭귄",
    planetKey: "earth",
    planetName: "지구 · 남극 Ping9 기지",
    unlockSource: "earth",
    image: "/images/mascots/mascot-pingu.png",
    boardingLine: "삐약! 저도 리카호에 탈래요! 별바다 끝까지 함께 가요!",
  },
  {
    id: "pully",
    name: "풀리",
    species: "꼬마 북극곰",
    planetKey: "earth",
    planetName: "지구 · 북극 Git 보관소",
    unlockSource: "earth",
    image: "/images/mascots/mascot-pully.png",
    boardingLine: "영차! 얼음 썰매에 항해일지 싣고 갑판에 올라탔어요!",
  },
  {
    id: "shelby",
    name: "쉘비",
    species: "꼬마 거북이",
    planetKey: "secura",
    planetName: "시큐라 행성",
    unlockSource: "security",
    image: "/images/mascots/mascot-shelby.png",
    boardingLine: "시큐라의 문단속은 완벽해요! 이제 리카호 갑판 경비도 저에게 맡겨요!",
  },
  {
    id: "hexy",
    name: "헥시",
    species: "꼬마 꿀벌",
    planetKey: "hexaris",
    planetName: "헥사리스 행성",
    unlockSource: "infra",
    image: "/images/mascots/mascot-hexy.png",
    boardingLine: "윙윙! 리카호 돛과 톱니도 육각 벌집처럼 튼튼하게 정비할게요!",
  },
  {
    id: "styley",
    name: "스타일리",
    species: "꼬마 카멜레온",
    planetKey: "asciia",
    planetName: "아스키아 행성",
    unlockSource: "frontend",
    image: "/images/mascots/mascot-styley.png",
    boardingLine: "아스키아 마스터 축하해요! 리카호 돛에 별빛 색깔을 입혀 볼게요!",
  },
  {
    id: "stacky",
    name: "스태키",
    species: "꼬마 비버",
    planetKey: "boolia",
    planetName: "불리아 행성",
    unlockSource: "fullstack",
    image: "/images/mascots/mascot-stacky.png",
    boardingLine: "처음부터 끝까지 척척! 리카호 선체 보수는 스태키가 책임질게요!",
  },
  {
    id: "query",
    name: "쿼리",
    species: "꼬마 다람쥐",
    planetKey: "logica",
    planetName: "로지카 행성",
    unlockSource: "data",
    image: "/images/mascots/mascot-query.png",
    boardingLine: "도토리처럼 꼼꼼히 기록한 성해 지도, 리카호 항해에 꺼내 쓸게요!",
  },
  {
    id: "llama",
    name: "라마",
    species: "꼬마 라마",
    planetKey: "langlia",
    planetName: "랑글리아 행성",
    unlockSource: "ai",
    image: "/images/mascots/mascot-llama.png",
    boardingLine: "짐은 가볍게, 항로는 똑똑하게! 이제 리카호와 함께 별바다를 누벼요!",
  },
] as const;

const VALID_GUILD_UNLOCK_KEYS = new Set<string>([
  "security",
  "infra",
  "frontend",
  "fullstack",
  "data",
  "ai",
]);

const GUILD_HALL_STORAGE_KEY = "compazplay-guild-hall-v1";
const NEARFIELD_STORAGE_KEY = "compazplay-nearfield-v1";
const NEARFIELD_SPOT_IDS = [
  "plaza",
  "beacon-hill",
  "workshop",
  "harbor",
  "pythonia",
  "tabula",
] as const;

export function getCrewMemberByPlanetKey(
  planetKey: string | null | undefined,
): RekcahCrewMember | null {
  if (!planetKey) return null;
  return (
    REKCAH_CREW_ROSTER.find((member) => member.planetKey === planetKey) ?? null
  );
}

export function getCrewMemberByGuildKey(
  guildKey: string | null | undefined,
): RekcahCrewMember | null {
  if (!guildKey) return null;
  return (
    REKCAH_CREW_ROSTER.find((member) => member.unlockSource === guildKey) ??
    null
  );
}

export function computeRekcahCrew(input: {
  readonly earthCompleted: boolean;
  readonly masteredGuildKeys: readonly string[];
}): RekcahCrewSummary {
  const masteredSet = new Set(input.masteredGuildKeys);
  const roster: RekcahCrewMemberStatus[] = REKCAH_CREW_ROSTER.map((member) => ({
    ...member,
    boarded:
      member.unlockSource === "earth"
        ? Boolean(input.earthCompleted)
        : masteredSet.has(member.unlockSource),
  }));
  const boardedCrew = roster.filter((member) => member.boarded);
  const waitingCrew = roster.filter((member) => !member.boarded);
  const totalCount = REKCAH_CREW_ROSTER.length;
  const boardedCount = boardedCrew.length;

  return {
    roster,
    boardedCrew,
    waitingCrew,
    boardedCount,
    totalCount,
    isFullCrew: boardedCount === totalCount,
  };
}

export function extractMasteredGuildKeys(
  state:
    | {
        readonly memberships?: Partial<
          Record<string, { readonly rank?: string } | undefined>
        >;
      }
    | null
    | undefined,
): RekcahGuildUnlockKey[] {
  if (!state?.memberships) return [];
  const result: RekcahGuildUnlockKey[] = [];
  for (const [key, record] of Object.entries(state.memberships)) {
    if (record?.rank === "artisan" && VALID_GUILD_UNLOCK_KEYS.has(key)) {
      result.push(key as RekcahGuildUnlockKey);
    }
  }
  return result;
}

export function loadLocalMasteredGuildKeys(): RekcahGuildUnlockKey[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUILD_HALL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as {
      memberships?: Partial<Record<string, { rank?: string } | undefined>>;
    };
    return extractMasteredGuildKeys(parsed);
  } catch {
    return [];
  }
}

export function loadLocalEarthCompleted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const guildRaw = window.localStorage.getItem(GUILD_HALL_STORAGE_KEY);
    if (guildRaw) {
      const parsed = JSON.parse(guildRaw) as { earthCertEarned?: unknown };
      if (parsed.earthCertEarned === true) return true;
    }
  } catch {
    // ignore storage errors
  }

  try {
    const nearfieldRaw = window.localStorage.getItem(NEARFIELD_STORAGE_KEY);
    if (nearfieldRaw) {
      const parsed = JSON.parse(nearfieldRaw) as { completedSpots?: unknown };
      const spots = Array.isArray(parsed.completedSpots)
        ? parsed.completedSpots.filter((v): v is string => typeof v === "string")
        : [];
      if (NEARFIELD_SPOT_IDS.every((id) => spots.includes(id))) {
        return true;
      }
    }
  } catch {
    // ignore storage errors
  }

  return false;
}

export function loadLocalRekcahCrewState(): RekcahCrewSummary {
  return computeRekcahCrew({
    earthCompleted: loadLocalEarthCompleted(),
    masteredGuildKeys: loadLocalMasteredGuildKeys(),
  });
}

export async function fetchRekcahCrewState(): Promise<RekcahCrewSummary> {
  const local = loadLocalRekcahCrewState();
  if (typeof window === "undefined") return local;
  try {
    const { fetchMyGuildHallState } = await import("./guild-hall");
    const guildState = await fetchMyGuildHallState();
    return computeRekcahCrew({
      earthCompleted: guildState.earthCertEarned || loadLocalEarthCompleted(),
      masteredGuildKeys: extractMasteredGuildKeys(guildState),
    });
  } catch {
    return local;
  }
}

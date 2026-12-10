import { TABULA_SQL_MISSIONS, type TabulaMissionId } from "./tabula-sql.ts";

export const NEARFIELD_STORAGE_KEY = "compazplay-nearfield-v1";

export type NearfieldSpotId =
  | "plaza"
  | "beacon-hill"
  | "workshop"
  | "pythonia"
  | "tabula"
  | "dawn-pier";
export type RecommendedTrackKey = "network" | "linux" | "sweng" | "data";

export interface NearfieldSpot {
  readonly id: NearfieldSpotId;
  readonly order: number;
  readonly name: string;
  readonly shortLabel: string;
  readonly terrainLabel: string;
  readonly x: number;
  readonly y: number;
  readonly rewardBadge: string;
  readonly headline: string;
  readonly summary: string;
}

export const NEARFIELD_SPOTS: readonly NearfieldSpot[] = [
  {
    id: "plaza",
    order: 1,
    name: "나침반 광장",
    shortLabel: "01 나침반 광장",
    terrainLabel: "지구 학문 군도 석조 광장 · 도보",
    x: 28,
    y: 49,
    rewardBadge: "탐험 수첩",
    headline: "나침반 광장 · 컴파즈 4대 기술 감각 워밍업",
    summary:
      "지구 학문 군도의 석조 아치교를 건너 처음 밟는 땅입니다. 멀리 떠나기 전, 네트워크·터미널·설계·데이터가 현실에서 어떤 역할을 하는지 가볍게 몸풀기해 봅시다.",
  },
  {
    id: "beacon-hill",
    order: 2,
    name: "봉화 등대 언덕",
    shortLabel: "02 등대 언덕",
    terrainLabel: "해안 초원 언덕 · 도보 등반",
    x: 24,
    y: 21,
    rewardBadge: "신호 랜턴",
    headline: "봉화 등대 언덕 · 첫 통신 & 쉘 명령어 체험",
    summary:
      "바람 부는 해안 언덕 위 석조 봉화대입니다. 아래 미니 터미널에 ping과 ls 명령어를 한 줄씩 입력해 등대 신호를 켜고, 남극 Ping9 기지와 쉘리아 리눅스의 감각을 미리 느껴 보세요.",
  },
  {
    id: "workshop",
    order: 3,
    name: "장인의 공방 터",
    shortLabel: "03 장인의 공방",
    terrainLabel: "개울가 석조 공방 · 도보",
    x: 53,
    y: 29,
    rewardBadge: "제도 나침반",
    headline: "장인의 공방 터 · 설계 의사결정 & 데이터 이상치 찾기",
    summary:
      "물레방아가 도는 석조 공방입니다. 요구사항을 명확히 정하는 SW 설계 판단 1문제와, 기상 관측 수치에서 이상치를 골라내는 데이터 분석 1문제를 해결해 보세요.",
  },
  {
    id: "pythonia",
    order: 4,
    name: "피토니아 공방",
    shortLabel: "04 피토니아 공방",
    terrainLabel: "석조 시계 공방 · Python 실습 (인덴타)",
    x: 68,
    y: 36,
    rewardBadge: "피토니아 황동 톱니",
    headline: "피토니아 공방 · 브라우저 Python 3 기초 실습 (안내: 인덴타)",
    summary:
      "인덴타 장인이 안내하는 지구 공통 기초 Python 공방입니다. 출력·합계·이상치 필터 3가지 기초 미션을 브라우저에서 바로 실행하거나 자유 실행 탭에서 실험해 보세요.",
  },
  {
    id: "tabula",
    order: 5,
    name: "타불라 서고",
    shortLabel: "05 타불라 서고",
    terrainLabel: "석조 색인 서고 · SQL 실습",
    x: 56,
    y: 62,
    rewardBadge: "타불라 황동 색인표",
    headline: "타불라 서고 · 브라우저 SQL 기초 실습 (안내: 셀렉타)",
    summary:
      "셀렉타 설계관이 지키는 석조 색인 서고입니다. SELECT 조회·WHERE 조건 정렬·GROUP BY 집계 3가지 기초 SQL 미션을 브라우저에서 바로 실행하거나 자유 SQL 탭에서 서고 테이블을 탐색해 보세요.",
  },
  {
    id: "dawn-pier",
    order: 6,
    name: "여명 출항 부두",
    shortLabel: "06 여명 부두",
    terrainLabel: "잔잔한 모래만 · 리카호 출항지",
    x: 76,
    y: 56,
    rewardBadge: "초보 탐험가 증명서",
    headline: "여명 출항 부두 · 성향 진단 · 길드 추천 & 리카호 출항",
    summary:
      "지구 탐사(공통 기초)의 종착지이자 별바다로 떠나는 리카호의 출항 부두입니다. 끌리는 탐험 스타일을 고르면 맞춤 길드·대륙을 추천하고, 초보 탐험가 증명서와 워프게이트 첫 출항이 열립니다.",
  },
] as const;

export interface EarthPolarBase {
  readonly id: "north-pole-git" | "south-pole-ping9";
  readonly name: string;
  readonly poleLabel: string;
  readonly subject: string;
  readonly guides: string;
  readonly href: string;
  readonly external: boolean;
  readonly summary: string;
}

export const EARTH_POLAR_BASES: readonly EarthPolarBase[] = [
  {
    id: "north-pole-git",
    name: "북극 Git 보관소",
    poleLabel: "북극 · 극지 거점",
    subject: "Git 기초",
    guides: "브랑카 · 풀리",
    href: "/git",
    external: false,
    summary:
      "커밋·브랜치·병합 등 버전 관리 기초를 익히는 지구의 북극 거점입니다. 지구 탐사를 마치면 풀리가 얼음 썰매를 끌고 리카호에 동행합니다.",
  },
  {
    id: "south-pole-ping9",
    name: "남극 Ping9 기지",
    poleLabel: "남극 · 극지 거점",
    subject: "네트워크 기초",
    guides: "한결 · 핑구",
    href: "https://ping9.compazplay.com",
    external: true,
    summary:
      "Ping·서브넷·라우터·방화벽 기초를 실습하는 지구의 남극 거점입니다. 지구 탐사를 마치면 핑구가 리카호 갑판에 함께 승선합니다.",
  },
] as const;

export type PythonMissionId = "m1-hello" | "m2-sum" | "m3-filter";

export interface PythoniaMission {
  readonly id: PythonMissionId;
  readonly order: number;
  readonly shortLabel: string;
  readonly title: string;
  readonly instruction: string;
  readonly hint: string;
  readonly starterCode: string;
  readonly solutionCode: string;
  readonly expectedOutput: string;
}

export const PYTHONIA_MISSIONS: readonly PythoniaMission[] = [
  {
    id: "m1-hello",
    order: 1,
    shortLabel: "M1 출력",
    title: "미션 1 · 변수와 출력 (print)",
    instruction: '변수 city를 이용해 정확히 "Welcome to CompaZ"가 출력되도록 print()를 완성해 보세요.',
    hint: 'print(f"Welcome to {city}") 또는 print("Welcome to " + city) 를 입력해 보세요.',
    starterCode: 'city = "CompaZ"\n# 아래 줄에 Welcome to CompaZ 를 출력하는 코드를 작성해 보세요\n',
    solutionCode: 'city = "CompaZ"\nprint(f"Welcome to {city}")\n',
    expectedOutput: "Welcome to CompaZ",
  },
  {
    id: "m2-sum",
    order: 2,
    shortLabel: "M2 합계",
    title: "미션 2 · 리스트 합계 구하기",
    instruction: "관측 기온 리스트 temps의 전체 합계(54)를 구해 출력해 보세요. (sum() 또는 for문 모두 가능)",
    hint: "total = sum(temps) 후 print(total) 을 실행해 보세요.",
    starterCode: "temps = [12, 14, 13, 15]\n# 리스트 temps의 합계를 계산해 출력해 보세요\n",
    solutionCode: "temps = [12, 14, 13, 15]\ntotal = sum(temps)\nprint(total)\n",
    expectedOutput: "54",
  },
  {
    id: "m3-filter",
    order: 3,
    shortLabel: "M3 필터",
    title: "미션 3 · 조건문으로 이상치 걸러내기",
    instruction: "기온 기록 [12, 14, 13, 98, 15]에서 50 미만인 정상 값만 골라 리스트로 출력해 보세요.",
    hint: "clean = [t for t in raw if t < 50] 후 print(clean) 을 실행해 보세요.",
    starterCode:
      "raw = [12, 14, 13, 98, 15]\n# 50 미만인 값만 담은 리스트를 만들어 출력해 보세요\n",
    solutionCode: "raw = [12, 14, 13, 98, 15]\nclean = [t for t in raw if t < 50]\nprint(clean)\n",
    expectedOutput: "[12, 14, 13, 15]",
  },
] as const;

export const PYTHONIA_PLAYGROUND_STARTER = `# 피토니아 자유 실습장 (Python 3)
# 원하는 코드를 자유롭게 작성하고 실행해 보세요!
scores = [82, 95, 78, 91]
avg = sum(scores) / len(scores)
print(f"탐험대 평균 점수: {avg:.1f}점")
`;

export function evaluatePythonMission(
  missionId: PythonMissionId,
  stdout: string,
  ok: boolean,
): { passed: boolean; feedback: string } {
  const mission = PYTHONIA_MISSIONS.find((m) => m.id === missionId);
  if (!mission) {
    return { passed: false, feedback: "알 수 없는 미션입니다." };
  }
  if (!ok) {
    return { passed: false, feedback: "실행 중 오류가 발생했습니다. 아래 오류 메시지를 확인해 보세요." };
  }
  const normalized = stdout.trim().replace(/\r\n/g, "\n");
  const lines = normalized.split("\n").map((line) => line.trim());
  const matched =
    normalized === mission.expectedOutput ||
    lines[lines.length - 1] === mission.expectedOutput;

  if (matched) {
    return {
      passed: true,
      feedback: `실습 통과! 기대 출력(${mission.expectedOutput})과 정확히 일치합니다.`,
    };
  }
  return {
    passed: false,
    feedback: `출력 결과가 기대값(${mission.expectedOutput})과 다릅니다. 현재 출력: ${normalized || "(없음)"}`,
  };
}

export interface NearfieldProgressState {
  completedSpots: NearfieldSpotId[];
  completedPythonMissions?: PythonMissionId[];
  completedSqlMissions?: TabulaMissionId[];
  recommendedTrack: RecommendedTrackKey | null;
  updatedAt: string | null;
}

export const EMPTY_NEARFIELD_STATE: NearfieldProgressState = {
  completedSpots: [],
  completedPythonMissions: [],
  completedSqlMissions: [],
  recommendedTrack: null,
  updatedAt: null,
};

export interface TerminalCommandResult {
  readonly output: string[];
  readonly kind: "ping" | "ls" | "cat" | "pwd" | "help" | "whoami" | "unknown";
}

export function runNearfieldTerminalCommand(rawInput: string): TerminalCommandResult {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();

  if (lower === "" || lower === "help") {
    return {
      kind: "help",
      output: [
        "사용 가능한 연습 명령어:",
        "  ping 192.168.1.1   — 등대 게이트웨이 통신 응답 확인",
        "  ls                 — 현재 언덕 기지 파일 목록 보기",
        "  cat note.txt       — 오리온의 현장 메모 읽기",
        "  pwd                — 현재 위치 확인",
      ],
    };
  }

  if (lower === "ping" || lower.startsWith("ping ")) {
    const target = trimmed.split(/\s+/)[1] || "192.168.1.1";
    return {
      kind: "ping",
      output: [
        `PING ${target} (56 data bytes):`,
        `64 bytes from ${target}: icmp_seq=1 ttl=64 time=1.4 ms`,
        `64 bytes from ${target}: icmp_seq=2 ttl=64 time=1.1 ms`,
        "✓ 등대 통신선이 정상 연결되었습니다!",
      ],
    };
  }

  if (lower === "ls" || lower.startsWith("ls ")) {
    return {
      kind: "ls",
      output: ["compass.cfg   lighthouse.log   note.txt   routes/"],
    };
  }

  if (lower === "pwd") {
    return {
      kind: "pwd",
      output: ["/compaz/astrolabe-ring/beacon-hill"],
    };
  }

  if (lower === "whoami") {
    return {
      kind: "whoami",
      output: ["explorer@compaz-shelter"],
    };
  }

  if (lower === "cat note.txt" || lower.startsWith("cat ")) {
    return {
      kind: "cat",
      output: [
        "[오리온의 메모] 훌륭합니다! 터미널에서 직접 입력해 본 첫 명령어가",
        "남극 Ping9 기지와 쉘리아 리눅스 대륙으로 이어지는 열쇠입니다.",
      ],
    };
  }

  return {
    kind: "unknown",
    output: [`명령어를 찾을 수 없습니다: '${trimmed}' (help 를 입력해 보세요)`],
  };
}

export interface ContinentRecommendation {
  readonly key: RecommendedTrackKey;
  readonly continentName: string;
  readonly actionLabel: string;
  readonly url: string;
  readonly mentorName: string;
  readonly reason: string;
}

export const CONTINENT_RECOMMENDATIONS: Record<RecommendedTrackKey, ContinentRecommendation> = {
  network: {
    key: "network",
    continentName: "남극 Ping9 기지 (네트워크)",
    actionLabel: "남극 Ping9 기지 상륙하기",
    url: "https://ping9.compazplay.com",
    mentorName: "한결 통신 대장 & 핑구",
    reason:
      "장비를 직접 연결하고 패킷이 오가는 원리를 눈으로 확인하는 실전 감각이 뛰어나시네요! 남극 Ping9 기지의 기초 등대 관측소부터 시작해 보세요.",
  },
  linux: {
    key: "linux",
    continentName: "쉘리아 대륙 (리눅스 쉘)",
    actionLabel: "쉘리아 대륙 내륙 답사하기",
    url: "https://linux.compazplay.com",
    mentorName: "쉘리아 터미널 교관",
    reason:
      "명령어로 시스템을 직접 다루고 문제를 해결하는 성향에 딱 맞습니다! 쉘리아 대륙의 가상 리눅스 랩에서 10개 거점을 개척해 보세요.",
  },
  sweng: {
    key: "sweng",
    continentName: "청사진 군도 (SW 공학)",
    actionLabel: "청사진 군도 상륙하기",
    url: "/sw",
    mentorName: "아르킴 수석 아키텍트 외 3인",
    reason:
      "전체 구조를 설계하고 요구사항·일정·품질의 균형을 잡는 전략가 기질이 보입니다! 청사진 군도(불리아 행성 풀스택 길드)에서 실무 의사결정을 경험해 보세요.",
  },
  data: {
    key: "data",
    continentName: "메트리카 평원 (데이터 분석)",
    actionLabel: "메트리카 평원 내륙 답사하기",
    url: "/data",
    mentorName: "케플러 관측대장 외 3인",
    reason:
      "숫자 속 패턴과 근거를 찾아내는 관찰력이 돋보입니다! 메트리카 평원(로지카 행성 데이터 길드)에서 EDA·통계·대시보드 여정을 시작해 보세요.",
  },
};

export function loadNearfieldState(): NearfieldProgressState {
  if (typeof window === "undefined") return EMPTY_NEARFIELD_STATE;
  try {
    const raw = window.localStorage.getItem(NEARFIELD_STORAGE_KEY);
    if (!raw) return EMPTY_NEARFIELD_STATE;
    const parsed = JSON.parse(raw) as Partial<NearfieldProgressState>;
    const validIds = new Set<string>(NEARFIELD_SPOTS.map((s) => s.id));
    const completedSpots = Array.isArray(parsed.completedSpots)
      ? parsed.completedSpots.filter((id): id is NearfieldSpotId => validIds.has(String(id)))
      : [];
    const validPythonIds = new Set<string>(PYTHONIA_MISSIONS.map((m) => m.id));
    const completedPythonMissions = Array.isArray(parsed.completedPythonMissions)
      ? parsed.completedPythonMissions.filter((id): id is PythonMissionId => validPythonIds.has(String(id)))
      : [];
    const validSqlIds = new Set<string>(TABULA_SQL_MISSIONS.map((m) => m.id));
    const completedSqlMissions = Array.isArray(parsed.completedSqlMissions)
      ? parsed.completedSqlMissions.filter((id): id is TabulaMissionId => validSqlIds.has(String(id)))
      : [];
    const recommendedTrack =
      parsed.recommendedTrack && parsed.recommendedTrack in CONTINENT_RECOMMENDATIONS
        ? parsed.recommendedTrack
        : null;
    return {
      completedSpots: Array.from(new Set(completedSpots)),
      completedPythonMissions: Array.from(new Set(completedPythonMissions)),
      completedSqlMissions: Array.from(new Set(completedSqlMissions)),
      recommendedTrack,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null,
    };
  } catch {
    return EMPTY_NEARFIELD_STATE;
  }
}

export function saveNearfieldState(state: NearfieldProgressState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NEARFIELD_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

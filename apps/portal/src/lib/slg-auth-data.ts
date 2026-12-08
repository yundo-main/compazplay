export type SlgRealmStatus = "hub" | "connected" | "ready";

export interface SlgGateRealm {
  id: "portal" | "git" | "sw" | "ping9" | "data" | "linux";
  order: number;
  name: string;
  shortName: string;
  regionLabel: string;
  url: string;
  subject: string;
  coords: string;
  x: number;
  y: number;
  status: SlgRealmStatus;
  statusLabel: string;
  briefing: string;
  highlight: string;
  deliverable: string;
}

export interface SlgGateMentor {
  id: string;
  name: string;
  title: string;
  affiliation: string;
  specialty: string;
  portrait: string;
  quote: string;
  bio: string;
}

export interface SlgWorldGuideItem {
  code: string;
  title: string;
  summary: string;
  detail: string;
}

export const SLG_GATE_MENTOR: SlgGateMentor = {
  id: "serin",
  name: "세린",
  title: "수석 항로관",
  affiliation: "컴파즈 (CompaZ) · 아스트롤라베 환성 관문",
  specialty: "탐험가 입항 확인 · 대륙 항로 안내",
  portrait: "/images/slg-mentor-navigator.png",
  quote: "나침반을 한 번 맞추면, 컴파즈 세계 여섯 대륙의 문이 하나의 인장으로 열립니다.",
  bio: "아스트롤라베 환성 중앙 관문에서 탐험가의 출정 인장을 확인하고, 네트워크·리눅스·SW 공학·데이터 분석 등 컴파즈(CompaZ) 세계의 각 대륙으로 안전하게 안내하는 수석 항로관입니다.",
};

export const SLG_GATE_REALMS: SlgGateRealm[] = [
  {
    id: "portal",
    order: 1,
    name: "아스트롤라베 환성",
    shortName: "중앙 관문",
    regionLabel: "컴파즈 세계 중심",
    url: "/",
    subject: "CompaZ 세계 지도 · 서재",
    coords: "37°N · 127°E",
    x: 55,
    y: 36,
    status: "hub",
    statusLabel: "중앙 관문",
    briefing:
      "컴파즈(CompaZ) 계정에 로그인하면 세계 지도와 탐험가의 서재가 열리고 모든 대륙을 자유롭게 오갈 수 있습니다.",
    highlight: "컴파즈 세계 전체 입장",
    deliverable: "탐험가 출정 인장",
  },
  {
    id: "git",
    order: 2,
    name: "북극 Git 보관소",
    shortName: "북극 Git",
    regionLabel: "북극 기초 권역",
    url: "/git",
    subject: "Git · 버전 관리",
    coords: "78°N · 012°E",
    x: 47,
    y: 16,
    status: "connected",
    statusLabel: "개방 중",
    briefing:
      "커밋 이력과 브랜치 전략을 기록하는 북극 보관소입니다. 로그인 후 나의 지평선에서 4단계 로드맵을 시작해 보세요.",
    highlight: "브랜치 · PR 협업",
    deliverable: "북극 코드 금고 열쇠",
  },
  {
    id: "sw",
    order: 3,
    name: "청사진 군도",
    shortName: "청사진 군도",
    regionLabel: "북서 심화 대륙",
    url: "/sw",
    subject: "소프트웨어 공학",
    coords: "52°N · 068°E",
    x: 38,
    y: 32,
    status: "connected",
    statusLabel: "개방 중",
    briefing:
      "요구사항 명세부터 아키텍처·테스트까지 실무 의사결정을 훈련하는 컴파즈 세계의 SW 공학 전략 해역입니다.",
    highlight: "명세 · 일정 · 예산 · 품질",
    deliverable: "설계 청사진 콤파스",
  },
  {
    id: "ping9",
    order: 4,
    name: "남극 Ping9 기지",
    shortName: "남극 Ping9",
    regionLabel: "남극 기초 권역",
    url: "https://ping9.compazplay.com",
    subject: "네트워크 기초 실습",
    coords: "68°S · 045°W",
    x: 65,
    y: 50,
    status: "connected",
    statusLabel: "개방 중",
    briefing:
      "서브넷·ARP·VLAN 패킷 흐름을 직접 검증하는 네트워크 실습 대륙입니다. 로그인 직후 바로 출항할 수 있습니다.",
    highlight: "실습 통과 · 자동 기록",
    deliverable: "빙하 통신 비컨",
  },
  {
    id: "data",
    order: 5,
    name: "메트리카 평원",
    shortName: "메트리카 평원",
    regionLabel: "북동 심화 대륙",
    url: "/data",
    subject: "데이터 분석",
    coords: "34°N · 142°E",
    x: 71,
    y: 36,
    status: "connected",
    statusLabel: "개방 중",
    briefing:
      "데이터 정합성 점검과 통계 검정, 의사결정 지표를 설계하는 컴파즈 세계의 데이터 분석 전술 평원입니다.",
    highlight: "정합성 · 검정력 · 예측력",
    deliverable: "황동 관측 렌즈",
  },
  {
    id: "linux",
    order: 6,
    name: "쉘리아 대륙",
    shortName: "쉘리아 대륙",
    regionLabel: "남서 기초 권역",
    url: "https://linux.compazplay.com",
    subject: "리눅스 · 쉘 실습",
    coords: "22°S · 034°W",
    x: 17,
    y: 34,
    status: "connected",
    statusLabel: "개방 중",
    briefing:
      "파일시스템·권한·프로세스 제어를 터미널에서 직접 수행하는 컴파즈 세계의 리눅스 실전 대륙입니다.",
    highlight: "쉘 명령어 · 권한 제어",
    deliverable: "흑요석 터미널 인장",
  },
];

export const SLG_GATE_ROUTES: Array<[SlgGateRealm["id"], SlgGateRealm["id"]]> = [
  ["portal", "git"],
  ["portal", "sw"],
  ["portal", "ping9"],
  ["portal", "data"],
  ["portal", "linux"],
  ["git", "sw"],
  ["ping9", "linux"],
];

export const SLG_WORLD_GUIDES: SlgWorldGuideItem[] = [
  {
    code: "COMPAZ-01",
    title: "하나의 컴파즈(CompaZ) 세계와 단일 탐험가 계정",
    summary: "한 번의 로그인으로 컴파즈 세계의 모든 대륙과 서재를 자유롭게 탐험합니다.",
    detail:
      "아스트롤라베 환성에서 로그인하면 남극 Ping9 기지, 쉘리아 대륙, 청사진 군도, 메트리카 평원까지 추가 절차 없이 이어서 학습할 수 있습니다.",
  },
  {
    code: "COMPAZ-02",
    title: "소셜 · 이메일 간편 로그인 지원",
    summary: "Google, GitHub 빠른 출정과 이메일 계정을 모두 지원합니다.",
    detail:
      "선호하는 방식으로 로그인할 수 있으며, 신규 탐험가는 회원가입 후 이메일 확인을 거쳐 바로 입항할 수 있습니다.",
  },
  {
    code: "COMPAZ-03",
    title: "학습 진도 · 탐험가의 아카이브 자동 기록",
    summary: "각 대륙에서 완수한 단계와 실습 기록이 서재와 세계 지도에 자동 반영됩니다.",
    detail:
      "어느 대륙에서든 로그아웃하기 전에 활동 내용을 안전하게 저장하도록 확인하며, 다시 로그인하면 이어서 학습할 수 있습니다.",
  },
  {
    code: "COMPAZ-04",
    title: "원하는 대륙으로 바로 출정",
    summary: "우측 '출정 목적지'에서 가고 싶은 대륙을 먼저 고르고 로그인할 수 있습니다.",
    detail:
      "로그인을 마치면 선택한 대륙 또는 컴파즈 세계 지도로 즉시 이동합니다.",
  },
];

export function resolveNextPathRealm(nextPath: string): SlgGateRealm {
  const lower = nextPath.toLowerCase();
  if (lower.includes("ping9")) {
    return SLG_GATE_REALMS.find((r) => r.id === "ping9") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("linux")) {
    return SLG_GATE_REALMS.find((r) => r.id === "linux") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("sw.compazplay") || lower === "/sw" || lower.startsWith("/sw/")) {
    return SLG_GATE_REALMS.find((r) => r.id === "sw") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("data.compazplay") || lower === "/data" || lower.startsWith("/data/")) {
    return SLG_GATE_REALMS.find((r) => r.id === "data") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("git.compazplay") || lower === "/git" || lower.startsWith("/git/") || lower.includes("roadmap")) {
    return SLG_GATE_REALMS.find((r) => r.id === "git") ?? SLG_GATE_REALMS[0];
  }
  return SLG_GATE_REALMS[0];
}

export function formatNextDestinationLabel(nextPath: string): string {
  if (!nextPath || nextPath === "/") return "컴파즈 세계 지도";
  const lower = nextPath.toLowerCase();
  if (lower.includes("ping9")) return "남극 Ping9 기지";
  if (lower.includes("linux")) return "쉘리아 대륙 (리눅스)";
  if (lower.includes("sw.compazplay") || lower === "/sw" || lower.startsWith("/sw/")) return "청사진 군도 (SW 공학)";
  if (lower.includes("data.compazplay") || lower === "/data" || lower.startsWith("/data/")) return "메트리카 평원 (데이터)";
  if (lower.includes("git.compazplay") || lower === "/git" || lower.startsWith("/git/")) return "북극 Git 보관소 (Git)";
  if (lower.includes("python.compazplay") || lower === "/python" || lower.startsWith("/python/")) return "피토니아 공방 (Python)";
  if (nextPath.startsWith("/roadmap")) return "나의 지평선 · 로드맵";
  if (nextPath.startsWith("/admin")) return "관리자 관제실";
  return "컴파즈 세계";
}

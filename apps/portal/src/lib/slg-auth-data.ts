export type SlgRealmStatus = "hub" | "connected" | "ready";

export interface SlgGateRealm {
  id: "portal" | "git" | "sw" | "ping9" | "data" | "linux";
  order: number;
  name: string;
  shortName: string;
  domain: string;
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

export interface SlgSsoPillar {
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
  specialty: "통합 SSO 세션 · 다중 영지 항로 안내",
  portrait: "/images/slg-mentor-navigator.png",
  quote: "나침반을 한 번 맞추면, 여섯 영지의 모든 문이 하나의 인장으로 열립니다.",
  bio: "compazplay 중앙 관문에서 탐험가들의 통합 계정 인장을 확인하고, 네트워크·리눅스·SW 공학·데이터 분석 각 하위 아카데미로 안전하게 출정할 수 있도록 안내하는 수석 항로관입니다.",
};

export const SLG_GATE_REALMS: SlgGateRealm[] = [
  {
    id: "portal",
    order: 1,
    name: "아스트롤라베 환성",
    shortName: "중앙 관문",
    domain: "compazplay.com",
    url: "/",
    subject: "CompaZ 통합 포털 · 세계 지도",
    coords: "37°N · 127°E",
    x: 55,
    y: 36,
    status: "hub",
    statusLabel: "중앙 관문",
    briefing:
      "compazplay 통합 계정에 한 번 인증하면 모든 연결 영지와 탐험가의 아카이브를 즉시 열람할 수 있습니다.",
    highlight: "단일 통합 인증(SSO)",
    deliverable: "탐험가 통합 출정 인장",
  },
  {
    id: "git",
    order: 2,
    name: "북극 Git 보관소",
    shortName: "북극 Git",
    domain: "compazplay.com",
    url: "/roadmap",
    subject: "Git · 버전 관리",
    coords: "78°N · 012°E",
    x: 47,
    y: 16,
    status: "ready",
    statusLabel: "탐험 대기",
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
    domain: "sw.compazplay.com",
    url: "https://sw.compazplay.com",
    subject: "소프트웨어 공학",
    coords: "52°N · 068°E",
    x: 38,
    y: 32,
    status: "connected",
    statusLabel: "SSO 연동",
    briefing:
      "요구사항 명세부터 아키텍처·테스트까지 실무 의사결정을 훈련하는 SW 공학 전략 해역입니다.",
    highlight: "명세 · 일정 · 예산 · 품질",
    deliverable: "설계 청사진 콤파스",
  },
  {
    id: "ping9",
    order: 4,
    name: "남극 Ping9 기지",
    shortName: "남극 Ping9",
    domain: "ping9.compazplay.com",
    url: "https://ping9.compazplay.com",
    subject: "네트워크 기초 실습",
    coords: "68°S · 045°W",
    x: 65,
    y: 50,
    status: "connected",
    statusLabel: "SSO 연동",
    briefing:
      "서브넷·ARP·VLAN 패킷 흐름을 직접 검증하는 네트워크 실습 기지입니다. 통합 세션으로 바로 이동합니다.",
    highlight: "실습 통과 · 자동 동기화",
    deliverable: "빙하 통신 비컨",
  },
  {
    id: "data",
    order: 5,
    name: "메트리카 평원",
    shortName: "메트리카 평원",
    domain: "data.compazplay.com",
    url: "https://data.compazplay.com",
    subject: "데이터 분석",
    coords: "34°N · 142°E",
    x: 71,
    y: 36,
    status: "connected",
    statusLabel: "SSO 연동",
    briefing:
      "데이터 정합성 점검과 통계 검정, 의사결정 지표를 설계하는 데이터 분석 전술 평원입니다.",
    highlight: "정합성 · 검정력 · 예측력",
    deliverable: "황동 관측 렌즈",
  },
  {
    id: "linux",
    order: 6,
    name: "쉘리아 대륙",
    shortName: "쉘리아 대륙",
    domain: "linux.compazplay.com",
    url: "https://linux.compazplay.com",
    subject: "리눅스 · 쉘 실습",
    coords: "22°S · 034°W",
    x: 17,
    y: 34,
    status: "connected",
    statusLabel: "SSO 연동",
    briefing:
      "파일시스템·권한·프로세스 제어를 터미널에서 직접 수행하는 리눅스 실전 대륙입니다.",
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

export const SLG_SSO_PILLARS: SlgSsoPillar[] = [
  {
    code: "SSO-01",
    title: "단일 통합 인증 세션 (.compazplay.com)",
    summary: "한 번의 로그인으로 모든 하위 교육 영지에 자동 연동됩니다.",
    detail:
      "중앙 관문에서 발급된 보안 세션 쿠키는 ping9, linux, sw, data 등 모든 .compazplay.com 하위 아카데미와 양방향으로 안전하게 공유됩니다.",
  },
  {
    code: "SSO-02",
    title: "소셜 · 이메일 이중 관문 지원",
    summary: "Google, GitHub 소셜 출정과 이메일 서신 인증을 모두 지원합니다.",
    detail:
      "사용 중인 계정에 맞춰 즉시 출정할 수 있으며, 신규 탐험가는 회원가입 후 이메일 확인을 거쳐 통합 계정을 활성화합니다.",
  },
  {
    code: "SSO-03",
    title: "학습 진도 · 탐험가의 아카이브 동기화",
    summary: "각 영지에서 완수한 단계와 실습 기록이 포털 세계 지도에 자동 반영됩니다.",
    detail:
      "로그인 시 나의 지평선(회전 지구본·펼침 지도)과 탐험가의 아카이브 서재에서 최신 진도율과 공식 공인인증 내역을 확인할 수 있습니다.",
  },
  {
    code: "SSO-04",
    title: "출정 목적지 자동 복귀",
    summary: "하위 교육 사이트에서 로그인으로 이동한 경우 인증 직후 원래 위치로 복귀합니다.",
    detail:
      "허용된 내부 경로와 신뢰된 compazplay 도메인만 안전하게 검증해 리다이렉트하므로 안심하고 접속할 수 있습니다.",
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
  if (lower.includes("sw.compazplay")) {
    return SLG_GATE_REALMS.find((r) => r.id === "sw") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("data.compazplay")) {
    return SLG_GATE_REALMS.find((r) => r.id === "data") ?? SLG_GATE_REALMS[0];
  }
  if (lower.includes("roadmap")) {
    return SLG_GATE_REALMS.find((r) => r.id === "git") ?? SLG_GATE_REALMS[0];
  }
  return SLG_GATE_REALMS[0];
}

export function formatNextDestinationLabel(nextPath: string): string {
  if (!nextPath || nextPath === "/") return "compazplay 통합 포털";
  if (nextPath.startsWith("https://")) {
    try {
      const parsed = new URL(nextPath);
      return parsed.hostname;
    } catch {
      return "연결 교육 사이트";
    }
  }
  if (nextPath.startsWith("/roadmap")) return "나의 지평선 · 로드맵";
  if (nextPath.startsWith("/admin")) return "관리자 관제실";
  return nextPath;
}

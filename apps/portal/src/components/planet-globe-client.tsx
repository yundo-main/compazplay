"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Globe2,
  Lock,
  MapPin,
  Orbit,
  Quote,
  RotateCw,
  ScrollText,
  Ship,
  Sparkles,
  Users,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import type { StarSeaPlanetKey } from "@/components/star-sea-map";
import {
  computeRekcahCrew,
  fetchRekcahCrewState,
  getCrewMemberByPlanetKey,
  getVoyageTarget,
  loadLocalRekcahCrewState,
  type RekcahCrewSummary,
} from "@/lib/voyage";

interface PlanetContinentDetail {
  key: string;
  name: string;
  englishName: string;
  terrain: string;
  subject: string;
  status: "open" | "planned";
  href?: string;
  external?: boolean;
  ctaLabel?: string;
  coordinateLabel: string;
  alignmentAngle: number;
  summary: string;
  highlights: readonly string[];
  svgPath: string;
  pinX: number;
  pinY: number;
  labelX: number;
  labelY: number;
}

interface PlanetObservatorySpec {
  key: StarSeaPlanetKey;
  name: string;
  englishName: string;
  etymology: string;
  guildName: string;
  guildMission: string;
  guildMaster: {
    name: string;
    role: string;
    quote: string;
    companions: readonly string[];
  };
  overview: string;
  palette: {
    bgFrom: string;
    bgVia: string;
    bgTo: string;
    glowRgba: string;
    oceanLight: string;
    oceanMid: string;
    oceanDark: string;
    landLight: string;
    landMid: string;
    landDark: string;
    accent: string;
    accentSoft: string;
  };
  continents: readonly PlanetContinentDetail[];
}

const PLANET_OBSERVATORY_SPECS: Record<StarSeaPlanetKey, PlanetObservatorySpec> = {
  secura: {
    key: "secura",
    name: "시큐라 행성",
    englishName: "Secura Planet",
    etymology: "Security (보안)",
    guildName: "보안 길드",
    guildMission: "리눅스 권한 · 서버 하드닝 · 암호화 · 웹 보안",
    guildMaster: {
      name: "사이퍼",
      role: "보안 길드장",
      quote:
        "견고한 성벽은 겉모습이 아니라 권한과 암호의 경계에서 완성됩니다. 먼저 쉘리아 대륙의 터미널부터 장악해 보십시오.",
      companions: ["루트"],
    },
    overview:
      "Security(보안)에서 이름을 얻은 보안 길드의 요새 행성입니다. 리눅스 시스템의 내부 구조와 권한 체계, 그리고 현대 웹 보안·암호화 방어술을 실전 실습으로 단련합니다.",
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
      accent: "#7bd3f6",
      accentSoft: "rgba(123,211,246,0.22)",
    },
    continents: [
      {
        key: "linux",
        name: "쉘리아 대륙",
        englishName: "Shellia Continent",
        terrain: "대륙",
        subject: "리눅스 · 쉘 실습 · 권한 및 프로세스",
        status: "open",
        href: "https://linux.compazplay.com",
        external: true,
        ctaLabel: "쉘리아 대륙 (linux.compazplay.com) 출항",
        coordinateLabel: "W-32° N · SHELLIA BASTION",
        alignmentAngle: -28,
        summary:
          "브라우저 리눅스 터미널에서 파일시스템, 권한(chmod/chown), 파이프라인, 프로세스 및 네트워크 진단을 직접 실행하는 실전 대륙입니다.",
        highlights: [
          "10개 챕터 단계별 리눅스 명령어 실습",
          "파일 권한·사용자 계정·프로세스 제어 훈련",
          "서버 하드닝 및 쉘 스크립트 기초",
        ],
        svgPath:
          "M 142 204 C 154 164, 198 144, 240 156 C 266 164, 276 196, 260 226 C 244 252, 196 262, 162 246 C 140 236, 134 222, 142 204 Z",
        pinX: 204,
        pinY: 202,
        labelX: 204,
        labelY: 266,
      },
      {
        key: "crypto",
        name: "크립토스 요새섬",
        englishName: "Kryptos Isle",
        terrain: "섬",
        subject: "웹 보안 · 인증 · 암호화 · 침투 테스트",
        status: "planned",
        coordinateLabel: "E-38° S · KRYPTOS CITADEL",
        alignmentAngle: 44,
        summary:
          "Cryptography(암호화)에서 이름을 딴 요새섬입니다. JWT·OAuth2 인증 흐름, 대칭/비대칭 암호화, OWASP 주요 웹 취약점 방어를 집중 수련합니다.",
        highlights: [
          "해시·대칭키·공개키·TLS Handshake 원리",
          "JWT·세션·OAuth2 인증 취약점 분석",
          "XSS·CSRF·SQL Injection 방어 실습",
        ],
        svgPath:
          "M 278 272 C 304 252, 344 254, 366 280 C 382 300, 374 338, 346 356 C 316 372, 280 356, 268 328 C 258 304, 264 282, 278 272 Z",
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
      },
    ],
  },
  hexaris: {
    key: "hexaris",
    name: "헥사리스 행성",
    englishName: "Hexaris Planet",
    etymology: "Hexadecimal (16진수)",
    guildName: "인프라 길드",
    guildMission: "가상화 · 컨테이너 · 오케스트레이션 · 클라우드 구축",
    guildMaster: {
      name: "헬름",
      role: "인프라 길드장",
      quote:
        "수천 척의 컨테이너 함대도 조타수가 명확한 설계도를 쥐고 있다면 흔들리지 않습니다. 가상화 계곡에서 클라우드 고원까지 차근히 정복해 봅시다.",
      companions: ["베른", "도크", "아에라"],
    },
    overview:
      "Hexadecimal(16진수)에서 이름을 얻은 인프라 길드의 거대 행성입니다. 가상화·Docker·Kubernetes·클라우드에 이르는 4대 인프라 대륙이 유기적으로 연결되어 있습니다.",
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
      accent: "#e6b86a",
      accentSoft: "rgba(230,184,106,0.22)",
    },
    continents: [
      {
        key: "virtualization",
        name: "미러포지 계곡",
        englishName: "Mirrorforge Valley",
        terrain: "대륙",
        subject: "가상화 · 하이퍼바이저 · VM 격리",
        status: "planned",
        coordinateLabel: "W-44° N · MIRRORFORGE",
        alignmentAngle: -42,
        summary:
          "물리 하드웨어 위에 독립된 가상 머신과 격리 네트워크를 벼려내는 하이퍼바이저 수련 계곡입니다.",
        highlights: [
          "Type 1 / Type 2 하이퍼바이저 구조 이해",
          "가상 네트워크 브리지 및 스냅샷 복구",
          "CPU·메모리 자원 격리와 VM 운영 기초",
        ],
        svgPath:
          "M 134 190 C 148 160, 186 146, 218 160 C 236 170, 238 196, 220 214 C 198 232, 152 228, 134 190 Z",
        pinX: 184,
        pinY: 186,
        labelX: 184,
        labelY: 236,
      },
      {
        key: "docker",
        name: "컨테이너 자유항",
        englishName: "Cratehaven Port",
        terrain: "섬",
        subject: "Docker · 컨테이너 패키징 · Compose",
        status: "open",
        href: "/docker",
        ctaLabel: "컨테이너 자유항 (/docker) 출항",
        coordinateLabel: "E-28° N · CRATEHAVEN",
        alignmentAngle: 26,
        summary:
          "애플리케이션과 실행 환경을 표준 규격 컨테이너에 봉인해 어디서나 동일하게 선적하는 자유무역항입니다.",
        highlights: [
          "Dockerfile 멀티스테이지 빌드 최적화",
          "볼륨 마운트와 브리지 네트워크 구성",
          "Docker Compose 기반 멀티 컨테이너 스택",
        ],
        svgPath:
          "M 264 156 C 292 142, 336 154, 348 182 C 356 204, 338 228, 308 230 C 278 232, 250 208, 254 180 C 256 168, 258 160, 264 156 Z",
        pinX: 302,
        pinY: 188,
        labelX: 302,
        labelY: 242,
      },
      {
        key: "kubernetes",
        name: "헬름스피어 군도",
        englishName: "Helmsphere Fleet",
        terrain: "군도",
        subject: "Kubernetes · 오케스트레이션 · 자가 치유",
        status: "planned",
        coordinateLabel: "W-26° S · HELMSPHERE",
        alignmentAngle: -125,
        summary:
          "수많은 Pod와 Service, Ingress 함대를 선언적 명세로 지휘하고 무중단 배포와 자동 확장을 조율하는 군도입니다.",
        highlights: [
          "Pod · Deployment · Service · Ingress 아키텍처",
          "Self-healing · Rolling Update · HPA 자동 확장",
          "ConfigMap · Secret · Helm 차트 배포",
        ],
        svgPath:
          "M 148 286 C 172 268, 214 274, 232 298 C 244 316, 234 348, 206 356 C 176 364, 144 342, 142 314 C 141 300, 144 292, 148 286 Z",
        pinX: 190,
        pinY: 314,
        labelX: 190,
        labelY: 372,
      },
      {
        key: "cloud",
        name: "스트라투스 고원",
        englishName: "Stratus Highlands",
        terrain: "고원",
        subject: "클라우드 아키텍처 · VPC · IaC",
        status: "planned",
        coordinateLabel: "E-36° S · STRATUS",
        alignmentAngle: 132,
        summary:
          "구름 위의 고원에서 고가용성 VPC 네트워크, 서버리스, 코드형 인프라(IaC)와 관측 체계를 설계합니다.",
        highlights: [
          "VPC · 서브넷 · 로드밸런서 고가용성 설계",
          "IAM 최소 권한 원칙과 클라우드 보안",
          "Terraform 기반 코드형 인프라(IaC) 자동화",
        ],
        svgPath:
          "M 272 284 C 296 266, 338 272, 356 298 C 368 318, 356 350, 326 358 C 296 364, 266 344, 264 316 C 263 302, 266 290, 272 284 Z",
        pinX: 312,
        pinY: 314,
        labelX: 312,
        labelY: 372,
      },
    ],
  },
  asciia: {
    key: "asciia",
    name: "아스키아 행성",
    englishName: "Asciia Planet",
    etymology: "ASCII (문자 코드)",
    guildName: "프론트엔드 길드",
    guildMission: "HTML · CSS · JavaScript · React 컴포넌트 아키텍처",
    guildMaster: {
      name: "마르카",
      role: "프론트엔드 길드장",
      quote:
        "사용자가 가장 먼저 마주하는 세계의 얼굴을 빚는 일이 프론트엔드입니다. 탄탄한 문서 구조 위에 유연한 컴포넌트를 조립해 보십시오.",
      companions: ["킷"],
    },
    overview:
      "ASCII(문자 코드)에서 이름을 얻은 프론트엔드 길드의 해양 행성입니다. 시맨틱 웹 표준에서 시작해 반응형 레이아웃, 모던 JavaScript, React 상태 관리까지 익힙니다.",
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
      accent: "#8ad7f5",
      accentSoft: "rgba(138,215,245,0.22)",
    },
    continents: [
      {
        key: "hyperia",
        name: "히페리아 대륙",
        englishName: "Hyperia Continent",
        terrain: "대륙",
        subject: "HTML · CSS · JavaScript 웹 표준",
        status: "planned",
        coordinateLabel: "W-28° N · HYPERIA",
        alignmentAngle: -26,
        summary:
          "HyperText에서 이름을 딴 웹 기초 대륙입니다. 시맨틱 HTML, Flexbox/Grid 반응형 CSS, DOM과 비동기 JavaScript를 깊이 다룹니다.",
        highlights: [
          "웹 접근성과 시맨틱 마크업 설계",
          "CSS 레이아웃 · 타이포그래피 · 디자인 토큰",
          "ES6+ · DOM 이벤트 · Fetch 비동기 통신",
        ],
        svgPath:
          "M 142 198 C 156 162, 200 144, 242 158 C 268 168, 276 200, 258 228 C 238 254, 188 260, 158 242 C 138 230, 134 214, 142 198 Z",
        pinX: 204,
        pinY: 200,
        labelX: 204,
        labelY: 264,
      },
      {
        key: "componenta",
        name: "컴포넨타 군도",
        englishName: "Componenta Archipelago",
        terrain: "군도",
        subject: "React 컴포넌트 · 훅 · 상태 관리",
        status: "planned",
        coordinateLabel: "E-36° S · COMPONENTA",
        alignmentAngle: 42,
        summary:
          "Component에서 이름을 딴 섬들의 군도입니다. 재사용 가능한 컴포넌트 합성, 단방향 데이터 흐름, 전역 상태 관리와 성능 최적화를 익힙니다.",
        highlights: [
          "React 컴포넌트 설계와 Props/State 흐름",
          "커스텀 훅 · 서버 상태 · 폼 검증 패턴",
          "렌더링 최적화와 테스트 주도 UI 구축",
        ],
        svgPath:
          "M 278 270 C 304 252, 344 256, 366 282 C 380 302, 372 340, 342 356 C 312 370, 276 354, 266 326 C 258 302, 264 280, 278 270 Z",
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
      },
    ],
  },
  boolia: {
    key: "boolia",
    name: "불리아 행성",
    englishName: "Boolia Planet",
    etymology: "Boolean (참/거짓)",
    guildName: "풀스택 길드",
    guildMission: "요구사항 → 설계 → 서버/API 구현 → CI/CD 자동 배포",
    guildMaster: {
      name: "아르킴",
      role: "풀스택 길드장",
      quote:
        "좋은 소프트웨어는 요구사항의 명세, 견고한 서버, 그리고 신뢰할 수 있는 배포 파이프라인이 맞물릴 때 비로소 완성됩니다.",
      companions: ["세라", "마르쿠스", "린", "코그", "포르타"],
    },
    overview:
      "Boolean(참/거짓)에서 이름을 얻은 풀스택 길드의 행성입니다. 청사진 군도의 SW 공학 설계부터 세르바 대륙의 서버·API, 톱니바퀴 조선소의 CI/CD까지 전 주기를 수련합니다.",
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
      accent: "#f0c97a",
      accentSoft: "rgba(240,201,122,0.22)",
    },
    continents: [
      {
        key: "sweng",
        name: "청사진 군도",
        englishName: "Blueprint Archipelago",
        terrain: "군도",
        subject: "소프트웨어 공학 · SRS · SDLC · UML · 디자인 패턴",
        status: "open",
        href: "/sw",
        ctaLabel: "청사진 군도 (/sw) 출항",
        coordinateLabel: "W-30° N · BLUEPRINT",
        alignmentAngle: -34,
        summary:
          "6개 영지를 순회하며 요구사항 분석, 애자일 SDLC, 객체지향 UML 설계, 디자인 패턴과 품질 관리를 전략 시뮬레이션으로 체득하는 운영 중 아카데미입니다.",
        highlights: [
          "6개 영지 전략 의사결정(명세·일정·예산·품질)",
          "SRS · UML · SOLID · 디자인 패턴 심화 도감",
          "실무 시나리오 기반 아키텍처 트레이드오프 훈련",
        ],
        svgPath:
          "M 140 192 C 154 158, 198 144, 236 160 C 258 170, 262 200, 244 224 C 224 246, 178 248, 152 230 C 136 218, 134 206, 140 192 Z",
        pinX: 198,
        pinY: 194,
        labelX: 198,
        labelY: 254,
      },
      {
        key: "cicd",
        name: "톱니바퀴 조선소",
        englishName: "Clockwork Foundry",
        terrain: "반도",
        subject: "CI/CD · 자동화 테스트 · 무중단 배포",
        status: "planned",
        coordinateLabel: "E-32° N · CLOCKWORK",
        alignmentAngle: 32,
        summary:
          "코드 커밋부터 자동 테스트, 빌드, 스테이징 검증, 카나리 배포와 즉시 롤백까지 황동 톱니처럼 정교한 파이프라인을 구축합니다.",
        highlights: [
          "GitHub Actions 기반 CI 자동 검증 파이프라인",
          "무중단 배포(Blue/Green · Canary) 전략",
          "배포 장애 감지 및 자동 롤백 체계",
        ],
        svgPath:
          "M 274 160 C 302 146, 344 160, 356 188 C 364 210, 346 236, 316 238 C 288 240, 262 216, 264 188 C 266 174, 268 166, 274 160 Z",
        pinX: 312,
        pinY: 194,
        labelX: 312,
        labelY: 252,
      },
      {
        key: "serva",
        name: "세르바 대륙",
        englishName: "Serva Continent",
        terrain: "대륙",
        subject: "서버 · REST API · 트랜잭션 · DB 연동",
        status: "planned",
        coordinateLabel: "S-12° · SERVA",
        alignmentAngle: 175,
        summary:
          "Server에서 이름을 딴 백엔드 대륙입니다. RESTful API 설계, 인증·인가, 데이터베이스 트랜잭션과 캐싱 전략을 다룹니다.",
        highlights: [
          "REST API 계약 설계와 에러 핸들링 표준",
          "관계형 DB 모델링 · 인덱스 · 트랜잭션 격리",
          "성능 병목 진단 및 백엔드 보안 방어",
        ],
        svgPath:
          "M 186 292 C 216 272, 276 272, 304 294 C 324 310, 318 346, 286 360 C 250 374, 198 370, 178 346 C 164 328, 170 304, 186 292 Z",
        pinX: 244,
        pinY: 322,
        labelX: 244,
        labelY: 382,
      },
    ],
  },
  logica: {
    key: "logica",
    name: "로지카 행성",
    englishName: "Logica Planet",
    etymology: "Logic (논리)",
    guildName: "데이터 길드",
    guildMission: "EDA · 통계 추론 · 가설검정 · 회귀 · 의사결정 대시보드",
    guildMaster: {
      name: "케플러",
      role: "데이터 길드장",
      quote:
        "직관은 출발점일 뿐, 항로를 확정하는 것은 데이터와 통계적 근거입니다. 메트리카 평원에서 숫자의 숨은 질서를 읽어 내십시오.",
      companions: ["유나", "테오", "클라라"],
    },
    overview:
      "Logic(논리)에서 이름을 얻은 데이터 길드의 행성입니다. 넓은 메트리카 평원 전역에서 탐색적 데이터 분석, 확률·통계, A/B 검정과 의사결정 리포팅을 수련합니다.",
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
      accent: "#7ee3ca",
      accentSoft: "rgba(126,227,202,0.22)",
    },
    continents: [
      {
        key: "data",
        name: "메트리카 평원",
        englishName: "Metrica Plains",
        terrain: "대륙",
        subject: "EDA · 통계 · 가설검정 · 회귀 · 지표 대시보드",
        status: "open",
        href: "/data",
        ctaLabel: "메트리카 평원 (/data) 출항",
        coordinateLabel: "0° EQ · METRICA PLAINS",
        alignmentAngle: 0,
        summary:
          "탐색적 데이터 분석(EDA)부터 분포 해석, 가설검정·A/B 테스트, 회귀 분석과 의사결정 대시보드까지 6개 영지를 순회하는 운영 중 데이터 분석 아카데미입니다.",
        highlights: [
          "6개 영지 전략 의사결정(정확도·해석력·속도·신뢰도)",
          "결측치·이상치 진단 및 통계 검정 심화 도감",
          "실무 지표 대시보드와 실험 설계 케이스 스터디",
        ],
        svgPath:
          "M 154 224 C 174 176, 232 156, 294 170 C 338 180, 366 218, 356 264 C 344 310, 290 340, 230 334 C 178 328, 138 274, 154 224 Z",
        pinX: 254,
        pinY: 248,
        labelX: 254,
        labelY: 356,
      },
    ],
  },
  langlia: {
    key: "langlia",
    name: "랑글리아 행성",
    englishName: "Langlia Planet",
    etymology: "Language (언어 모델)",
    guildName: "AI 길드",
    guildMission: "머신러닝 모델 · LangChain · LangGraph · 멀티 에이전트",
    guildMaster: {
      name: "아리아",
      role: "AI 길드장",
      quote:
        "단순한 문답을 넘어, 데이터로 학습하고 상태와 기억을 직조하는 순간 지능은 스스로 항로를 찾습니다.",
      companions: ["데센"],
    },
    overview:
      "Language(언어 모델)에서 이름을 얻은 AI 길드의 행성입니다. 예측 모델링을 단련하는 그라디엔트 고원과 멀티 에이전트를 설계하는 오라클 그래프 성채 두 대륙이 자리합니다.",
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
      accent: "#d9b3ff",
      accentSoft: "rgba(217,179,255,0.22)",
    },
    continents: [
      {
        key: "ml",
        name: "그라디엔트 고원",
        englishName: "Gradientia Highlands",
        terrain: "고원",
        subject: "머신러닝 · 모델 학습 · 평가 · 하이퍼파라미터",
        status: "planned",
        coordinateLabel: "W-24° N · GRADIENTIA",
        alignmentAngle: -28,
        summary:
          "계단식 고원 지형을 따라 오차의 능선을 측량하며 지도 학습, 교차 검증, 피처 엔지니어링과 앙상블 모델링을 단련하는 머신러닝 대륙입니다.",
        highlights: [
          "회귀·분류 모델과 경사 하강법 원리",
          "교차 검증 · 정밀도/재현율 · ROC-AUC 해석",
          "피처 엔지니어링과 하이퍼파라미터 튜닝",
        ],
        svgPath:
          "M 142 204 C 154 164, 198 144, 240 156 C 266 164, 276 196, 260 226 C 244 252, 196 262, 162 246 C 140 236, 134 222, 142 204 Z",
        pinX: 204,
        pinY: 202,
        labelX: 204,
        labelY: 266,
      },
      {
        key: "agent",
        name: "오라클 그래프 성채",
        englishName: "Oracle Graph Citadel",
        terrain: "신대륙",
        subject: "LangChain · LangGraph · 도구 호출 · RAG · 멀티 에이전트",
        status: "planned",
        coordinateLabel: "E-38° S · ORACLE CITADEL",
        alignmentAngle: 42,
        summary:
          "언어 모델과 외부 도구, 지식 검색(RAG), 상태 그래프와 기억을 하나의 성채 회랑처럼 설계하는 에이전트 신대륙입니다.",
        highlights: [
          "프롬프트 체인 · 구조화 출력 · 도구 바인딩",
          "RAG 지식 서고와 LangGraph 상태·분기 그래프",
          "멀티 에이전트 오케스트레이션과 실패 복구",
        ],
        svgPath:
          "M 278 272 C 304 252, 344 254, 366 280 C 382 300, 374 338, 346 356 C 316 372, 280 356, 268 328 C 258 304, 264 282, 278 272 Z",
        pinX: 320,
        pinY: 310,
        labelX: 320,
        labelY: 374,
      },
    ],
  },
};

const QUICK_PLANET_NAV: readonly {
  key: StarSeaPlanetKey;
  name: string;
  guild: string;
  accent: string;
}[] = [
  { key: "secura", name: "시큐라", guild: "보안", accent: "#7bd3f6" },
  { key: "hexaris", name: "헥사리스", guild: "인프라", accent: "#e6b86a" },
  { key: "asciia", name: "아스키아", guild: "프론트", accent: "#8ad7f5" },
  { key: "boolia", name: "불리아", guild: "풀스택", accent: "#f0c97a" },
  { key: "logica", name: "로지카", guild: "데이터", accent: "#7ee3ca" },
  { key: "langlia", name: "랑글리아", guild: "AI", accent: "#d9b3ff" },
];

const STONE_RING_TICKS = Array.from({ length: 36 }, (_, i) => ({
  angle: i * 10,
  major: i % 3 === 0,
}));

export interface PlanetGlobeClientProps {
  planetKey: StarSeaPlanetKey;
  displayName: string;
  isAdmin: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

export function PlanetGlobeClient({
  planetKey,
  displayName,
  isAdmin,
  isAuthenticated,
  supabaseConfigured,
}: PlanetGlobeClientProps) {
  const spec = PLANET_OBSERVATORY_SPECS[planetKey];
  const planetMascot = getVoyageTarget(planetKey)?.mascot ?? null;
  const planetCrewMember = getCrewMemberByPlanetKey(planetKey);
  const [crew, setCrew] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] })
  );
  const [selectedContinentKey, setSelectedContinentKey] = useState<string>(
    spec.continents[0].key
  );
  const [aligned, setAligned] = useState<boolean>(true);
  const [dialOffset, setDialOffset] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    setCrew(loadLocalRekcahCrewState());
    void fetchRekcahCrewState().then((nextCrew) => {
      if (!cancelled) setCrew(nextCrew);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isMascotBoarded = Boolean(
    planetCrewMember &&
      crew.boardedCrew.some((member) => member.id === planetCrewMember.id)
  );

  const activeContinent =
    spec.continents.find((c) => c.key === selectedContinentKey) ?? spec.continents[0];

  const astrolabeRotation =
    (aligned ? activeContinent.alignmentAngle : 0) + dialOffset;

  function handleContinentKeyDown(
    event: KeyboardEvent<SVGGElement>,
    key: string
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedContinentKey(key);
    }
  }

  return (
    <div
      className="relative min-h-[100dvh] w-full overflow-x-hidden text-[#f5efe3]"
      style={{
        background: `linear-gradient(180deg, ${spec.palette.bgFrom} 0%, ${spec.palette.bgVia} 52%, ${spec.palette.bgTo} 100%)`,
      }}
    >
      {/* Subtle Celestial Vault Glow & Cartographic Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: `radial-gradient(circle at 28% 20%, ${spec.palette.glowRgba}, transparent 48%), radial-gradient(circle at 76% 78%, rgba(212,166,87,0.09), transparent 44%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="cartographic-grid pointer-events-none fixed inset-0 z-0 opacity-40"
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-[#120e0a]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              title="컴파즈 성해 · 지구(환성)로 돌아가기"
              className="inline-flex min-w-0 items-center gap-2.5 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3.5 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-[13px] font-bold text-[#f0c97a]">
                  {spec.name} · {spec.guildName}
                </span>
                <span
                  className="truncate font-mono text-[10px] tracking-wide"
                  style={{ color: spec.palette.accent }}
                >
                  {spec.englishName.toUpperCase()} · GUILD OBSERVATORY
                </span>
              </span>
            </Link>

            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#1e1712]/85 px-2.5 py-1 font-mono text-[11px] text-[#e6dac3]">
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span className="max-w-[140px] truncate">{displayName}</span>
              {isAdmin && (
                <span className="rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  ADMIN
                </span>
              )}
            </span>
          </div>

          <nav
            aria-label={`${spec.name} 상단 이동`}
            className="flex shrink-0 flex-wrap items-center gap-2"
          >
            <Link
              href={`/shelter?from=planet-${planetKey}&return=/planets/${planetKey}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/55 bg-[#2a1f14]/90 px-3 py-1.5 text-xs font-bold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>쉘터 소환</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>워프게이트로 지구 귀환</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
        {/* Quick Planet Switcher Bar */}
        <nav
          aria-label="6대 길드 행성 빠른 이동"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4a657]/30 bg-[#16120d]/88 px-3 py-2"
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#c4b192]">
            <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>6대 길드 행성 퀵 이동</span>
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_PLANET_NAV.map((item) => {
              const isCurrent = item.key === planetKey;
              return (
                <Link
                  key={item.key}
                  href={`/planets/${item.key}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    isCurrent
                      ? "border-[#f0c97a] bg-[#2e2214] text-[#fff4d2]"
                      : "border-[#d4a657]/25 bg-[#1c1610]/80 text-[#d3c3a7] hover:border-[#d4a657]/65 hover:text-[#fff4d2]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.accent }}
                  />
                  <span>{item.name}</span>
                  <span className="text-[10px] opacity-75">· {item.guild}</span>
                </Link>
              );
            })}
          </div>
        </nav>

        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-[#15120e]/92 p-5 shadow-[0_18px_40px_rgba(0,0,0,0.48)] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
            style={{
              background: `linear-gradient(90deg, transparent, ${spec.palette.accent}, transparent)`,
            }}
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold"
                  style={{
                    borderColor: spec.palette.accent,
                    color: spec.palette.accent,
                    backgroundColor: spec.palette.accentSoft,
                  }}
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  PLANET GLOBE · {spec.key.toUpperCase()}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/40 bg-[#231b12] px-2.5 py-0.5 text-[11px] font-semibold text-[#f0c97a]">
                  어원: {spec.etymology}
                </span>
                {!supabaseConfigured && (
                  <span className="inline-flex items-center rounded-full border border-[#c9b48c]/35 bg-[#2a2117]/80 px-2.5 py-0.5 font-mono text-[10px] text-[#d8c4a0]">
                    OFFLINE PREVIEW
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#f5efe3] sm:text-3xl">
                {spec.name}{" "}
                <span className="text-lg font-normal text-[#c9b48c] sm:text-xl">
                  · {spec.englishName}
                </span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#dfd3be]">
                {spec.overview}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#cfc0a6]">
              <div className="rounded-xl border border-[#d4a657]/30 bg-[#1d1610]/85 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#b7a280]">
                  관할 길드
                </div>
                <div className="mt-0.5 font-semibold text-[#f5efe3]">
                  {spec.guildName} · 길드장 {spec.guildMaster.name}
                </div>
              </div>
              <div className="rounded-xl border border-[#48a894]/35 bg-[#142524]/85 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#90c9bc]">
                  탐험 현황
                </div>
                <div className="mt-0.5 font-semibold text-[#7ee3ca]">
                  {isAuthenticated ? `${displayName} · ` : ""}
                  {spec.continents.filter((c) => c.status === "open").length}/
                  {spec.continents.length} 대륙 운영 중
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Interactive Planet Globe & Guild/Continent Briefing */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Interactive Planet SVG Globe */}
          <div className="flex flex-col rounded-2xl border border-[#d4a657]/40 bg-[#121719]/92 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.45)] sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/25 pb-3">
              <div>
                <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#c9b48c]">
                  INTERACTIVE PLANETARY GLOBE
                </p>
                <h2 className="font-display text-lg font-bold text-[#f5efe3]">
                  {spec.name} 지구본 · 대륙을 클릭해 탐색하세요
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAligned((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    aligned
                      ? "border-[#f0c97a]/75 bg-[#332515] text-[#f5e3ba]"
                      : "border-[#d4a657]/35 bg-[#1c1610] text-[#cbb896] hover:border-[#d4a657]/65"
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>{aligned ? "별자리 정렬: 켜짐" : "별자리 정렬: 수동"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDialOffset((prev) => (prev + 30) % 360)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#1c1610] px-2.5 py-1.5 text-xs font-semibold text-[#dfd2ba] transition hover:border-[#f0c97a] hover:text-[#f5e3ba] cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#d4a657]" />
                  <span>고리 회전</span>
                </button>
              </div>
            </div>

            <div className="relative my-3 flex items-center justify-center">
              <svg
                viewBox="0 0 520 520"
                role="img"
                aria-label={`${spec.name} 인터랙티브 행성 지구본. 소속 대륙을 클릭해 선택할 수 있습니다.`}
                className="h-auto w-full max-w-[470px] select-none"
              >
                <defs>
                  <radialGradient id={`planet-stone-${planetKey}`} cx="45%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#867863" />
                    <stop offset="55%" stopColor="#584e41" />
                    <stop offset="100%" stopColor="#2c261f" />
                  </radialGradient>
                  <radialGradient id={`planet-ocean-${planetKey}`} cx="36%" cy="32%" r="70%">
                    <stop offset="0%" stopColor={spec.palette.oceanLight} />
                    <stop offset="54%" stopColor={spec.palette.oceanMid} />
                    <stop offset="100%" stopColor={spec.palette.oceanDark} />
                  </radialGradient>
                  <linearGradient id={`planet-land-${planetKey}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={spec.palette.landLight} />
                    <stop offset="54%" stopColor={spec.palette.landMid} />
                    <stop offset="100%" stopColor={spec.palette.landDark} />
                  </linearGradient>
                  <radialGradient id={`planet-rim-${planetKey}`} cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="rgba(255,244,218,0.14)" />
                    <stop offset="58%" stopColor="rgba(0,0,0,0)" />
                    <stop offset="100%" stopColor="rgba(6,8,10,0.58)" />
                  </radialGradient>
                  <clipPath id={`planet-clip-${planetKey}`}>
                    <circle cx="260" cy="260" r="148" />
                  </clipPath>
                </defs>

                {/* Carved Stone Astrolabe Outer Ring */}
                <g aria-hidden="true">
                  <circle
                    cx="260"
                    cy="260"
                    r="220"
                    fill="none"
                    stroke={`url(#planet-stone-${planetKey})`}
                    strokeWidth="30"
                  />
                  <circle
                    cx="260"
                    cy="260"
                    r="235"
                    fill="none"
                    stroke="#9f8c6c"
                    strokeOpacity="0.48"
                    strokeWidth="1.4"
                  />
                  <circle
                    cx="260"
                    cy="260"
                    r="205"
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity="0.58"
                    strokeWidth="1.4"
                  />
                  {STONE_RING_TICKS.map((t) => {
                    const rad = (t.angle * Math.PI) / 180;
                    const r1 = t.major ? 205 : 211;
                    const r2 = t.major ? 235 : 229;
                    return (
                      <line
                        key={t.angle}
                        x1={260 + Math.cos(rad) * r1}
                        y1={260 + Math.sin(rad) * r1}
                        x2={260 + Math.cos(rad) * r2}
                        y2={260 + Math.sin(rad) * r2}
                        stroke={t.major ? "#d4a657" : "#252019"}
                        strokeOpacity={0.62}
                        strokeWidth={t.major ? 1.5 : 1.1}
                      />
                    );
                  })}
                </g>

                {/* Rotating Brass Alignment Ring */}
                <g
                  style={{
                    transform: `rotate(${astrolabeRotation}deg)`,
                    transformOrigin: "260px 260px",
                    transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  aria-hidden="true"
                >
                  <circle
                    cx="260"
                    cy="260"
                    r="184"
                    fill="none"
                    stroke="#d4a657"
                    strokeWidth="2"
                    strokeOpacity="0.82"
                  />
                  <circle
                    cx="260"
                    cy="260"
                    r="174"
                    fill="none"
                    stroke={spec.palette.accent}
                    strokeWidth="1"
                    strokeOpacity="0.45"
                    strokeDasharray="4 5"
                  />
                  <polygon
                    points="260,66 253,84 267,84"
                    fill="#f0c97a"
                    stroke="#5a3f18"
                    strokeWidth="1"
                  />
                  <circle
                    cx="260"
                    cy="444"
                    r="5"
                    fill="#261d14"
                    stroke="#d4a657"
                    strokeWidth="1.4"
                  />
                </g>

                {/* Planet Ocean Sphere */}
                <circle
                  cx="260"
                  cy="260"
                  r="148"
                  fill={`url(#planet-ocean-${planetKey})`}
                  stroke="#d4a657"
                  strokeWidth="2.2"
                />

                {/* Clipped Planet Surface & Interactive Continents */}
                <g clipPath={`url(#planet-clip-${planetKey})`}>
                  {/* Graticules */}
                  <g stroke="#d4a657" strokeOpacity="0.18" fill="none" strokeWidth="1">
                    <ellipse cx="260" cy="260" rx="148" ry="44" />
                    <ellipse cx="260" cy="260" rx="148" ry="94" />
                    <ellipse cx="260" cy="260" rx="50" ry="148" />
                    <ellipse cx="260" cy="260" rx="102" ry="148" />
                    <line x1="112" y1="260" x2="408" y2="260" />
                    <line x1="260" y1="112" x2="260" y2="408" />
                  </g>

                  {/* Continents */}
                  {spec.continents.map((continent) => {
                    const isSelected = continent.key === activeContinent.key;
                    const isOpen = continent.status === "open";
                    const labelWidth = Math.max(96, continent.name.length * 11 + 22);
                    return (
                      <g
                        key={continent.key}
                        role="button"
                        tabIndex={0}
                        aria-label={`${continent.name} 선택 (${continent.subject})`}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedContinentKey(continent.key)}
                        onKeyDown={(e) => handleContinentKeyDown(e, continent.key)}
                        className="cursor-pointer outline-none"
                      >
                        {isSelected && (
                          <path
                            d={continent.svgPath}
                            fill="none"
                            stroke="#f0c97a"
                            strokeWidth="6"
                            strokeOpacity="0.34"
                          />
                        )}
                        <path
                          d={continent.svgPath}
                          fill={`url(#planet-land-${planetKey})`}
                          fillOpacity={isSelected ? 0.96 : 0.8}
                          stroke={isSelected ? "#fff3cc" : isOpen ? "#7ee3ca" : "#8f754a"}
                          strokeWidth={isSelected ? 2.4 : 1.4}
                        />
                        <circle
                          cx={continent.pinX}
                          cy={continent.pinY}
                          r={isSelected ? 6 : 4.5}
                          fill="#1b140d"
                          stroke={isOpen ? "#7ee3ca" : "#f0c97a"}
                          strokeWidth="1.8"
                        />
                        <circle
                          cx={continent.pinX}
                          cy={continent.pinY}
                          r={2.2}
                          fill={isOpen ? "#7ee3ca" : "#f0c97a"}
                        />
                        <g transform={`translate(${continent.labelX}, ${continent.labelY})`}>
                          <rect
                            x={-labelWidth / 2}
                            y={-11}
                            width={labelWidth}
                            height={21}
                            rx={6}
                            fill="rgba(18, 13, 9, 0.92)"
                            stroke={isSelected ? "#f0c97a" : isOpen ? "#48a894" : "#8c734c"}
                            strokeWidth={isSelected ? 1.4 : 1}
                          />
                          <text
                            textAnchor="middle"
                            y={3}
                            fill={isSelected ? "#fff4d2" : "#e5d7be"}
                            fontSize="10.5"
                            fontWeight="700"
                          >
                            {continent.name}
                          </text>
                        </g>
                      </g>
                    );
                  })}

                  {/* Rim Shading */}
                  <circle
                    cx="260"
                    cy="260"
                    r="148"
                    fill={`url(#planet-rim-${planetKey})`}
                    pointerEvents="none"
                  />
                </g>
              </svg>
            </div>

            {/* Continent Selector Strip */}
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2 border-t border-[#d4a657]/20 pt-3">
              {spec.continents.map((continent) => {
                const isSelected = continent.key === activeContinent.key;
                return (
                  <button
                    key={continent.key}
                    type="button"
                    onClick={() => setSelectedContinentKey(continent.key)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      isSelected
                        ? "border-[#f0c97a] bg-[#2e2214] text-[#fff4d2]"
                        : "border-[#d4a657]/30 bg-[#1a1510] text-[#d5c5a8] hover:border-[#d4a657]/65"
                    }`}
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#f0c97a]" />
                    <span>{continent.name}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        continent.status === "open"
                          ? "bg-[#173b34] text-[#7ee3ca]"
                          : "bg-[#2a2117] text-[#c4b192]"
                      }`}
                    >
                      {continent.status === "open" ? "운영 중" : "예정"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Guildmaster Briefing + Selected Continent Card */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Guildmaster Briefing Card */}
            <div className="rounded-2xl border border-[#d4a657]/40 bg-[#17120d]/95 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10.5px] uppercase tracking-wider text-[#c9b48c]">
                    GUILDMASTER BRIEFING
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-bold text-[#f5efe3]">
                    {spec.guildMaster.name}{" "}
                    <span className="text-sm font-normal text-[#c9b48c]">
                      · {spec.guildMaster.role}
                    </span>
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/40 bg-[#261d13] px-2.5 py-1 text-[11px] font-semibold text-[#f0c97a]">
                  <Users className="h-3 w-3" />
                  {spec.guildName}
                </span>
              </div>

              <blockquote className="mt-3 flex gap-2 rounded-xl border border-[#d4a657]/25 bg-[#1f1811] p-3 text-xs leading-relaxed text-[#e6dac3]">
                <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#d4a657]" />
                <span>{spec.guildMaster.quote}</span>
              </blockquote>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cbb99b]">
                <span>
                  <strong className="text-[#f0c97a]">길드 의뢰:</strong> {spec.guildMission}
                </span>
                <span>
                  <strong className="text-[#f0c97a]">동료:</strong>{" "}
                  {spec.guildMaster.companions.join(" · ")}
                </span>
              </div>
            </div>

            {/* Planet Mascot · Rekcah Welcoming Partner Card */}
            {planetMascot && (
              <div className="rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#132227]/95 via-[#161918]/95 to-[#1a140e]/95 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                <div className="flex items-start gap-3.5">
                  <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-xl border border-[#d4a657]/35 bg-[#121c21]/90 p-1.5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2 rounded-full blur-md"
                      style={{ backgroundColor: spec.palette.accentSoft }}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={planetMascot.image}
                      alt={`${spec.name} 마스코트 ${planetMascot.name}`}
                      className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#261d13] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
                        <Sparkles className="h-3 w-3" />
                        행성 마스코트 · 리카호 마중 파트너
                      </span>
                      {isMascotBoarded ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/60 bg-[#14332c] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9cf0da]">
                          <CheckCircle2 className="h-3 w-3" />
                          리카호 승선 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1711] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d4c4a8]">
                          <Ship className="h-3 w-3 text-[#f0c97a]" />
                          {spec.name} 마스터 달성 시 리카호 승선
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#f5efe3]">
                      {planetMascot.name}{" "}
                      <span className="text-xs font-normal text-[#c9b48c]">
                        · {planetMascot.species}
                      </span>
                    </h3>
                    <blockquote className="mt-1.5 rounded-lg border-l-2 border-[#d4a657] bg-[#14100c]/85 px-2.5 py-1.5 text-xs leading-relaxed text-[#e6dac3]">
                      “{isMascotBoarded && planetCrewMember ? planetCrewMember.boardingLine : planetMascot.greeting}”
                    </blockquote>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {isMascotBoarded ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#7ee3ca]">
                          <Ship className="h-3.5 w-3.5" />
                          <span>리카호 선원으로 함께 항해 중 ({crew.boardedCount}/{crew.totalCount})</span>
                        </span>
                      ) : (
                        <>
                          <span className="text-[#c9b48c]">
                            {spec.guildName} 장인 인증을 획득하면 승선합니다.
                          </span>
                          <Link
                            href="/guilds"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a]/55 bg-[#2a1f12] px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#3a2a17]"
                          >
                            <span>장인 시험장 (/guilds)</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selected Continent Detail Card */}
            <div className="flex flex-1 flex-col rounded-2xl border border-[#d4a657]/40 bg-[#16130f]/95 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] text-[#c4b192]">
                  {activeContinent.coordinateLabel}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    activeContinent.status === "open"
                      ? "border-[#48a894]/60 bg-[#14332d] text-[#7ee3ca]"
                      : "border-[#d4a657]/40 bg-[#251d14] text-[#d9c5a0]"
                  }`}
                >
                  {activeContinent.status === "open" ? (
                    <BookOpen className="h-3 w-3" />
                  ) : (
                    <Lock className="h-3 w-3" />
                  )}
                  <span>
                    {activeContinent.status === "open" ? "운영 중" : "개방 예정"}
                  </span>
                </span>
              </div>

              <h3 className="mt-2 font-display text-xl font-bold text-[#f5efe3]">
                {activeContinent.name}{" "}
                <span className="text-sm font-normal text-[#c4b192]">
                  · {activeContinent.englishName}
                </span>
              </h3>
              <p className="mt-1 text-xs font-semibold" style={{ color: spec.palette.accent }}>
                {activeContinent.terrain} · {activeContinent.subject}
              </p>

              <p className="mt-3 text-sm leading-relaxed text-[#dfd3be]">
                {activeContinent.summary}
              </p>

              <div className="mt-4 space-y-2 rounded-xl border border-[#d4a657]/25 bg-[#1d1711] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#f0c97a]">
                  <ScrollText className="h-3.5 w-3.5" />
                  <span>핵심 수련 항로</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#dfd3be]">
                  {activeContinent.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#d4a657]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-auto pt-5">
                {activeContinent.status === "open" && activeContinent.href ? (
                  activeContinent.external ? (
                    <a
                      href={activeContinent.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/75 bg-gradient-to-b from-[#9a6b2f] to-[#7c5321] px-4 py-2.5 text-sm font-bold text-[#fff8e6] shadow-md transition hover:from-[#b07c38] hover:to-[#8e6026]"
                    >
                      <span>{activeContinent.ctaLabel ?? `${activeContinent.name} 출항`}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <Link
                      href={activeContinent.href}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/75 bg-gradient-to-b from-[#9a6b2f] to-[#7c5321] px-4 py-2.5 text-sm font-bold text-[#fff8e6] shadow-md transition hover:from-[#b07c38] hover:to-[#8e6026]"
                    >
                      <span>{activeContinent.ctaLabel ?? `${activeContinent.name} 출항`}</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  )
                ) : (
                  <div className="rounded-xl border border-[#d4a657]/30 bg-[#211a12] px-4 py-3 text-xs leading-relaxed text-[#d4c4a8]">
                    <p className="font-semibold text-[#f0c97a]">
                      {activeContinent.name} 항로 개척 준비 중입니다
                    </p>
                    <p className="mt-1">
                      개방 전까지 지구 근교 답사 또는 운영 중인 길드 대륙에서 기초 역량을 단련해 두실 수 있습니다.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

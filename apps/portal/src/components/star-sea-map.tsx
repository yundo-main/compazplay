"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent } from "react";
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Footprints,
  GitBranch,
  Globe2,
  Map as MapIcon,
  Orbit,
  Radio,
  Sailboat,
  Sparkles,
  Users,
} from "lucide-react";
import {
  computeRekcahCrew,
  fetchRekcahCrewState,
  loadLocalRekcahCrewState,
  type RekcahCrewSummary,
} from "@/lib/voyage";

export type StarSeaPlanetKey =
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export interface StarSeaContinentBrief {
  key: string;
  name: string;
  terrain: string;
  subject: string;
  status: "open" | "planned";
  href?: string;
  external?: boolean;
}

export interface StarSeaPlanetMeta {
  key: StarSeaPlanetKey;
  name: string;
  shortName: string;
  englishName: string;
  etymology: string;
  guildName: string;
  guildMaster: string;
  summary: string;
  cx: number;
  cy: number;
  radius: number;
  ringTilt: number;
  routeCtrlOffset: { dx: number; dy: number };
  landSeed: number;
  palette: {
    oceanLight: string;
    oceanMid: string;
    oceanDark: string;
    landFill: string;
    landStroke: string;
    cloudFill: string;
    accent: string;
    ringStroke: string;
    badgeBg: string;
  };
  continents: readonly StarSeaContinentBrief[];
}

export const STAR_SEA_PLANETS: readonly StarSeaPlanetMeta[] = [
  {
    key: "secura",
    name: "시큐라 행성",
    shortName: "시큐라",
    englishName: "Secura",
    etymology: "Security (보안)",
    guildName: "보안 길드",
    guildMaster: "사이퍼",
    summary:
      "리눅스 시스템 권한 제어와 서버 하드닝, 암호화·웹 보안 방어를 수련하는 보안 길드의 요새 행성입니다.",
    cx: 294,
    cy: 394,
    radius: 29,
    ringTilt: -18,
    routeCtrlOffset: { dx: -26, dy: 52 },
    landSeed: 0,
    palette: {
      oceanLight: "#3b6c7d",
      oceanMid: "#214654",
      oceanDark: "#0e222b",
      landFill: "#9eb89e",
      landStroke: "#d9ccb0",
      cloudFill: "#f4ebd9",
      accent: "#8ccfd9",
      ringStroke: "#c9a252",
      badgeBg: "#0d1b24",
    },
    continents: [
      {
        key: "linux",
        name: "쉘리아 대륙",
        terrain: "대륙",
        subject: "리눅스 · 쉘 실습",
        status: "open",
        href: "https://linux.compazplay.com",
        external: true,
      },
      {
        key: "crypto",
        name: "크립토스 요새섬",
        terrain: "섬",
        subject: "웹 보안 · 인증 · 암호화",
        status: "planned",
      },
    ],
  },
  {
    key: "hexaris",
    name: "헥사리스 행성",
    shortName: "헥사리스",
    englishName: "Hexaris",
    etymology: "Hexadecimal (16진수)",
    guildName: "인프라 길드",
    guildMaster: "헬름",
    summary:
      "가상화, 컨테이너, 오케스트레이션, 클라우드 아키텍처까지 4대 인프라 대륙이 펼쳐진 산업·함대 행성입니다.",
    cx: 162,
    cy: 204,
    radius: 31,
    ringTilt: 16,
    routeCtrlOffset: { dx: -22, dy: -56 },
    landSeed: 1,
    palette: {
      oceanLight: "#8a6233",
      oceanMid: "#573c1c",
      oceanDark: "#26190b",
      landFill: "#d6b372",
      landStroke: "#f4ebd9",
      cloudFill: "#ede2cc",
      accent: "#e8c074",
      ringStroke: "#c9a252",
      badgeBg: "#1b140d",
    },
    continents: [
      {
        key: "virtualization",
        name: "미러포지 계곡",
        terrain: "대륙",
        subject: "가상화 · 하이퍼바이저 · VM",
        status: "planned",
      },
      {
        key: "docker",
        name: "컨테이너 자유항",
        terrain: "섬",
        subject: "Docker · 컨테이너 패키징",
        status: "open",
        href: "/docker",
      },
      {
        key: "kubernetes",
        name: "헬름스피어 군도",
        terrain: "군도",
        subject: "Kubernetes · 오케스트레이션",
        status: "planned",
      },
      {
        key: "cloud",
        name: "스트라투스 고원",
        terrain: "고원",
        subject: "클라우드 아키텍처 · IaC",
        status: "planned",
      },
    ],
  },
  {
    key: "asciia",
    name: "아스키아 행성",
    shortName: "아스키아",
    englishName: "Asciia",
    etymology: "ASCII (문자 코드)",
    guildName: "프론트엔드 길드",
    guildMaster: "마르카",
    summary:
      "웹 표준(HTML·CSS·JS)과 React 컴포넌트 아키텍처를 조형하는 프론트엔드 길드의 해양 행성입니다.",
    cx: 318,
    cy: 96,
    radius: 28,
    ringTilt: -22,
    routeCtrlOffset: { dx: -44, dy: -26 },
    landSeed: 2,
    palette: {
      oceanLight: "#346982",
      oceanMid: "#1e4559",
      oceanDark: "#0d212d",
      landFill: "#94bec2",
      landStroke: "#e6dbc3",
      cloudFill: "#f4ebd9",
      accent: "#96d2de",
      ringStroke: "#c9a252",
      badgeBg: "#0d1b24",
    },
    continents: [
      {
        key: "hyperia",
        name: "히페리아 대륙",
        terrain: "대륙",
        subject: "HTML · CSS · JavaScript",
        status: "planned",
      },
      {
        key: "componenta",
        name: "컴포넨타 군도",
        terrain: "군도",
        subject: "React 컴포넌트 · 상태 관리",
        status: "planned",
      },
    ],
  },
  {
    key: "boolia",
    name: "불리아 행성",
    shortName: "불리아",
    englishName: "Boolia",
    etymology: "Boolean (참/거짓)",
    guildName: "풀스택 길드",
    guildMaster: "아르킴",
    summary:
      "요구사항 설계부터 서버·API 구현, CI/CD 자동화 배포까지 제품 전 주기를 다루는 풀스택 길드의 행성입니다.",
    cx: 652,
    cy: 96,
    radius: 30,
    ringTilt: 20,
    routeCtrlOffset: { dx: 46, dy: -26 },
    landSeed: 3,
    palette: {
      oceanLight: "#826534",
      oceanMid: "#533f1e",
      oceanDark: "#241b0c",
      landFill: "#d7b978",
      landStroke: "#f4ebd9",
      cloudFill: "#ede2cc",
      accent: "#f0c97a",
      ringStroke: "#c9a252",
      badgeBg: "#1b150d",
    },
    continents: [
      {
        key: "sweng",
        name: "청사진 군도",
        terrain: "군도",
        subject: "소프트웨어 공학 · 설계",
        status: "open",
        href: "/sw",
      },
      {
        key: "cicd",
        name: "톱니바퀴 조선소",
        terrain: "반도",
        subject: "CI/CD · 자동화 파이프라인",
        status: "planned",
      },
      {
        key: "serva",
        name: "세르바 대륙",
        terrain: "대륙",
        subject: "서버 · REST API · DB 연동",
        status: "planned",
      },
    ],
  },
  {
    key: "logica",
    name: "로지카 행성",
    shortName: "로지카",
    englishName: "Logica",
    etymology: "Logic (논리)",
    guildName: "데이터 길드",
    guildMaster: "케플러",
    summary:
      "탐색적 데이터 분석(EDA), 통계 추론, 가설검정과 지표 대시보드를 정밀 측량하는 데이터 길드의 평원 행성입니다.",
    cx: 804,
    cy: 222,
    radius: 28,
    ringTilt: -15,
    routeCtrlOffset: { dx: 24, dy: -48 },
    landSeed: 4,
    palette: {
      oceanLight: "#2e7264",
      oceanMid: "#1c4b42",
      oceanDark: "#0d2621",
      landFill: "#8cc2ab",
      landStroke: "#e7dec8",
      cloudFill: "#f4ebd9",
      accent: "#7ee3ca",
      ringStroke: "#c9a252",
      badgeBg: "#0d1f1c",
    },
    continents: [
      {
        key: "data",
        name: "메트리카 평원",
        terrain: "대륙",
        subject: "EDA · 통계 · 가설검정 · 대시보드",
        status: "open",
        href: "/data",
      },
    ],
  },
  {
    key: "langlia",
    name: "랑글리아 행성",
    shortName: "랑글리아",
    englishName: "Langlia",
    etymology: "Language (언어 모델)",
    guildName: "AI 길드",
    guildMaster: "아리아",
    summary:
      "머신러닝 예측 모델링과 LangChain·LangGraph 멀티 에이전트 아키텍처를 탐구하는 AI 길드의 행성입니다.",
    cx: 730,
    cy: 394,
    radius: 30,
    ringTilt: 19,
    routeCtrlOffset: { dx: 36, dy: 44 },
    landSeed: 5,
    palette: {
      oceanLight: "#6a4f69",
      oceanMid: "#433145",
      oceanDark: "#1d1520",
      landFill: "#c2a8b4",
      landStroke: "#ede2cc",
      cloudFill: "#f4ebd9",
      accent: "#e2c4c9",
      ringStroke: "#c9a252",
      badgeBg: "#1a141d",
    },
    continents: [
      {
        key: "ml",
        name: "그라디엔트 고원",
        terrain: "고원",
        subject: "머신러닝 · 모델 학습 · 평가",
        status: "planned",
      },
      {
        key: "agent",
        name: "오라클 그래프 성채",
        terrain: "신대륙",
        subject: "LangChain · LangGraph · RAG",
        status: "planned",
      },
    ],
  },
] as const;

const VIEW_W = 960;
const VIEW_H = 540;
const EARTH_X = 480;
const EARTH_Y = 270;
const EARTH_R = 46;

const WARP_GATE_X = 544;
const WARP_GATE_Y = 244;

const SHELTER_X = 404;
const SHELTER_Y = 198;

export interface StarSeaMapProps {
  onSelectPlanet?: (planetKey: string) => void;
  onOpenShelter?: () => void;
  onOpenVoyage?: (planetKey?: string) => void;
  onOpenEarthMap?: () => void;
  /** @deprecated Use onOpenEarthMap instead */
  onOpenEarthGlobe?: () => void;
  selectedPlanetKey?: string;
}

function evalQuadBezier(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number
) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

/** Generate distinct cartographic continent shapes per planet seed */
function getPlanetLandPaths(r: number, seed: number): [string, string, string] {
  const s = seed % 3;
  if (s === 0) {
    return [
      `M ${-r * 0.68} ${-r * 0.22} C ${-r * 0.42} ${-r * 0.62}, ${r * 0.08} ${-r * 0.52}, ${r * 0.16} ${-r * 0.12} C ${r * 0.06} ${r * 0.14}, ${-r * 0.28} ${r * 0.24}, ${-r * 0.62} ${r * 0.06} Z`,
      `M ${r * 0.06} ${r * 0.12} C ${r * 0.36} ${-r * 0.1}, ${r * 0.72} ${r * 0.08}, ${r * 0.64} ${r * 0.42} C ${r * 0.38} ${r * 0.68}, ${-r * 0.06} ${r * 0.52}, ${-r * 0.08} ${r * 0.28} Z`,
      `M ${-r * 0.35} ${r * 0.46} Q ${-r * 0.1} ${r * 0.38}, ${r * 0.12} ${r * 0.62} Q ${-r * 0.16} ${r * 0.74}, ${-r * 0.38} ${r * 0.58} Z`,
    ];
  }
  if (s === 1) {
    return [
      `M ${-r * 0.56} ${-r * 0.46} C ${-r * 0.14} ${-r * 0.68}, ${r * 0.46} ${-r * 0.44}, ${r * 0.52} ${-r * 0.08} C ${r * 0.24} ${r * 0.06}, ${-r * 0.22} ${-r * 0.02}, ${-r * 0.54} ${-r * 0.18} Z`,
      `M ${-r * 0.66} ${r * 0.14} C ${-r * 0.34} ${r * 0.02}, ${r * 0.06} ${r * 0.24}, ${-r * 0.08} ${r * 0.58} C ${-r * 0.38} ${r * 0.66}, ${-r * 0.68} ${r * 0.42}, ${-r * 0.66} ${r * 0.14} Z`,
      `M ${r * 0.22} ${r * 0.18} C ${r * 0.52} ${r * 0.1}, ${r * 0.72} ${r * 0.32}, ${r * 0.5} ${r * 0.56} C ${r * 0.26} ${r * 0.58}, ${r * 0.12} ${r * 0.36}, ${r * 0.22} ${r * 0.18} Z`,
    ];
  }
  return [
    `M ${-r * 0.72} ${-r * 0.06} C ${-r * 0.52} ${-r * 0.54}, ${-r * 0.02} ${-r * 0.62}, ${r * 0.1} ${-r * 0.24} C ${-r * 0.08} ${r * 0.08}, ${-r * 0.42} ${r * 0.32}, ${-r * 0.68} ${r * 0.18} Z`,
    `M ${r * 0.18} ${-r * 0.36} C ${r * 0.52} ${-r * 0.46}, ${r * 0.74} ${-r * 0.12}, ${r * 0.58} ${r * 0.24} C ${r * 0.34} ${r * 0.38}, ${r * 0.08} ${r * 0.12}, ${r * 0.18} ${-r * 0.36} Z`,
    `M ${-r * 0.22} ${r * 0.32} C ${r * 0.08} ${r * 0.24}, ${r * 0.36} ${r * 0.48}, ${r * 0.18} ${r * 0.68} C ${-r * 0.12} ${r * 0.72}, ${-r * 0.34} ${r * 0.52}, ${-r * 0.22} ${r * 0.32} Z`,
  ];
}

export function StarSeaMap({
  onSelectPlanet,
  onOpenShelter,
  onOpenVoyage,
  onOpenEarthMap,
  onOpenEarthGlobe,
  selectedPlanetKey,
}: StarSeaMapProps) {
  const [internalSelected, setInternalSelected] = useState<string>(
    selectedPlanetKey ?? "earth"
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [crew, setCrew] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] })
  );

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

  const activeKey = selectedPlanetKey ?? internalSelected;
  const activePlanet =
    STAR_SEA_PLANETS.find((p) => p.key === activeKey) ?? null;
  const isEarthSelected = activeKey === "earth";
  const handleEarthMapAction = onOpenEarthMap ?? onOpenEarthGlobe;

  const shipTargetPlanet = activePlanet ?? STAR_SEA_PLANETS[0];

  function handleSelect(key: string) {
    setInternalSelected(key);
    onSelectPlanet?.(key);
  }

  function handleKeyActivate(event: KeyboardEvent<SVGGElement>, action: () => void) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  }

  function handleShelterClick() {
    if (onOpenShelter) {
      onOpenShelter();
    } else {
      window.location.assign("/shelter");
    }
  }

  function handleVoyageClick(planetKey?: string) {
    if (onOpenVoyage) {
      onOpenVoyage(planetKey);
    } else if (planetKey) {
      window.location.assign(`/planets/${planetKey}`);
    }
  }

  // Compute Protocola route geometry from Stone Warp Gate to each guild planet
  const routeMap = STAR_SEA_PLANETS.map((planet) => {
    const angle = Math.atan2(planet.cy - WARP_GATE_Y, planet.cx - WARP_GATE_X);
    const startX = WARP_GATE_X + Math.cos(angle) * 14;
    const startY = WARP_GATE_Y + Math.sin(angle) * 14;
    const endX = planet.cx - Math.cos(angle) * (planet.radius + 11);
    const endY = planet.cy - Math.sin(angle) * (planet.radius + 11);
    const ctrlX = (startX + endX) / 2 + planet.routeCtrlOffset.dx;
    const ctrlY = (startY + endY) / 2 + planet.routeCtrlOffset.dy;
    const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    const shipPt = evalQuadBezier(0.52, startX, startY, ctrlX, ctrlY, endX, endY);
    const waypoints = [0.27, 0.74].map((t) =>
      evalQuadBezier(t, startX, startY, ctrlX, ctrlY, endX, endY)
    );
    return { planet, d, shipPt, waypoints };
  });

  const activeRoute =
    routeMap.find((r) => r.planet.key === shipTargetPlanet.key) ?? routeMap[0];

  const earthDegreeTicks = Array.from({ length: 24 }, (_, idx) => {
    const rad = (idx * 15 * Math.PI) / 180;
    const isCardinal = idx % 6 === 0;
    const inner = EARTH_R + 5.5;
    const outer = EARTH_R + (isCardinal ? 12.5 : 9);
    return {
      idx,
      isCardinal,
      x1: Math.cos(rad) * inner,
      y1: Math.sin(rad) * inner,
      x2: Math.cos(rad) * outer,
      y2: Math.sin(rad) * outer,
    };
  });

  return (
    <section
      aria-label="컴파즈 성해 지도 (CompaZ Star Sea Map)"
      className="flex flex-col overflow-hidden rounded-2xl border-2 border-[#c9a252]/65 bg-[#0d1b24] shadow-[0_24px_56px_rgba(0,0,0,0.68)] ring-1 ring-[#f4ebd9]/15 select-none"
    >
      {/* Top Astronomical Atlas Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#c9a252]/40 bg-gradient-to-r from-[#122633]/96 via-[#0d1b24]/96 to-[#17120c]/96 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#c9a252]/70 bg-[#1a140d] text-[#f4ebd9] shadow-[inset_0_0_8px_rgba(201,162,82,0.28)]">
            <Orbit className="h-4 w-4 text-[#c9a252]" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-[#f4ebd9] sm:text-base">
              컴파즈 성해 고지도 · CompaZ Star Sea Atlas
            </h2>
            <p className="truncate font-mono text-[10.5px] tracking-wide text-[#c9b798]">
              EARTH · 6 GUILD PLANETS · PROTOCOLA STAR ROUTES · REKCAH
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => handleVoyageClick(activePlanet?.key)}
            title="리카호 갑판 선원 확인 및 별바다 출항"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#c9a252]/65 bg-[#1b150e]/95 px-2.5 py-1 font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#2a2013] cursor-pointer"
          >
            <Sailboat className="h-3 w-3 text-[#7ee3ca]" />
            <span className="font-mono tabular-nums">
              리카호 선원 ({crew.boardedCount}/{crew.totalCount})
            </span>
            {crew.boardedCrew.length > 0 && (
              <span className="flex items-center -space-x-1.5 pl-0.5">
                {crew.boardedCrew.slice(0, 5).map((member) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={member.id}
                    src={member.image}
                    alt={member.name}
                    title={`${member.name} 승선 완료`}
                    className="h-4 w-4 rounded-full border border-[#f0c97a] bg-[#121c21] object-contain"
                  />
                ))}
                {crew.boardedCrew.length > 5 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-[#c9a252]/60 bg-[#261c11] px-1 font-mono text-[8.5px] font-bold text-[#f0c97a]">
                    +{crew.boardedCrew.length - 5}
                  </span>
                )}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => handleSelect("earth")}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold transition cursor-pointer ${
              isEarthSelected
                ? "border-[#c9a252] bg-[#f4ebd9] text-[#231911] shadow-sm"
                : "border-[#c9a252]/45 bg-[#122633]/90 text-[#ede2cc] hover:border-[#c9a252]"
            }`}
          >
            <Globe2 className="h-3 w-3 text-[#2d6a5e]" />
            <span>지구 (공통 기초)</span>
          </button>
          <button
            type="button"
            onClick={handleShelterClick}
            className="inline-flex items-center gap-1 rounded-full border border-[#c9a252]/55 bg-[#1d160e]/92 px-2.5 py-1 font-semibold text-[#f4ebd9] transition hover:border-[#f0c97a] hover:bg-[#2a2014] cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#c9a252]" />
            <span>성좌의 틈 · 쉘터</span>
          </button>
        </div>
      </div>

      {/* 16:9 Illustrated 2D Astronomical Atlas Canvas */}
      <div className="relative w-full aspect-[16/9] overflow-hidden bg-[#0d1b24]">
        {/* Illustrated Medieval Celestial Atlas Background */}
        <img
          src="/images/star-sea-atlas-bg.jpg"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        />

        {/* Subtle Parchment-Ink Vignette & Antique Inner Brass Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 50%, rgba(13, 27, 36, 0.04) 48%, rgba(13, 20, 26, 0.38) 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 sm:inset-3 rounded-lg border border-[#c9a252]/38 shadow-[inset_0_0_24px_rgba(13,27,36,0.45)]"
        />

        {/* Four Ornate Antique Brass Corner Brackets */}
        {(
          [
            "top-1.5 left-1.5 sm:top-2.5 sm:left-2.5",
            "top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 -scale-x-100",
            "bottom-1.5 left-1.5 sm:bottom-2.5 sm:left-2.5 -scale-y-100",
            "bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-2.5 -scale-x-100 -scale-y-100",
          ] as const
        ).map((posClass, idx) => (
          <svg
            key={idx}
            aria-hidden="true"
            viewBox="0 0 36 36"
            className={`pointer-events-none absolute z-10 h-6 w-6 sm:h-8 sm:w-8 ${posClass}`}
          >
            <path
              d="M 2 30 L 2 4 C 2 2.9 2.9 2 4 2 L 30 2"
              fill="none"
              stroke="#c9a252"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M 6 22 L 6 6 L 22 6"
              fill="none"
              stroke="#f4ebd9"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
            <circle cx="6.5" cy="6.5" r="2.2" fill="#c9a252" stroke="#122633" strokeWidth="0.8" />
          </svg>
        ))}

        {/* Interactive Celestial & Cartographic SVG Layer */}
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="relative z-10 block h-full w-full"
          role="img"
          aria-label="중앙 지구와 고대 석조 워프게이트, 성좌의 틈 달, 6대 길드 행성과 성간 항로 프로토콜라, 범선 리카호가 표시된 컴파즈 성해 2D 천문 고지도"
        >
          <defs>
            {/* Earth Painterly Ocean & Spherical Limb Shadow */}
            <radialGradient id="starsea-earth-ocean" cx="34%" cy="30%" r="74%">
              <stop offset="0%" stopColor="#357181" />
              <stop offset="50%" stopColor="#194252" />
              <stop offset="100%" stopColor="#0b1b24" />
            </radialGradient>
            <radialGradient id="starsea-sphere-shade" cx="30%" cy="26%" r="72%">
              <stop offset="0%" stopColor="rgba(244, 235, 217, 0.24)" />
              <stop offset="52%" stopColor="rgba(13, 27, 36, 0)" />
              <stop offset="100%" stopColor="rgba(8, 15, 20, 0.52)" />
            </radialGradient>
            <radialGradient id="starsea-earth-halo" cx="50%" cy="50%" r="50%">
              <stop offset="30%" stopColor="rgba(201, 162, 82, 0.26)" />
              <stop offset="68%" stopColor="rgba(45, 106, 94, 0.14)" />
              <stop offset="100%" stopColor="rgba(13, 27, 36, 0)" />
            </radialGradient>
            <radialGradient id="starsea-shelter-moon" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fff8e6" />
              <stop offset="56%" stopColor="#ede2cc" />
              <stop offset="100%" stopColor="#b8873c" />
            </radialGradient>
            <radialGradient id="starsea-rekcah-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(244, 216, 140, 0.34)" />
              <stop offset="54%" stopColor="rgba(201, 162, 82, 0.14)" />
              <stop offset="100%" stopColor="rgba(13, 27, 36, 0)" />
            </radialGradient>
            <linearGradient id="starsea-rekcah-hull" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#9c6632" />
              <stop offset="52%" stopColor="#653c19" />
              <stop offset="100%" stopColor="#2e190a" />
            </linearGradient>
            <linearGradient id="starsea-rekcah-sail" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fbf4e3" />
              <stop offset="58%" stopColor="#ebd9b7" />
              <stop offset="100%" stopColor="#c5a46b" />
            </linearGradient>
            <linearGradient id="starsea-rekcah-sail-back" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#eee2ca" />
              <stop offset="100%" stopColor="#ae8d57" />
            </linearGradient>
            <radialGradient id="starsea-rekcah-lantern" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff8d6" />
              <stop offset="48%" stopColor="rgba(244, 200, 102, 0.72)" />
              <stop offset="100%" stopColor="rgba(201, 162, 82, 0)" />
            </radialGradient>
            <linearGradient id="starsea-parchment-band" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f4ebd9" />
              <stop offset="100%" stopColor="#e5d6b8" />
            </linearGradient>
            <linearGradient id="starsea-brass-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f4ebd9" />
              <stop offset="45%" stopColor="#c9a252" />
              <stop offset="100%" stopColor="#8d6528" />
            </linearGradient>
            <filter id="starsea-plate-shadow" x="-14%" y="-20%" width="128%" height="150%">
              <feDropShadow dx="0" dy="3" stdDeviation="2.6" floodColor="#070e13" floodOpacity="0.68" />
            </filter>
            <clipPath id="starsea-earth-clip">
              <circle cx={0} cy={0} r={EARTH_R} />
            </clipPath>
            {STAR_SEA_PLANETS.map((planet) => (
              <radialGradient
                key={`grad-${planet.key}`}
                id={`starsea-planet-${planet.key}`}
                cx="34%"
                cy="28%"
                r="74%"
              >
                <stop offset="0%" stopColor={planet.palette.oceanLight} />
                <stop offset="56%" stopColor={planet.palette.oceanMid} />
                <stop offset="100%" stopColor={planet.palette.oceanDark} />
              </radialGradient>
            ))}
            {STAR_SEA_PLANETS.map((planet) => (
              <clipPath
                key={`clip-${planet.key}`}
                id={`starsea-clip-${planet.key}`}
              >
                <circle cx={0} cy={0} r={planet.radius} />
              </clipPath>
            ))}
          </defs>

          {/* Subtle Cartographic Ecliptic Guide synced with the illustrated rings */}
          <g pointerEvents="none" opacity="0.4">
            <ellipse
              cx={EARTH_X}
              cy={EARTH_Y}
              rx={324}
              ry={194}
              fill="none"
              stroke="#c9a252"
              strokeOpacity="0.42"
              strokeWidth="1"
              strokeDasharray="4 6"
            />
            <circle
              cx={EARTH_X}
              cy={EARTH_Y}
              r={104}
              fill="none"
              stroke="#c9a252"
              strokeOpacity="0.34"
              strokeWidth="0.9"
              strokeDasharray="2.5 5"
            />
          </g>

          {/* Protocola Star Routes (성간 항로 · 프로토콜라) */}
          <g pointerEvents="none">
            {routeMap.map(({ planet, d, waypoints }) => {
              const isSelected = activeKey === planet.key;
              const isHovered = hoveredKey === planet.key;
              const highlight = isSelected || isHovered;
              return (
                <g key={`route-${planet.key}`}>
                  {highlight && (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(244, 235, 217, 0.24)"
                      strokeWidth="5.5"
                      strokeLinecap="round"
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={highlight ? "#f4d88c" : "#c9a252"}
                    strokeOpacity={highlight ? 0.96 : 0.56}
                    strokeWidth={highlight ? 2.1 : 1.35}
                    strokeDasharray="6 5"
                    strokeLinecap="round"
                  />
                  {waypoints.map((pt, i) => (
                    <polygon
                      key={i}
                      points={`${pt.x},${pt.y - 3.2} ${pt.x + 3.2},${pt.y} ${pt.x},${pt.y + 3.2} ${pt.x - 3.2},${pt.y}`}
                      fill={highlight ? "#f4ebd9" : "#c9a252"}
                      fillOpacity={highlight ? 0.96 : 0.7}
                      stroke="#0d1b24"
                      strokeWidth="0.7"
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* Protocola Cartographic Cartouche Ribbon */}
          <g pointerEvents="none" transform="translate(480, 492)" filter="url(#starsea-plate-shadow)">
            <rect
              x={-112}
              y={-11}
              width={224}
              height={22}
              rx={4}
              fill="#0d1b24"
              fillOpacity="0.94"
              stroke="#c9a252"
              strokeWidth="1"
            />
            <line x1={-105} y1={0} x2={-94} y2={0} stroke="#c9a252" strokeWidth="1" />
            <line x1={94} y1={0} x2={105} y2={0} stroke="#c9a252" strokeWidth="1" />
            <text
              textAnchor="middle"
              y={3.5}
              fill="#ede2cc"
              fontSize="9.8"
              fontWeight="700"
              letterSpacing="0.55"
            >
              성간 항로 · 프로토콜라 (Protocola)
            </text>
          </g>

          {/* Central Earth (지구 · 비나리아 대양) — Antique Cartographic Medallion */}
          <g
            role="button"
            tabIndex={0}
            aria-label="지구 · 공통 기초 (비나리아 대양 · 아스트롤라베 환성)"
            aria-pressed={isEarthSelected}
            transform={`translate(${EARTH_X}, ${EARTH_Y})`}
            onClick={() => handleSelect("earth")}
            onKeyDown={(e) => handleKeyActivate(e, () => handleSelect("earth"))}
            onMouseEnter={() => setHoveredKey("earth")}
            onMouseLeave={() => setHoveredKey((k) => (k === "earth" ? null : k))}
            className="cursor-pointer outline-none"
          >
            <title>지구 (Earth · 공통 기초 · 비나리아 대양 · 아스트롤라베 환성)</title>
            <circle r={76} fill="url(#starsea-earth-halo)" />

            {/* Outer Engraved Brass Armillary Ring & Degree Ticks */}
            <circle
              r={EARTH_R + 12}
              fill="none"
              stroke={isEarthSelected || hoveredKey === "earth" ? "#f4d88c" : "#c9a252"}
              strokeOpacity={isEarthSelected || hoveredKey === "earth" ? 0.92 : 0.58}
              strokeWidth={isEarthSelected ? 1.5 : 1.05}
            />
            <circle
              r={EARTH_R + 6}
              fill="none"
              stroke="#c9a252"
              strokeOpacity={isEarthSelected || hoveredKey === "earth" ? 0.85 : 0.45}
              strokeWidth="1"
              strokeDasharray="3 4"
            />
            <g pointerEvents="none">
              {earthDegreeTicks.map((t) => (
                <line
                  key={t.idx}
                  x1={t.x1}
                  y1={t.y1}
                  x2={t.x2}
                  y2={t.y2}
                  stroke={t.isCardinal ? "#f4ebd9" : "#c9a252"}
                  strokeOpacity={t.isCardinal ? 0.9 : 0.52}
                  strokeWidth={t.isCardinal ? 1.4 : 0.85}
                />
              ))}
            </g>

            {/* Earth Sphere */}
            <circle
              r={EARTH_R}
              fill="url(#starsea-earth-ocean)"
              stroke="url(#starsea-brass-ring)"
              strokeWidth={isEarthSelected ? 2.6 : 1.9}
            />

            {/* Painterly Parchment & Emerald Continents + Graticule */}
            <g clipPath="url(#starsea-earth-clip)">
              {/* Subtle Cartographic Graticule */}
              <ellipse cx={0} cy={0} rx={EARTH_R} ry={17} fill="none" stroke="#f4ebd9" strokeOpacity="0.16" strokeWidth="0.7" />
              <ellipse cx={0} cy={0} rx={18} ry={EARTH_R} fill="none" stroke="#f4ebd9" strokeOpacity="0.14" strokeWidth="0.7" />
              <line x1={-EARTH_R} y1={0} x2={EARTH_R} y2={0} stroke="#c9a252" strokeOpacity="0.24" strokeWidth="0.7" />
              <line x1={0} y1={-EARTH_R} x2={0} y2={EARTH_R} stroke="#c9a252" strokeOpacity="0.24" strokeWidth="0.7" />

              {/* Polar Ice Caps (북극 Git · 남극 Ping9) */}
              <ellipse cx={0} cy={-42} rx={27} ry={10} fill="#ebe7dc" fillOpacity="0.82" />
              <ellipse cx={0} cy={43} rx={29} ry={10} fill="#ebe7dc" fillOpacity="0.82" />

              {/* Western Parchment-Emerald Continents */}
              <path
                d="M -36 -18 C -25 -30, -8 -28, -4 -14 C -2 -2, -14 14, -29 12 C -38 8, -41 -6, -36 -18 Z"
                fill="#548269"
                stroke="#ede2cc"
                strokeWidth="1.1"
              />
              <path
                d="M -29 -13 C -21 -21, -11 -18, -10 -10 C -11 -2, -19 5, -27 2 Z"
                fill="#d8c394"
                fillOpacity="0.48"
              />
              {/* Eastern Parchment-Olive Continents */}
              <path
                d="M 10 -20 C 26 -24, 38 -10, 34 8 C 28 22, 12 22, 7 6 C 4 -4, 4 -15, 10 -20 Z"
                fill="#688255"
                stroke="#ede2cc"
                strokeWidth="1.1"
              />
              <path
                d="M 15 -12 C 25 -14, 31 -4, 27 8 C 23 14, 14 12, 13 2 Z"
                fill="#dfd0a8"
                fillOpacity="0.46"
              />
              {/* Southern Archipelago */}
              <path
                d="M -14 20 C -4 16, 12 18, 16 27 C 6 32, -10 31, -14 20 Z"
                fill="#5c846b"
                stroke="#ede2cc"
                strokeWidth="0.9"
              />

              {/* Astrolabe Ring Center Mark */}
              <circle
                cx={0}
                cy={0}
                r={8.5}
                fill="rgba(13, 27, 36, 0.52)"
                stroke="#f0c97a"
                strokeWidth="1.35"
              />
              <circle cx={0} cy={0} r={4.5} fill="none" stroke="#f4ebd9" strokeOpacity="0.7" strokeWidth="0.7" />
              <circle cx={0} cy={0} r={2.2} fill="#f4ebd9" />

              {/* Spherical Shading Overlay */}
              <circle r={EARTH_R} fill="url(#starsea-sphere-shade)" />
            </g>

            {/* Earth 2-Tier Cartographic Parchment / Deep-Navy Brass Nameplate */}
            <g transform="translate(0, 68)" filter="url(#starsea-plate-shadow)">
              <rect
                x={-76}
                y={-17}
                width={152}
                height={36}
                rx={5}
                fill="#0d1b24"
                stroke={isEarthSelected || hoveredKey === "earth" ? "#f4d88c" : "#c9a252"}
                strokeWidth={isEarthSelected ? 1.6 : 1.15}
              />
              {/* Top Parchment Band */}
              <path
                d="M -75 -12 Q -75 -16 -71 -16 L 71 -16 Q 75 -16 75 -12 L 75 1 L -75 1 Z"
                fill="url(#starsea-parchment-band)"
              />
              <line x1={-75} y1={1} x2={75} y2={1} stroke="#b8873c" strokeWidth="0.9" />
              <text
                x={-16}
                y={-4.5}
                textAnchor="middle"
                fill="#231911"
                fontSize="10.8"
                fontWeight="800"
              >
                지구 · 비나리아 대양
              </text>
              {/* Status Pill inside Top Band */}
              <rect x={37} y={-13.5} width={34} height={12.5} rx={6.25} fill="#1b4d42" stroke="#7ee3ca" strokeWidth="0.7" />
              <text x={54} y={-4.8} textAnchor="middle" fill="#e9fff8" fontSize="7.4" fontWeight="700">
                운영 중
              </text>
              {/* Bottom Deep-Navy Band */}
              <text
                textAnchor="middle"
                y={13}
                fill="#ede2cc"
                fontSize="8.4"
                fontWeight="600"
              >
                공통 기초 · 아스트롤라베 환성
              </text>
            </g>
          </g>

          {/* Ancient Stone Warp Gate off Astrolabe Ring Coast */}
          <g
            transform={`translate(${WARP_GATE_X}, ${WARP_GATE_Y})`}
            pointerEvents="none"
          >
            {/* Weathered Carved Stone Arch Ring */}
            <circle
              r={13.5}
              fill="rgba(13, 27, 36, 0.9)"
              stroke="#9a8b72"
              strokeWidth="4.4"
            />
            <circle
              r={13.5}
              fill="none"
              stroke="#c9a252"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle r={7} fill="rgba(201, 162, 82, 0.28)" stroke="#f4ebd9" strokeOpacity="0.6" strokeWidth="0.8" />
            <circle r={2.3} fill="#f4ebd9" />
            <g transform="translate(34, -18)" filter="url(#starsea-plate-shadow)">
              <rect
                x={-37}
                y={-8.5}
                width={74}
                height={17}
                rx={4}
                fill="#0d1b24"
                fillOpacity="0.94"
                stroke="#c9a252"
                strokeWidth="0.95"
              />
              <text textAnchor="middle" y={2.8} fill="#f4ebd9" fontSize="8.3" fontWeight="700">
                석조 워프게이트
              </text>
            </g>
          </g>

          {/* Orbiting Shelter Moon: 성좌의 틈 (Astral Fold) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="성좌의 틈 · 컴파즈 쉘터 (이면 차원 달) 이동"
            transform={`translate(${SHELTER_X}, ${SHELTER_Y})`}
            onClick={handleShelterClick}
            onKeyDown={(e) => handleKeyActivate(e, handleShelterClick)}
            onMouseEnter={() => setHoveredKey("shelter")}
            onMouseLeave={() => setHoveredKey((k) => (k === "shelter" ? null : k))}
            className="cursor-pointer outline-none"
          >
            <title>성좌의 틈 · 컴파즈 쉘터 (이면 차원 · 지구 궤도 달)</title>
            {/* Tilted Brass Armillary Orbit Ring around Shelter Moon */}
            <ellipse
              cx={0}
              cy={0}
              rx={22}
              ry={8.5}
              transform="rotate(-22)"
              fill="none"
              stroke={hoveredKey === "shelter" ? "#f4ebd9" : "#c9a252"}
              strokeOpacity="0.78"
              strokeWidth="1.15"
              strokeDasharray="3 2.5"
            />
            <circle
              r={12.5}
              fill="url(#starsea-shelter-moon)"
              stroke={hoveredKey === "shelter" ? "#f4ebd9" : "#c9a252"}
              strokeWidth="1.4"
            />
            {/* Engraved Crescent Shadow */}
            <path
              d="M 3 -11 A 11 11 0 0 1 3 11 A 7.6 11 0 0 0 3 -11 Z"
              fill="#122633"
              fillOpacity="0.52"
            />
            {/* 4-point Compass Star Spark */}
            <path
              d="M -14 -12 L -12.5 -16 L -11 -12 L -7 -10.5 L -11 -9 L -12.5 -5 L -14 -9 L -18 -10.5 Z"
              fill="#f4ebd9"
              opacity="0.88"
            />
            <g transform="translate(-44, -22)" filter="url(#starsea-plate-shadow)">
              <rect
                x={-46}
                y={-9.5}
                width={92}
                height={19}
                rx={4}
                fill="#0d1b24"
                fillOpacity="0.95"
                stroke={hoveredKey === "shelter" ? "#f4d88c" : "#c9a252"}
                strokeWidth="1"
              />
              <text textAnchor="middle" y={3} fill="#f4ebd9" fontSize="8.8" fontWeight="700">
                성좌의 틈 · 쉘터
              </text>
            </g>
          </g>

          {/* Medieval Star-Sea Sailing Ship: 리카호 (Rekcah) — Antique Celestial Cartography Medallion */}
          {(() => {
            const isRekcahHovered = hoveredKey === "rekcah";
            const shipFacingLeft = shipTargetPlanet.cx < WARP_GATE_X;
            return (
              <g
                role="button"
                tabIndex={0}
                aria-label={`리카호 (Rekcah) — ${shipTargetPlanet.name} 항로 항해 중`}
                transform={`translate(${activeRoute.shipPt.x.toFixed(1)}, ${activeRoute.shipPt.y.toFixed(1)})`}
                onClick={() => handleVoyageClick(shipTargetPlanet.key)}
                onKeyDown={(e) =>
                  handleKeyActivate(e, () => handleVoyageClick(shipTargetPlanet.key))
                }
                onMouseEnter={() => setHoveredKey("rekcah")}
                onMouseLeave={() => setHoveredKey((k) => (k === "rekcah" ? null : k))}
                className="cursor-pointer outline-none"
              >
                <title>{`리카호 (Rekcah) · 클릭하여 ${shipTargetPlanet.name}으로 출항`}</title>

                {/* Warm Star-Sea Astrolabe Aura */}
                <circle
                  r={isRekcahHovered ? 31 : 27}
                  fill="url(#starsea-rekcah-halo)"
                  pointerEvents="none"
                />

                {/* Engraved Antique Brass Medallion Frame (Synced with Earth & Planets) */}
                <circle
                  r={20.5}
                  fill="#0d1b24"
                  fillOpacity={isRekcahHovered ? 0.84 : 0.72}
                  stroke={isRekcahHovered ? "#f4d88c" : "#c9a252"}
                  strokeOpacity={isRekcahHovered ? 0.96 : 0.78}
                  strokeWidth={isRekcahHovered ? 1.5 : 1.05}
                />
                <circle
                  r={17.6}
                  fill="none"
                  stroke="#c9a252"
                  strokeOpacity={isRekcahHovered ? 0.68 : 0.42}
                  strokeWidth="0.75"
                  strokeDasharray="2 3"
                />
                {/* 4 Cardinal Astrolabe Ticks */}
                <g pointerEvents="none" stroke={isRekcahHovered ? "#f4ebd9" : "#c9a252"} strokeOpacity="0.82" strokeWidth="1">
                  <line x1={0} y1={-22.5} x2={0} y2={-19.5} />
                  <line x1={0} y1={19.5} x2={0} y2={22.5} />
                  <line x1={-22.5} y1={0} x2={-19.5} y2={0} />
                  <line x1={19.5} y1={0} x2={22.5} y2={0} />
                </g>

                {/* Directional Caravel Engraving (Faces Target Guild Planet) */}
                <g transform={shipFacingLeft ? "scale(-1, 1)" : undefined}>
                  <g className="voyage-ship-bob">
                    {/* Celestial Star-Dust Wake Trailing Aft */}
                    <path
                      d="M -15.5 9.8 Q -9 12.2 -1.5 10.6 Q 5 12 12 10"
                      fill="none"
                      stroke="#e8cf96"
                      strokeOpacity="0.52"
                      strokeWidth="0.95"
                      strokeLinecap="round"
                    />
                    <path
                      d="M -16.8 7.2 Q -12.5 8.8 -8.2 7.8"
                      fill="none"
                      stroke="#c9a252"
                      strokeOpacity="0.45"
                      strokeWidth="0.75"
                      strokeLinecap="round"
                    />
                    {/* Twinkling Starlight Sparks in Wake */}
                    <path
                      d="M -15 4.2 L -14.4 2.8 L -13.8 4.2 L -12.4 4.8 L -13.8 5.4 L -14.4 6.8 L -15 5.4 L -16.4 4.8 Z"
                      fill="#f4ebd9"
                      className="compaz-star-twinkle"
                    />
                    <circle cx={-12} cy={11.5} r={0.9} fill="#f4d88c" opacity="0.78" />

                    {/* Fine Antique Rigging & Stays */}
                    <g stroke="#d8b97c" strokeOpacity="0.48" strokeWidth="0.6" fill="none">
                      <line x1={0.5} y1={-13.5} x2={15.8} y2={-0.6} />
                      <line x1={0.5} y1={-13.5} x2={-11.2} y2={1.2} />
                      <line x1={6.8} y1={-9.6} x2={15.8} y2={-0.6} />
                      <line x1={-6.4} y1={-7.8} x2={-11.8} y2={0.6} />
                    </g>

                    {/* Bowsprit & Masts */}
                    <line x1={9.2} y1={3.2} x2={16.5} y2={-0.8} stroke="#d4af64" strokeWidth="1.15" strokeLinecap="round" />
                    <line x1={-6.4} y1={-8.2} x2={-6.4} y2={2.6} stroke="#c9a252" strokeWidth="0.9" />
                    <line x1={6.8} y1={-10} x2={6.8} y2={2.8} stroke="#d4af64" strokeWidth="1" />
                    <line x1={0.5} y1={-14.2} x2={0.5} y2={3} stroke="#ebd39f" strokeWidth="1.25" />
                    {/* Main Yardarm */}
                    <line x1={-4.6} y1={-11.2} x2={5.8} y2={-11.2} stroke="#c9a252" strokeWidth="0.95" strokeLinecap="round" />

                    {/* Aft Mizzen Sail */}
                    <path
                      d="M -9.2 -7.4 Q -4.6 -5.2 -5.2 1.8 Q -7.8 1.2 -10.2 2 Q -8.4 -3 -9.2 -7.4 Z"
                      fill="url(#starsea-rekcah-sail-back)"
                      stroke="#9e7334"
                      strokeWidth="0.65"
                    />
                    {/* Fore Sail & Jib */}
                    <path
                      d="M 4.8 -9.2 Q 11.4 -5.4 9.8 1.8 Q 7.2 1.1 4.6 2 Q 6.4 -3.8 4.8 -9.2 Z"
                      fill="url(#starsea-rekcah-sail-back)"
                      stroke="#9e7334"
                      strokeWidth="0.65"
                    />
                    <path
                      d="M 9.6 -5.8 Q 14 -3 14.6 0.6 Q 11.6 0.2 9.4 1.4 Q 10.6 -2.2 9.6 -5.8 Z"
                      fill="url(#starsea-rekcah-sail-back)"
                      fillOpacity="0.92"
                      stroke="#9e7334"
                      strokeWidth="0.55"
                    />

                    {/* Grand Billowing Main Parchment Sail */}
                    <path
                      d="M -4.4 -11.2 Q 0.8 -12.1 5.4 -11.2 Q 9.2 -4.8 5.6 2.2 Q 0.6 1 -4.8 2.3 Q -1.6 -4.6 -4.4 -11.2 Z"
                      fill="url(#starsea-rekcah-sail)"
                      stroke="#9a6b2f"
                      strokeWidth="0.8"
                    />
                    {/* Miniature Antique Brass Compass Rose Emblem on Main Sail */}
                    <g transform="translate(1.2, -4.5)" pointerEvents="none">
                      <circle r={2.45} fill="none" stroke="#9a6b2f" strokeOpacity="0.72" strokeWidth="0.55" />
                      <path
                        d="M 0 -3.4 L 0.75 -0.75 L 3.4 0 L 0.75 0.75 L 0 3.4 L -0.75 0.75 L -3.4 0 L -0.75 -0.75 Z"
                        fill="#b8873c"
                        stroke="#6e4a1b"
                        strokeWidth="0.25"
                      />
                      <circle r={0.65} fill="#fbf4e3" />
                    </g>

                    {/* Antique Patina Pennant Flag */}
                    <path
                      d="M 0.5 -14.4 Q 4.4 -15.6 8.2 -13.9 Q 4.8 -12.8 0.5 -12.6 Z"
                      fill="#3d8c7c"
                      stroke="#d4af64"
                      strokeWidth="0.45"
                    />
                    <circle cx={0.5} cy={-14.4} r={0.9} fill="#f4d88c" />

                    {/* Carved Walnut & Antique Brass Caravel Hull */}
                    <path
                      d="M -13.4 0.6 L -8.4 1.3 L -6.6 2.9 L 9.8 2.9 L 13.6 1.5 L 10.6 8.9 Q 0 11.1 -10.8 8.9 Z"
                      fill="url(#starsea-rekcah-hull)"
                      stroke="#c9a252"
                      strokeWidth="1.05"
                      strokeLinejoin="round"
                    />
                    {/* Hull Brass Sheer Rail & Plank Ribbing */}
                    <path
                      d="M -11.6 4.8 Q 0 6.1 11.6 4.8"
                      fill="none"
                      stroke="#d8b263"
                      strokeOpacity="0.72"
                      strokeWidth="0.75"
                    />
                    <path
                      d="M -10.6 7.1 Q 0 8.3 10.4 7.1"
                      fill="none"
                      stroke="#3b210d"
                      strokeOpacity="0.75"
                      strokeWidth="0.7"
                    />
                    {/* Brass Porthole Rivets */}
                    <circle cx={-5.2} cy={5.8} r={0.8} fill="#f0c97a" />
                    <circle cx={0.2} cy={6.2} r={0.8} fill="#f0c97a" />
                    <circle cx={5.4} cy={5.8} r={0.8} fill="#f0c97a" />

                    {/* Signature Glowing Brass Stern & Bow Lanterns */}
                    <g className="voyage-lantern-glow" pointerEvents="none">
                      <circle cx={-13} cy={-0.7} r={3.6} fill="url(#starsea-rekcah-lantern)" />
                      <circle cx={-13} cy={-0.7} r={1.15} fill="#fff8d6" stroke="#c9a252" strokeWidth="0.4" />
                      <circle cx={12.4} cy={0.3} r={2.8} fill="url(#starsea-rekcah-lantern)" />
                      <circle cx={12.4} cy={0.3} r={0.95} fill="#fff8d6" stroke="#c9a252" strokeWidth="0.35" />
                    </g>
                  </g>
                </g>

                {/* Harmonized 2-Tier Antique Parchment / Deep-Navy Brass Nameplate */}
                <g transform="translate(0, 31)" filter="url(#starsea-plate-shadow)">
                  <rect
                    x={-48}
                    y={-11.5}
                    width={96}
                    height={24}
                    rx={4.5}
                    fill="#0d1b24"
                    stroke={isRekcahHovered ? "#f4d88c" : "#c9a252"}
                    strokeWidth={isRekcahHovered ? 1.45 : 1}
                  />
                  {/* Top Parchment Band */}
                  <path
                    d="M -47 -7.5 Q -47 -10.5 -44 -10.5 L 44 -10.5 Q 47 -10.5 47 -7.5 L 47 0.8 L -47 0.8 Z"
                    fill="url(#starsea-parchment-band)"
                  />
                  <line x1={-47} y1={0.8} x2={47} y2={0.8} stroke="#b8873c" strokeWidth="0.75" />
                  <text
                    textAnchor="middle"
                    y={-2.3}
                    fill="#231911"
                    fontSize="8.4"
                    fontWeight="800"
                  >
                    리카호 · Rekcah
                  </text>
                  <text
                    textAnchor="middle"
                    y={9.4}
                    fill="#ede2cc"
                    fontSize="7.1"
                    fontWeight="600"
                  >
                    {shipTargetPlanet.shortName} 항로 · 출항
                  </text>
                </g>
              </g>
            );
          })()}

          {/* 6 Guild Planets — Illustrated Antique Celestial Orbs */}
          {STAR_SEA_PLANETS.map((planet) => {
            const isSelected = activeKey === planet.key;
            const isHovered = hoveredKey === planet.key;
            const highlight = isSelected || isHovered;
            const openCount = planet.continents.filter((c) => c.status === "open").length;
            const statusText = openCount > 0 ? `${openCount}/${planet.continents.length}` : "예정";
            const rx = planet.radius + 15;
            const ry = Math.round(planet.radius * 0.34);
            const [landA, landB, landC] = getPlanetLandPaths(planet.radius, planet.landSeed);

            return (
              <g
                key={planet.key}
                role="button"
                tabIndex={0}
                aria-label={`${planet.name} (${planet.guildName} · 길드장 ${planet.guildMaster} · ${planet.continents.length}개 대륙)`}
                aria-pressed={isSelected}
                transform={`translate(${planet.cx}, ${planet.cy})`}
                onClick={() => handleSelect(planet.key)}
                onKeyDown={(e) => handleKeyActivate(e, () => handleSelect(planet.key))}
                onMouseEnter={() => setHoveredKey(planet.key)}
                onMouseLeave={() => setHoveredKey((k) => (k === planet.key ? null : k))}
                className="cursor-pointer outline-none"
              >
                <title>{`${planet.name} (${planet.englishName}) · ${planet.guildName} · 길드장 ${planet.guildMaster}`}</title>

                {/* Subtle Compass Halo Ring */}
                <circle
                  r={planet.radius + 9}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : "#c9a252"}
                  strokeOpacity={highlight ? 0.78 : 0.3}
                  strokeWidth={highlight ? 1.3 : 0.85}
                  strokeDasharray={highlight ? "4 3" : "2 5"}
                />

                {/* Back Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`}
                  transform={`rotate(${planet.ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : planet.palette.ringStroke}
                  strokeOpacity={0.55}
                  strokeWidth="1.35"
                />

                {/* Planet Sphere Base */}
                <circle
                  r={planet.radius}
                  fill={`url(#starsea-planet-${planet.key})`}
                  stroke={highlight ? "#f4d88c" : "#c9a252"}
                  strokeWidth={highlight ? 2.2 : 1.5}
                />

                {/* Clipped Illustrated Continents, Cloud Bands, Graticule & Spherical Shading */}
                <g clipPath={`url(#starsea-clip-${planet.key})`}>
                  {/* Cartographic Graticule */}
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={planet.radius}
                    ry={planet.radius * 0.38}
                    fill="none"
                    stroke="#f4ebd9"
                    strokeOpacity="0.16"
                    strokeWidth="0.7"
                  />
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={planet.radius * 0.42}
                    ry={planet.radius}
                    fill="none"
                    stroke="#f4ebd9"
                    strokeOpacity="0.12"
                    strokeWidth="0.7"
                  />
                  {/* Painted Continents */}
                  <path
                    d={landA}
                    fill={planet.palette.landFill}
                    fillOpacity="0.86"
                    stroke={planet.palette.landStroke}
                    strokeOpacity="0.55"
                    strokeWidth="0.75"
                  />
                  <path
                    d={landB}
                    fill={planet.palette.landFill}
                    fillOpacity="0.76"
                    stroke={planet.palette.landStroke}
                    strokeOpacity="0.48"
                    strokeWidth="0.75"
                  />
                  <path
                    d={landC}
                    fill={planet.palette.landFill}
                    fillOpacity="0.68"
                  />
                  {/* Soft Atmospheric Cloud Swirl Band */}
                  <path
                    d={`M ${-planet.radius} ${-planet.radius * 0.12} Q 0 ${-planet.radius * 0.34}, ${planet.radius} ${-planet.radius * 0.04}`}
                    fill="none"
                    stroke={planet.palette.cloudFill}
                    strokeOpacity="0.26"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                  />
                  <path
                    d={`M ${-planet.radius * 0.85} ${planet.radius * 0.28} Q 0 ${planet.radius * 0.14}, ${planet.radius * 0.85} ${planet.radius * 0.34}`}
                    fill="none"
                    stroke={planet.palette.cloudFill}
                    strokeOpacity="0.18"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  {/* Spherical Limb Shading */}
                  <circle r={planet.radius} fill="url(#starsea-sphere-shade)" />
                </g>

                {/* Front Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`}
                  transform={`rotate(${planet.ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : planet.palette.ringStroke}
                  strokeOpacity={0.92}
                  strokeWidth={highlight ? 1.85 : 1.35}
                />

                {/* 2-Tier Antique Parchment / Deep-Navy Brass Nameplate */}
                <g
                  transform={`translate(0, ${planet.radius + 23})`}
                  filter="url(#starsea-plate-shadow)"
                >
                  <rect
                    x={-72}
                    y={-16}
                    width={144}
                    height={34}
                    rx={5}
                    fill="#0d1b24"
                    stroke={highlight ? "#f4d88c" : "#c9a252"}
                    strokeWidth={highlight ? 1.55 : 1.1}
                  />
                  {/* Top Parchment Band */}
                  <path
                    d="M -71 -11 Q -71 -15 -67 -15 L 67 -15 Q 71 -15 71 -11 L 71 1 L -71 1 Z"
                    fill="url(#starsea-parchment-band)"
                  />
                  <line x1={-71} y1={1} x2={71} y2={1} stroke="#b8873c" strokeWidth="0.85" />
                  {/* Planet Korean Name */}
                  <text
                    x={-16}
                    y={-4}
                    textAnchor="middle"
                    fill="#231911"
                    fontSize="10.4"
                    fontWeight="800"
                  >
                    {planet.shortName} 행성
                  </text>
                  {/* Status Badge (1/4, 1/2, 1/3, 1/1, 예정) */}
                  <rect
                    x={37}
                    y={-12.5}
                    width={30}
                    height={11.5}
                    rx={5.75}
                    fill={openCount > 0 ? "#1b4d42" : "#3a2a19"}
                    stroke={openCount > 0 ? "#7ee3ca" : "#c9a252"}
                    strokeWidth="0.65"
                  />
                  <text
                    x={52}
                    y={-4.3}
                    textAnchor="middle"
                    fill={openCount > 0 ? "#e9fff8" : "#f4ebd9"}
                    fontSize="7.4"
                    fontWeight="700"
                  >
                    {statusText}
                  </text>
                  {/* Bottom Deep-Navy Band */}
                  <text
                    textAnchor="middle"
                    y={12.5}
                    fill="#ede2cc"
                    fontSize="8.3"
                    fontWeight="600"
                  >
                    {planet.guildName} · {planet.guildMaster}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Interactive Briefing Bar */}
      <div className="border-t border-[#c9a252]/40 bg-gradient-to-b from-[#122633]/96 to-[#0d1b24] px-4 py-3.5 sm:px-5">
        {activePlanet ? (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                  style={{
                    borderColor: activePlanet.palette.accent,
                    color: activePlanet.palette.accent,
                    backgroundColor: activePlanet.palette.badgeBg,
                  }}
                >
                  <Orbit className="h-3 w-3" />
                  {activePlanet.guildName}
                </span>
                <h3 className="font-display text-base font-bold text-[#f4ebd9] sm:text-lg">
                  {activePlanet.name}{" "}
                  <span className="font-mono text-xs font-normal text-[#c9b798]">
                    ({activePlanet.englishName} · 어원: {activePlanet.etymology})
                  </span>
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#c9a252]/45 bg-[#1e1710] px-2.5 py-0.5 text-[11px] font-semibold text-[#f0c97a]">
                  <Users className="h-3 w-3" />
                  길드장 {activePlanet.guildMaster}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#ede2cc] sm:text-[13px]">
                {activePlanet.summary}
              </p>

              {/* Belonging Continents List */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {activePlanet.continents.map((c) => {
                  const chipClass = `inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    c.status === "open"
                      ? "border-[#48a894]/60 bg-[#132f2a] text-[#a7f2df] hover:border-[#7ee3ca]"
                      : "border-[#c9a252]/30 bg-[#15242e] text-[#d6c7ad]"
                  }`;
                  const content = (
                    <>
                      <Compass className="h-3 w-3 shrink-0" />
                      <span>{c.name}</span>
                      <span className="text-[10px] opacity-80">
                        · {c.status === "open" ? "운영 중" : "예정"}
                      </span>
                    </>
                  );
                  if (c.status === "open" && c.href) {
                    return c.external ? (
                      <a
                        key={c.key}
                        href={c.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={chipClass}
                      >
                        {content}
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </a>
                    ) : (
                      <Link key={c.key} href={c.href} className={chipClass}>
                        {content}
                        <ArrowUpRight className="h-3 w-3 shrink-0" />
                      </Link>
                    );
                  }
                  return (
                    <span key={c.key} className={chipClass}>
                      {content}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-stretch xl:flex-row">
              <Link
                href={
                  activePlanet.key === "langlia"
                    ? "/langlia"
                    : `/planets/${activePlanet.key}`
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#48a894]/60 bg-[#14322d] px-4 py-2 text-xs font-bold text-[#a7f2df] transition hover:border-[#7ee3ca] hover:bg-[#1b433c]"
              >
                <Globe2 className="h-4 w-4" />
                <span>행성 지도 열기</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => handleVoyageClick(activePlanet.key)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c9a252] bg-gradient-to-b from-[#b8873c] to-[#875e24] px-4 py-2 text-xs font-bold text-[#f4ebd9] shadow-md transition hover:brightness-110 cursor-pointer"
              >
                <Sailboat className="h-4 w-4" />
                <span>리카호로 출항</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/55 bg-[#132f2a] px-2.5 py-0.5 text-[11px] font-bold text-[#7ee3ca]">
                  <Anchor className="h-3 w-3" />
                  공통 기초 행성 · 운영 중
                </span>
                <h3 className="font-display text-base font-bold text-[#f4ebd9] sm:text-lg">
                  지구 · Earth (비나리아 대양 · 아스트롤라베 환성)
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#ede2cc] sm:text-[13px]">
                모든 탐험가가 처음 탐험하는 공통 기초 행성입니다. 지구 탐사(피토니아 공방·타불라 서고), 북극 Git 보관소, 남극 Ping9 기지를 마치고 환성 앞바다 석조 워프게이트에서 리카호로 6대 길드 행성으로 출항합니다.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {handleEarthMapAction && (
                <button
                  type="button"
                  onClick={handleEarthMapAction}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#48a894]/65 bg-[#14322d] px-3.5 py-2 text-xs font-bold text-[#a7f2df] transition hover:border-[#7ee3ca] hover:bg-[#1b433c] cursor-pointer"
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  <span>지구 지도 열기</span>
                </button>
              )}
              <Link
                href="/expedition/nearfield"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a252] bg-gradient-to-b from-[#b8873c] to-[#875e24] px-3.5 py-2 text-xs font-bold text-[#f4ebd9] transition hover:brightness-110"
              >
                <Footprints className="h-3.5 w-3.5" />
                <span>지구 탐사 시작</span>
              </Link>
              <Link
                href="/git"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#c9a252]/50 bg-[#1a150e] px-3 py-2 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a]"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>북극 Git</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
              <a
                href="https://ping9.compazplay.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#48a894]/55 bg-[#132b26] px-3 py-2 text-xs font-bold text-[#a7f2df] transition hover:border-[#7ee3ca]"
              >
                <Radio className="h-3.5 w-3.5" />
                <span>남극 Ping9</span>
                <ArrowUpRight className="h-3 w-3" />
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

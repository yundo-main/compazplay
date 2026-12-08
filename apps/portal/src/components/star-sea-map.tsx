"use client";

import Link from "next/link";
import { useState, type KeyboardEvent } from "react";
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Footprints,
  GitBranch,
  Globe2,
  Orbit,
  Radio,
  Sailboat,
  Sparkles,
  Users,
} from "lucide-react";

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
  palette: {
    oceanLight: string;
    oceanMid: string;
    oceanDark: string;
    landFill: string;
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
    englishName: "Secura",
    etymology: "Security (보안)",
    guildName: "보안 길드",
    guildMaster: "사이퍼",
    summary:
      "리눅스 시스템 권한 제어와 서버 하드닝, 암호화·웹 보안 방어를 수련하는 보안 길드의 요새 행성입니다.",
    cx: 204,
    cy: 396,
    radius: 30,
    ringTilt: -18,
    routeCtrlOffset: { dx: -36, dy: 42 },
    palette: {
      oceanLight: "#3b7088",
      oceanMid: "#234a5c",
      oceanDark: "#122731",
      landFill: "#5c9ab3",
      accent: "#7bd3f6",
      ringStroke: "#84c7e0",
      badgeBg: "rgba(18, 39, 49, 0.94)",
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
    englishName: "Hexaris",
    etymology: "Hexadecimal (16진수)",
    guildName: "인프라 길드",
    guildMaster: "헬름",
    summary:
      "가상화, 컨테이너, 오케스트레이션, 클라우드 아키텍처까지 4대 인프라 대륙이 펼쳐진 산업·함대 행성입니다.",
    cx: 148,
    cy: 228,
    radius: 33,
    ringTilt: 16,
    routeCtrlOffset: { dx: -24, dy: -46 },
    palette: {
      oceanLight: "#8e6634",
      oceanMid: "#5b3f1e",
      oceanDark: "#2b1d0d",
      landFill: "#c89551",
      accent: "#e6b86a",
      ringStroke: "#d4a657",
      badgeBg: "rgba(38, 26, 13, 0.94)",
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
    englishName: "Asciia",
    etymology: "ASCII (문자 코드)",
    guildName: "프론트엔드 길드",
    guildMaster: "마르카",
    summary:
      "웹 표준(HTML·CSS·JS)과 React 컴포넌트 아키텍처를 조형하는 프론트엔드 길드의 해양 행성입니다.",
    cx: 300,
    cy: 102,
    radius: 29,
    ringTilt: -22,
    routeCtrlOffset: { dx: -52, dy: -22 },
    palette: {
      oceanLight: "#377294",
      oceanMid: "#214b65",
      oceanDark: "#102736",
      landFill: "#5aa0c4",
      accent: "#8ad7f5",
      ringStroke: "#8ad7f5",
      badgeBg: "rgba(16, 39, 54, 0.94)",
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
    englishName: "Boolia",
    etymology: "Boolean (참/거짓)",
    guildName: "풀스택 길드",
    guildMaster: "아르킴",
    summary:
      "요구사항 설계부터 서버·API 구현, CI/CD 자동화 배포까지 제품 전 주기를 다루는 풀스택 길드의 행성입니다.",
    cx: 660,
    cy: 102,
    radius: 31,
    ringTilt: 20,
    routeCtrlOffset: { dx: 48, dy: -26 },
    palette: {
      oceanLight: "#866833",
      oceanMid: "#57431f",
      oceanDark: "#291f0e",
      landFill: "#cfa65b",
      accent: "#f0c97a",
      ringStroke: "#e6be73",
      badgeBg: "rgba(38, 28, 14, 0.94)",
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
    englishName: "Logica",
    etymology: "Logic (논리)",
    guildName: "데이터 길드",
    guildMaster: "케플러",
    summary:
      "탐색적 데이터 분석(EDA), 통계 추론, 가설검정과 지표 대시보드를 정밀 측량하는 데이터 길드의 평원 행성입니다.",
    cx: 812,
    cy: 228,
    radius: 29,
    ringTilt: -15,
    routeCtrlOffset: { dx: 26, dy: -46 },
    palette: {
      oceanLight: "#2f7567",
      oceanMid: "#1d4f46",
      oceanDark: "#0e2924",
      landFill: "#52a392",
      accent: "#7ee3ca",
      ringStroke: "#6ec7b2",
      badgeBg: "rgba(14, 41, 36, 0.94)",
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
    englishName: "Langlia",
    etymology: "Language (언어 모델)",
    guildName: "AI 길드",
    guildMaster: "아리아",
    summary:
      "머신러닝 예측 모델링과 LangChain·LangGraph 멀티 에이전트 아키텍처를 탐구하는 AI 길드의 행성입니다.",
    cx: 756,
    cy: 396,
    radius: 31,
    ringTilt: 19,
    routeCtrlOffset: { dx: 38, dy: 40 },
    palette: {
      oceanLight: "#78588d",
      oceanMid: "#4f3a5c",
      oceanDark: "#24182c",
      landFill: "#9e7ab8",
      accent: "#d9b3ff",
      ringStroke: "#c79de8",
      badgeBg: "rgba(30, 20, 38, 0.94)",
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
const EARTH_Y = 272;
const EARTH_R = 46;

const WARP_GATE_X = 532;
const WARP_GATE_Y = 250;

const SHELTER_X = 408;
const SHELTER_Y = 202;

const STAR_FIELD = [
  { x: 64, y: 54, r: 1.4, o: 0.7 },
  { x: 118, y: 120, r: 1.1, o: 0.48 },
  { x: 82, y: 342, r: 1.5, o: 0.62 },
  { x: 132, y: 468, r: 1.2, o: 0.52 },
  { x: 248, y: 492, r: 1.4, o: 0.58 },
  { x: 392, y: 46, r: 1.3, o: 0.65 },
  { x: 564, y: 42, r: 1.5, o: 0.68 },
  { x: 856, y: 74, r: 1.4, o: 0.62 },
  { x: 904, y: 158, r: 1.1, o: 0.5 },
  { x: 912, y: 346, r: 1.5, o: 0.64 },
  { x: 866, y: 472, r: 1.2, o: 0.55 },
  { x: 696, y: 494, r: 1.4, o: 0.6 },
  { x: 484, y: 496, r: 1.3, o: 0.54 },
  { x: 356, y: 318, r: 1.1, o: 0.42 },
  { x: 618, y: 312, r: 1.1, o: 0.45 },
  { x: 478, y: 132, r: 1.2, o: 0.52 },
] as const;

export interface StarSeaMapProps {
  onSelectPlanet?: (planetKey: string) => void;
  onOpenShelter?: () => void;
  onOpenVoyage?: (planetKey?: string) => void;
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

export function StarSeaMap({
  onSelectPlanet,
  onOpenShelter,
  onOpenVoyage,
  onOpenEarthGlobe,
  selectedPlanetKey,
}: StarSeaMapProps) {
  const [internalSelected, setInternalSelected] = useState<string>(
    selectedPlanetKey ?? "earth"
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const activeKey = selectedPlanetKey ?? internalSelected;
  const activePlanet =
    STAR_SEA_PLANETS.find((p) => p.key === activeKey) ?? null;
  const isEarthSelected = activeKey === "earth";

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

  // Compute Protocola route geometry from Warp Gate to each planet
  const routeMap = STAR_SEA_PLANETS.map((planet) => {
    const angle = Math.atan2(planet.cy - WARP_GATE_Y, planet.cx - WARP_GATE_X);
    const startX = WARP_GATE_X + Math.cos(angle) * 14;
    const startY = WARP_GATE_Y + Math.sin(angle) * 14;
    const endX = planet.cx - Math.cos(angle) * (planet.radius + 10);
    const endY = planet.cy - Math.sin(angle) * (planet.radius + 10);
    const ctrlX = (startX + endX) / 2 + planet.routeCtrlOffset.dx;
    const ctrlY = (startY + endY) / 2 + planet.routeCtrlOffset.dy;
    const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
    const shipPt = evalQuadBezier(0.52, startX, startY, ctrlX, ctrlY, endX, endY);
    const waypoints = [0.28, 0.74].map((t) =>
      evalQuadBezier(t, startX, startY, ctrlX, ctrlY, endX, endY)
    );
    return { planet, d, shipPt, waypoints };
  });

  const activeRoute =
    routeMap.find((r) => r.planet.key === shipTargetPlanet.key) ?? routeMap[0];

  return (
    <section
      aria-label="컴파즈 성해 지도 (CompaZ Star Sea Map)"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-[#0d161b] shadow-[0_20px_48px_rgba(0,0,0,0.55)] select-none"
    >
      {/* Top Astronomical Chart Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/30 bg-gradient-to-r from-[#14100c]/95 via-[#11191d]/95 to-[#14100c]/95 px-4 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#d4a657]/55 bg-[#221a12] text-[#f0c97a]">
            <Orbit className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate font-display text-sm font-bold text-[#f5efe3] sm:text-base">
              컴파즈 성해 지도 · CompaZ Star Sea
            </h2>
            <p className="truncate font-mono text-[10.5px] text-[#c4b192]">
              EARTH · 6 GUILD PLANETS · PROTOCOLA STAR ROUTES · REKCAH
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => handleSelect("earth")}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold transition cursor-pointer ${
              isEarthSelected
                ? "border-[#f0c97a] bg-[#302314] text-[#fff3cc]"
                : "border-[#d4a657]/35 bg-[#191510]/85 text-[#d7c6a9] hover:border-[#f0c97a]/70"
            }`}
          >
            <Globe2 className="h-3 w-3 text-[#7ee3ca]" />
            <span>지구 (공통 기초)</span>
          </button>
          <button
            type="button"
            onClick={handleShelterClick}
            className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#241b12]/90 px-2.5 py-1 font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#312416] cursor-pointer"
          >
            <Sparkles className="h-3 w-3" />
            <span>성좌의 틈 · 쉘터</span>
          </button>
        </div>
      </div>

      {/* Interactive Celestial SVG Map */}
      <div
        className="relative w-full overflow-hidden"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, #1a2c35 0%, #101b22 48%, #0a1015 100%)",
        }}
      >
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="h-auto w-full block"
          role="img"
          aria-label="중앙 지구와 고대 석조 워프게이트, 성좌의 틈 달, 6대 길드 행성과 성간 항로 프로토콜라, 범선 리카호가 표시된 컴파즈 성해 지도"
        >
          <defs>
            <radialGradient id="starsea-earth-ocean" cx="36%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#2e6078" />
              <stop offset="52%" stopColor="#193b4d" />
              <stop offset="100%" stopColor="#0b1a24" />
            </radialGradient>
            <radialGradient id="starsea-shelter-moon" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fff8e5" />
              <stop offset="58%" stopColor="#ecd49e" />
              <stop offset="100%" stopColor="#b8873c" />
            </radialGradient>
            <radialGradient id="starsea-earth-halo" cx="50%" cy="50%" r="50%">
              <stop offset="35%" stopColor="rgba(126,227,202,0.22)" />
              <stop offset="72%" stopColor="rgba(212,166,87,0.09)" />
              <stop offset="100%" stopColor="rgba(212,166,87,0)" />
            </radialGradient>
            <clipPath id="starsea-earth-clip">
              <circle cx={0} cy={0} r={EARTH_R} />
            </clipPath>
            {STAR_SEA_PLANETS.map((planet) => (
              <radialGradient
                key={`grad-${planet.key}`}
                id={`starsea-planet-${planet.key}`}
                cx="36%"
                cy="30%"
                r="72%"
              >
                <stop offset="0%" stopColor={planet.palette.oceanLight} />
                <stop offset="54%" stopColor={planet.palette.oceanMid} />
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

          {/* Warm Parchment Starfield */}
          <g pointerEvents="none">
            {STAR_FIELD.map((star, idx) => (
              <circle
                key={idx}
                cx={star.x}
                cy={star.y}
                r={star.r}
                fill="#f4e6c8"
                opacity={star.o}
              />
            ))}
          </g>

          {/* Astrolabe Celestial Rings & Cardinal Compass Lines */}
          <g pointerEvents="none" opacity="0.5">
            <ellipse
              cx={EARTH_X}
              cy={EARTH_Y}
              rx={342}
              ry={202}
              fill="none"
              stroke="rgba(212,166,87,0.3)"
              strokeWidth="1.2"
              strokeDasharray="5 7"
            />
            <ellipse
              cx={EARTH_X}
              cy={EARTH_Y}
              rx={240}
              ry={144}
              fill="none"
              stroke="rgba(212,166,87,0.18)"
              strokeWidth="1"
            />
            <circle
              cx={EARTH_X}
              cy={EARTH_Y}
              r={104}
              fill="none"
              stroke="rgba(201,162,82,0.28)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />
            <line
              x1={EARTH_X}
              y1={16}
              x2={EARTH_X}
              y2={VIEW_H - 16}
              stroke="rgba(212,166,87,0.12)"
              strokeDasharray="3 7"
            />
            <line
              x1={28}
              y1={EARTH_Y}
              x2={VIEW_W - 28}
              y2={EARTH_Y}
              stroke="rgba(212,166,87,0.12)"
              strokeDasharray="3 7"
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
                      stroke="rgba(240,201,122,0.22)"
                      strokeWidth="6"
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={highlight ? "#f0c97a" : planet.palette.ringStroke}
                    strokeOpacity={highlight ? 0.92 : 0.42}
                    strokeWidth={highlight ? 2.1 : 1.25}
                    strokeDasharray="6 5"
                  />
                  {waypoints.map((pt, i) => (
                    <polygon
                      key={i}
                      points={`${pt.x},${pt.y - 3} ${pt.x + 3},${pt.y} ${pt.x},${pt.y + 3} ${pt.x - 3},${pt.y}`}
                      fill={highlight ? "#fff3cc" : planet.palette.accent}
                      fillOpacity={highlight ? 0.95 : 0.55}
                    />
                  ))}
                </g>
              );
            })}
          </g>

          {/* Protocola Route Label Watermark */}
          <g pointerEvents="none" transform="translate(480, 464)">
            <rect
              x={-106}
              y={-11}
              width={212}
              height={22}
              rx={11}
              fill="rgba(14, 19, 24, 0.85)"
              stroke="rgba(212,166,87,0.38)"
              strokeWidth="1"
            />
            <text
              textAnchor="middle"
              y={3.5}
              fill="#d8c5a3"
              fontSize="10"
              fontWeight="600"
              letterSpacing="0.5"
            >
              성간 항로 (프로토콜라 · Protocola)
            </text>
          </g>

          {/* Central Earth (지구 · 공통 기초) */}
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
            <circle r={74} fill="url(#starsea-earth-halo)" />
            <circle
              r={EARTH_R + 7}
              fill="none"
              stroke={isEarthSelected || hoveredKey === "earth" ? "#f0c97a" : "#c9a252"}
              strokeOpacity={isEarthSelected || hoveredKey === "earth" ? 0.9 : 0.5}
              strokeWidth={isEarthSelected ? 1.8 : 1.15}
              strokeDasharray="3 4"
            />
            <circle
              r={EARTH_R}
              fill="url(#starsea-earth-ocean)"
              stroke={isEarthSelected || hoveredKey === "earth" ? "#fff3cc" : "#d4a657"}
              strokeWidth={isEarthSelected ? 2.4 : 1.7}
            />
            <g clipPath="url(#starsea-earth-clip)">
              {/* Polar ice caps (북극 Git · 남극 Ping9) */}
              <ellipse cx={0} cy={-42} rx={26} ry={10} fill="#cce6f2" fillOpacity="0.72" />
              <ellipse cx={0} cy={43} rx={28} ry={10} fill="#cce6f2" fillOpacity="0.72" />
              {/* Stylized continents */}
              <path
                d="M -30 -14 C -22 -24, -6 -22, -2 -10 C 0 2, -16 14, -28 8 Z"
                fill="#52826c"
                stroke="#9fd8be"
                strokeWidth="0.8"
              />
              <path
                d="M 10 -16 C 24 -20, 36 -8, 32 8 C 26 20, 12 18, 8 4 Z"
                fill="#6b7e4c"
                stroke="#d4c08a"
                strokeWidth="0.8"
              />
              {/* Central Astrolabe Ring Hub */}
              <circle
                cx={0}
                cy={0}
                r={7}
                fill="rgba(240,201,122,0.24)"
                stroke="#f0c97a"
                strokeWidth="1.2"
              />
              <circle cx={0} cy={0} r={2.5} fill="#fff3cc" />
            </g>

            {/* Earth Operational Status Badge */}
            <g transform="translate(38, -36)" pointerEvents="none">
              <rect
                x={-22}
                y={-9}
                width={44}
                height={18}
                rx={9}
                fill="#14352e"
                stroke="#7ee3ca"
                strokeWidth="1.2"
              />
              <text textAnchor="middle" y={3} fill="#d8fff4" fontSize="8.5" fontWeight="700">
                운영 중
              </text>
            </g>

            {/* Earth Nameplate */}
            <g transform="translate(0, 64)">
              <rect
                x={-68}
                y={-13}
                width={136}
                height={30}
                rx={7}
                fill="rgba(15, 12, 9, 0.94)"
                stroke={isEarthSelected || hoveredKey === "earth" ? "#f0c97a" : "#c9a252"}
                strokeWidth={isEarthSelected ? 1.5 : 1.1}
              />
              <text textAnchor="middle" y={-0.5} fill="#fff4d2" fontSize="11" fontWeight="700">
                지구 · 공통 기초
              </text>
              <text textAnchor="middle" y={11.5} fill="#7ee3ca" fontSize="8.5" fontWeight="600">
                비나리아 대양 · 환성
              </text>
            </g>
          </g>

          {/* Ancient Stone Warp Gate off Astrolabe Ring Coast */}
          <g
            transform={`translate(${WARP_GATE_X}, ${WARP_GATE_Y})`}
            pointerEvents="none"
          >
            <circle
              r={13}
              fill="rgba(22, 18, 14, 0.9)"
              stroke="#9a896c"
              strokeWidth="4.2"
            />
            <circle
              r={13}
              fill="none"
              stroke="#f0c97a"
              strokeWidth="1.2"
              strokeDasharray="3 3"
            />
            <circle r={6.5} fill="rgba(240,201,122,0.22)" />
            <circle r={2.2} fill="#fff4d2" />
            <g transform="translate(26, -16)">
              <rect
                x={-36}
                y={-9}
                width={72}
                height={17}
                rx={5}
                fill="rgba(20, 16, 12, 0.92)"
                stroke="rgba(212,166,87,0.65)"
                strokeWidth="0.9"
              />
              <text textAnchor="middle" y={2.5} fill="#f0c97a" fontSize="8.5" fontWeight="700">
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
            <circle
              r={21}
              fill="rgba(240,201,122,0.12)"
              stroke={hoveredKey === "shelter" ? "#fff3cc" : "#c9a252"}
              strokeWidth="1"
              strokeDasharray="2.5 3"
            />
            <circle
              r={12}
              fill="url(#starsea-shelter-moon)"
              stroke={hoveredKey === "shelter" ? "#fff3cc" : "#c9a252"}
              strokeWidth="1.3"
            />
            <path
              d="M 3 -10.5 A 10.5 10.5 0 0 1 3 10.5 A 7.5 10.5 0 0 0 3 -10.5 Z"
              fill="rgba(46, 31, 18, 0.35)"
            />
            <g transform="translate(-44, -22)">
              <rect
                x={-44}
                y={-9}
                width={88}
                height={18}
                rx={5}
                fill="rgba(18, 13, 9, 0.94)"
                stroke={hoveredKey === "shelter" ? "#f0c97a" : "#c9a252"}
                strokeWidth="0.95"
              />
              <text textAnchor="middle" y={3} fill="#fff4d2" fontSize="9" fontWeight="700">
                성좌의 틈 (쉘터)
              </text>
            </g>
          </g>

          {/* Sailing Ship: 리카호 (Rekcah) on the active Protocola route */}
          <g
            role="button"
            tabIndex={0}
            aria-label={`리카호 (Rekcah) — ${shipTargetPlanet.name} 항로 항해 중`}
            transform={`translate(${activeRoute.shipPt.x.toFixed(1)}, ${activeRoute.shipPt.y.toFixed(1)})`}
            onClick={() => handleVoyageClick(shipTargetPlanet.key)}
            onKeyDown={(e) =>
              handleKeyActivate(e, () => handleVoyageClick(shipTargetPlanet.key))
            }
            className="cursor-pointer outline-none"
          >
            <title>{`리카호 (Rekcah) · 클릭하여 ${shipTargetPlanet.name}으로 출항`}</title>
            <circle
              r={17}
              fill="rgba(240, 201, 122, 0.16)"
              stroke="#f0c97a"
              strokeOpacity="0.6"
              strokeWidth="1"
            />
            {/* Wooden Hull */}
            <path
              d="M -11 3 L 11 3 L 7 9 L -8 9 Z"
              fill="#8a5a2b"
              stroke="#f0c97a"
              strokeWidth="1.1"
            />
            {/* Mast & Parchment Sails */}
            <line x1={0} y1={-11} x2={0} y2={3} stroke="#e6c88a" strokeWidth="1.3" />
            <path
              d="M 1 -10 Q 10 -4 1 2 Z"
              fill="#f5ebd4"
              stroke="#c9a252"
              strokeWidth="0.8"
            />
            <path
              d="M -1 -8 Q -8 -3 -1 2 Z"
              fill="#e4d2ad"
              stroke="#b8873c"
              strokeWidth="0.8"
            />
            {/* Flag */}
            <polygon points="0,-11 5,-9 0,-7" fill="#7ee3ca" />
            {/* Mini Nameplate */}
            <g transform="translate(0, 20)">
              <rect
                x={-34}
                y={-7.5}
                width={68}
                height={15}
                rx={4}
                fill="rgba(18, 13, 9, 0.94)"
                stroke="#f0c97a"
                strokeWidth="0.9"
              />
              <text textAnchor="middle" y={2.5} fill="#fff4d2" fontSize="8" fontWeight="700">
                리카호 Rekcah
              </text>
            </g>
          </g>

          {/* 6 Guild Planets */}
          {STAR_SEA_PLANETS.map((planet) => {
            const isSelected = activeKey === planet.key;
            const isHovered = hoveredKey === planet.key;
            const highlight = isSelected || isHovered;
            const openCount = planet.continents.filter((c) => c.status === "open").length;
            const rx = planet.radius + 16;
            const ry = Math.round(planet.radius * 0.34);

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

                {/* Selection Aura */}
                {highlight && (
                  <circle
                    r={planet.radius + 20}
                    fill="none"
                    stroke="#f0c97a"
                    strokeOpacity={isSelected ? 0.72 : 0.4}
                    strokeWidth={isSelected ? 1.5 : 1}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Back Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`}
                  transform={`rotate(${planet.ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f0c97a" : planet.palette.ringStroke}
                  strokeOpacity={0.55}
                  strokeWidth="1.4"
                />

                {/* Planet Sphere */}
                <circle
                  r={planet.radius}
                  fill={`url(#starsea-planet-${planet.key})`}
                  stroke={highlight ? "#f0c97a" : "#c9a252"}
                  strokeWidth={highlight ? 2.2 : 1.4}
                />

                {/* Clipped Stylized Planetary Continents */}
                <g clipPath={`url(#starsea-clip-${planet.key})`}>
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={planet.radius}
                    ry={planet.radius * 0.38}
                    fill="none"
                    stroke="rgba(240,201,122,0.16)"
                    strokeWidth="0.8"
                  />
                  <path
                    d={`M ${-planet.radius * 0.65} ${-planet.radius * 0.25} Q ${-planet.radius * 0.1} ${-planet.radius * 0.55}, ${planet.radius * 0.15} ${-planet.radius * 0.1} Q ${-planet.radius * 0.15} ${planet.radius * 0.18}, ${-planet.radius * 0.6} ${planet.radius * 0.04} Z`}
                    fill={planet.palette.landFill}
                    fillOpacity="0.84"
                  />
                  <path
                    d={`M ${planet.radius * 0.05} ${planet.radius * 0.12} Q ${planet.radius * 0.55} ${-planet.radius * 0.06}, ${planet.radius * 0.68} ${planet.radius * 0.36} Q ${planet.radius * 0.24} ${planet.radius * 0.62}, ${-planet.radius * 0.05} ${planet.radius * 0.38} Z`}
                    fill={planet.palette.landFill}
                    fillOpacity="0.72"
                  />
                </g>

                {/* Front Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`}
                  transform={`rotate(${planet.ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f0c97a" : planet.palette.ringStroke}
                  strokeOpacity={0.9}
                  strokeWidth={highlight ? 1.8 : 1.35}
                />

                {/* Operational Continent Count / Planned Status Badge */}
                <g
                  transform={`translate(${planet.radius + 4}, ${-planet.radius - 2})`}
                  pointerEvents="none"
                >
                  <rect
                    x={-17}
                    y={-8.5}
                    width={34}
                    height={17}
                    rx={8.5}
                    fill={openCount > 0 ? "#14352e" : "rgba(26, 20, 14, 0.94)"}
                    stroke={openCount > 0 ? "#7ee3ca" : "rgba(212, 166, 87, 0.65)"}
                    strokeWidth="1.15"
                  />
                  <text
                    textAnchor="middle"
                    y={3}
                    fill={openCount > 0 ? "#d8fff4" : "#d8c5a3"}
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {openCount > 0 ? `${openCount}/${planet.continents.length}` : "예정"}
                  </text>
                </g>

                {/* Planet Nameplate */}
                <g transform={`translate(0, ${planet.radius + 24})`}>
                  <rect
                    x={-72}
                    y={-14}
                    width={144}
                    height={33}
                    rx={7}
                    fill={planet.palette.badgeBg}
                    stroke={highlight ? "#f0c97a" : "#c9a252"}
                    strokeWidth={highlight ? 1.5 : 1.05}
                  />
                  <text textAnchor="middle" y={-1.5} fill="#fff4d2" fontSize="10.5" fontWeight="700">
                    {planet.name} · {planet.guildName.replace(" 길드", "")}
                  </text>
                  <text
                    textAnchor="middle"
                    y={11.5}
                    fill={planet.palette.accent}
                    fontSize="8.5"
                    fontWeight="600"
                  >
                    길드장 {planet.guildMaster} · {planet.continents.length}대륙
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Bottom Interactive Briefing Bar */}
      <div className="border-t border-[#d4a657]/35 bg-gradient-to-b from-[#17120d]/98 to-[#120e0a] px-4 py-3.5 sm:px-5">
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
                <h3 className="font-display text-base font-bold text-[#f5efe3] sm:text-lg">
                  {activePlanet.name}{" "}
                  <span className="font-mono text-xs font-normal text-[#c4b192]">
                    ({activePlanet.englishName} · 어원: {activePlanet.etymology})
                  </span>
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#231b12] px-2.5 py-0.5 text-[11px] font-semibold text-[#f0c97a]">
                  <Users className="h-3 w-3" />
                  길드장 {activePlanet.guildMaster}
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[#d9cbb3] sm:text-[13px]">
                {activePlanet.summary}
              </p>

              {/* Belonging Continents List */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {activePlanet.continents.map((c) => {
                  const chipClass = `inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    c.status === "open"
                      ? "border-[#48a894]/55 bg-[#132d28] text-[#9ff0dc] hover:border-[#7ee3ca]"
                      : "border-[#d4a657]/25 bg-[#1f1812] text-[#cab99c]"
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
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#48a894]/60 bg-[#15322d] px-4 py-2 text-xs font-bold text-[#9ff0dc] transition hover:border-[#7ee3ca] hover:bg-[#1c423b]"
              >
                <Globe2 className="h-4 w-4" />
                <span>행성 지구본 열기</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => handleVoyageClick(activePlanet.key)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#f0c97a]/75 bg-gradient-to-b from-[#9a6b2f] to-[#7c5321] px-4 py-2 text-xs font-bold text-[#fff8e6] shadow-md transition hover:from-[#b07c38] hover:to-[#8e6026] cursor-pointer"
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
                <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/50 bg-[#142c28] px-2.5 py-0.5 text-[11px] font-bold text-[#7ee3ca]">
                  <Anchor className="h-3 w-3" />
                  공통 기초 행성 · 운영 중
                </span>
                <h3 className="font-display text-base font-bold text-[#f5efe3] sm:text-lg">
                  지구 · Earth (비나리아 대양 · 아스트롤라베 환성)
                </h3>
              </div>
              <p className="text-xs leading-relaxed text-[#d9cbb3] sm:text-[13px]">
                모든 탐험가가 처음 탐험하는 공통 기초 행성입니다. 지구 탐사(피토니아 공방·타불라 서고), 북극 Git 보관소, 남극 Ping9 기지를 마치고 환성 앞바다 석조 워프게이트에서 리카호로 6대 길드 행성으로 출항합니다.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {onOpenEarthGlobe && (
                <button
                  type="button"
                  onClick={onOpenEarthGlobe}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#48a894]/60 bg-[#15322d] px-3.5 py-2 text-xs font-bold text-[#9ff0dc] transition hover:border-[#7ee3ca] hover:bg-[#1c423b] cursor-pointer"
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>지구 3D 지구본 열기</span>
                </button>
              )}
              <Link
                href="/expedition/nearfield"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a]/70 bg-gradient-to-b from-[#9a6b2f] to-[#7c5321] px-3.5 py-2 text-xs font-bold text-[#fff8e6] transition hover:from-[#b07c38] hover:to-[#8e6026]"
              >
                <Footprints className="h-3.5 w-3.5" />
                <span>지구 탐사 시작</span>
              </Link>
              <Link
                href="/git"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4a657]/45 bg-[#231b12] px-3 py-2 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a]"
              >
                <GitBranch className="h-3.5 w-3.5" />
                <span>북극 Git</span>
                <ArrowUpRight className="h-3 w-3" />
              </Link>
              <a
                href="https://ping9.compazplay.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#48a894]/50 bg-[#132925] px-3 py-2 text-xs font-bold text-[#9ff0dc] transition hover:border-[#7ee3ca]"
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

"use client";

import { useId, type KeyboardEvent } from "react";

export type ObservatoryPlanetKey =
  | "earth"
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export type ObservatoryLandform =
  | "polar"
  | "continent"
  | "peninsula"
  | "archipelago"
  | "island"
  | "highland"
  | "frontier"
  | "realm";

export type ObservatoryNodeStatus =
  | "open"
  | "beta"
  | "locked"
  | "coming_soon"
  | "hidden";

export interface ObservatoryPalette {
  readonly oceanLight: string;
  readonly oceanMid: string;
  readonly oceanDark: string;
  readonly landLight: string;
  readonly landMid: string;
  readonly landDark: string;
  readonly accent: string;
  readonly accentSoft?: string;
}

export interface ObservatoryNode {
  readonly id: string;
  readonly name: string;
  readonly englishName?: string;
  readonly landform: ObservatoryLandform;
  /** SSOT 02-landforms.md 아이콘 (❄ ⛰ ◗ ⁂ ◉ ▲ ✦) */
  readonly landformIcon?: string;
  readonly status: ObservatoryNodeStatus;
  readonly accessible?: boolean;
  /** 520×520 viewBox 기준 대륙/영지 SVG 패스 (미전달 시 pinX/pinY 기반 자동 지형 생성) */
  readonly svgPath?: string;
  readonly pinX: number;
  readonly pinY: number;
  readonly labelX?: number;
  readonly labelY?: number;
  readonly alignmentAngle?: number;
  readonly progressPercent?: number;
  /** 관리자 미리보기 시 hidden 노드 반투명 표시 여부 */
  readonly isAdminHiddenPreview?: boolean;
  readonly subtitle?: string;
}

export interface ObservatoryRoute {
  readonly fromId: string;
  readonly toId: string;
  readonly label?: string;
  readonly dashed?: boolean;
}

export interface ObservatoryHarbor {
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly description?: string;
}

export interface PlanetObservatorySvgProps {
  readonly planetKey: ObservatoryPlanetKey;
  readonly planetName: string;
  readonly palette: ObservatoryPalette;
  readonly nodes: readonly ObservatoryNode[];
  readonly selectedNodeId?: string | null;
  readonly hoveredNodeId?: string | null;
  readonly onSelectNode?: (nodeId: string) => void;
  readonly onHoverNode?: (nodeId: string | null) => void;
  readonly routes?: readonly ObservatoryRoute[];
  readonly harbor?: ObservatoryHarbor;
  /** 외곽 황동 아스트롤라베 링 회전 각도 (deg) */
  readonly astrolabeRotation?: number;
  /** 석조 고리 상단 별자리 명칭 각인 (예: "황동열쇠자리 · Clavis") */
  readonly constellationName?: string;
  /** 리카호 정박 항구 마크 표시 여부 (기본값 true) */
  readonly showHarbor?: boolean;
  readonly className?: string;
}

const CENTER = 260;
const GLOBE_R = 148;

const STONE_RING_TICKS = Array.from({ length: 36 }, (_, i) => ({
  angle: i * 10,
  major: i % 3 === 0,
}));

const DEFAULT_HARBORS: Record<ObservatoryPlanetKey, ObservatoryHarbor> = {
  earth: {
    name: "아스트롤라베 환성 부두",
    x: 292,
    y: 266,
    description: "리카호 출항 모항 · 앞바다 석조 워프게이트 인접",
  },
  secura: {
    name: "시큐라 검문 항구",
    x: 156,
    y: 256,
    description: "서북 방파제 리카호 정박지",
  },
  hexaris: {
    name: "컨테이너 자유항 외항",
    x: 344,
    y: 162,
    description: "동북 부두 리카호 정박지",
  },
  asciia: {
    name: "히페리아 제도 부두",
    x: 148,
    y: 268,
    description: "서쪽 연안 리카호 정박지",
  },
  boolia: {
    name: "불리아 청사진 항구",
    x: 256,
    y: 248,
    description: "중앙 내해 리카호 정박지",
  },
  logica: {
    name: "측량 본부 연안 부두",
    x: 168,
    y: 318,
    description: "서남 해안 리카호 정박지",
  },
  langlia: {
    name: "랑글리아 항구",
    x: 248,
    y: 264,
    description: "코데스 대장간 · 라마 마중 부두",
  },
};

const LANDFORM_DEFAULT_ICONS: Record<ObservatoryLandform, string> = {
  polar: "❄",
  continent: "⛰",
  peninsula: "◗",
  archipelago: "⁂",
  island: "◉",
  highland: "▲",
  frontier: "✦",
  realm: "◈",
};

function getFallbackLandPath(node: ObservatoryNode): string {
  const { pinX: x, pinY: y, landform } = node;
  if (landform === "polar") {
    const isNorth = y < CENTER;
    return isNorth
      ? `M ${x - 74} ${y - 8} C ${x - 42} ${y - 28}, ${x + 42} ${y - 28}, ${x + 74} ${y - 8} C ${x + 56} ${y + 22}, ${x - 56} ${y + 22}, ${x - 74} ${y - 8} Z`
      : `M ${x - 78} ${y + 6} C ${x - 46} ${y - 22}, ${x + 46} ${y - 22}, ${x + 78} ${y + 6} C ${x + 48} ${y + 28}, ${x - 48} ${y + 28}, ${x - 78} ${y + 6} Z`;
  }
  if (landform === "island") {
    return `M ${x - 28} ${y - 6} C ${x - 20} ${y - 28}, ${x + 22} ${y - 28}, ${x + 30} ${y - 4} C ${x + 32} ${y + 20}, ${x + 8} ${y + 30}, ${x - 16} ${y + 24} C ${x - 30} ${y + 18}, ${x - 32} ${y + 6}, ${x - 28} ${y - 6} Z`;
  }
  if (landform === "archipelago") {
    return `M ${x - 26} ${y - 10} C ${x - 14} ${y - 28}, ${x + 18} ${y - 24}, ${x + 24} ${y - 4} C ${x + 22} ${y + 16}, ${x - 8} ${y + 22}, ${x - 24} ${y + 10} Z`;
  }
  if (landform === "highland") {
    return `M ${x - 46} ${y - 4} C ${x - 34} ${y - 36}, ${x + 18} ${y - 42}, ${x + 44} ${y - 14} C ${x + 52} ${y + 16}, ${x + 22} ${y + 38}, ${x - 16} ${y + 34} C ${x - 44} ${y + 28}, ${x - 52} ${y + 14}, ${x - 46} ${y - 4} Z`;
  }
  if (landform === "frontier") {
    return `M ${x - 44} ${y - 16} C ${x - 20} ${y - 44}, ${x + 28} ${y - 38}, ${x + 46} ${y - 8} C ${x + 54} ${y + 22}, ${x + 20} ${y + 44}, ${x - 18} ${y + 38} C ${x - 46} ${y + 28}, ${x - 52} ${y + 4}, ${x - 44} ${y - 16} Z`;
  }
  if (landform === "peninsula") {
    return `M ${x - 38} ${y - 18} C ${x - 14} ${y - 34}, ${x + 24} ${y - 22}, ${x + 38} ${y + 4} C ${x + 24} ${y + 26}, ${x - 12} ${y + 28}, ${x - 34} ${y + 12} Z`;
  }
  if (landform === "realm") {
    return `M ${x - 20} ${y - 8} C ${x - 10} ${y - 20}, ${x + 14} ${y - 18}, ${x + 20} ${y - 2} C ${x + 18} ${y + 14}, ${x - 8} ${y + 18}, ${x - 20} ${y + 6} Z`;
  }
  // continent default
  return `M ${x - 52} ${y - 8} C ${x - 38} ${y - 44}, ${x + 16} ${y - 48}, ${x + 48} ${y - 18} C ${x + 60} ${y + 14}, ${x + 26} ${y + 46}, ${x - 16} ${y + 40} C ${x - 48} ${y + 34}, ${x - 60} ${y + 14}, ${x - 52} ${y - 8} Z`;
}

function getStatusVisual(node: ObservatoryNode) {
  switch (node.status) {
    case "open":
      return {
        stroke: "#7ee3ca",
        pinColor: "#7ee3ca",
        badgeText:
          typeof node.progressPercent === "number"
            ? `운영 중 · ${Math.round(node.progressPercent)}%`
            : "운영 중",
        badgeColor: "#9cf0da",
        muted: false,
      };
    case "beta":
      return {
        stroke: "#f0c97a",
        pinColor: "#f0c97a",
        badgeText:
          typeof node.progressPercent === "number"
            ? `베타 · ${Math.round(node.progressPercent)}%`
            : "베타",
        badgeColor: "#f4d88c",
        muted: false,
      };
    case "locked":
      return {
        stroke: "#7c7060",
        pinColor: "#a8987d",
        badgeText: "잠금",
        badgeColor: "#b8a890",
        muted: true,
      };
    case "hidden":
      return {
        stroke: "#9d8866",
        pinColor: "#c9b48c",
        badgeText: "숨김(관리자)",
        badgeColor: "#d4c1a0",
        muted: true,
      };
    case "coming_soon":
    default:
      return {
        stroke: "#9a7d4e",
        pinColor: "#e6c37a",
        badgeText: "예정",
        badgeColor: "#d6c3a3",
        muted: false,
      };
  }
}

/**
 * 7대 행성(지구 + 6대 길드 행성) 공용 인터랙티브 천문대 구체 SVG 렌더러 (SPEC-004)
 * - 외곽: 풍화된 고대 석조 워프게이트 고리 + 36눈금 + 별자리 각인
 * - 중간: 회전식 황동 아스트롤라베 정렬 링 + 행성별 고유 각인(톱니·육각·제도판 등)
 * - 내부: 행성별 대기/해양 텍스처, 경위선, 리카호 정박 항구, 대륙 간 선행 항로 곡선,
 *         7대 지형 등급 시각 차별화(극지·대륙·반도·군도·섬·고원·신대륙)
 */
export function PlanetObservatorySvg({
  planetKey,
  planetName,
  palette,
  nodes,
  selectedNodeId,
  hoveredNodeId,
  onSelectNode,
  onHoverNode,
  routes = [],
  harbor,
  astrolabeRotation = 0,
  constellationName,
  showHarbor = true,
  className = "h-auto w-full max-w-[490px] select-none",
}: PlanetObservatorySvgProps) {
  const uid = useId().replace(/:/g, "");
  const ids = {
    stone: `obs-stone-${planetKey}-${uid}`,
    ocean: `obs-ocean-${planetKey}-${uid}`,
    land: `obs-land-${planetKey}-${uid}`,
    polar: `obs-polar-${planetKey}-${uid}`,
    rim: `obs-rim-${planetKey}-${uid}`,
    clip: `obs-clip-${planetKey}-${uid}`,
    arrow: `obs-arrow-${planetKey}-${uid}`,
    arrowActive: `obs-arrow-active-${planetKey}-${uid}`,
    shadow: `obs-shadow-${planetKey}-${uid}`,
  };

  const visibleNodes = nodes.filter(
    (node) => node.status !== "hidden" || node.isAdminHiddenPreview
  );
  const nodeById = new Map(visibleNodes.map((n) => [n.id, n]));
  const activeHarbor = harbor ?? DEFAULT_HARBORS[planetKey];

  function handleNodeKeyDown(event: KeyboardEvent<SVGGElement>, nodeId: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onSelectNode?.(nodeId);
    }
  }

  return (
    <svg
      viewBox="0 0 520 520"
      role="img"
      aria-label={`${planetName} 인터랙티브 천문 구체 지도. 소속 대륙과 영지를 선택해 탐색할 수 있습니다.`}
      className={className}
    >
      <defs>
        <radialGradient id={ids.stone} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#8a7c66" />
          <stop offset="55%" stopColor="#584e41" />
          <stop offset="100%" stopColor="#2c261f" />
        </radialGradient>

        <radialGradient id={ids.ocean} cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor={palette.oceanLight} />
          <stop offset="54%" stopColor={palette.oceanMid} />
          <stop offset="100%" stopColor={palette.oceanDark} />
        </radialGradient>

        <linearGradient id={ids.land} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.landLight} />
          <stop offset="54%" stopColor={palette.landMid} />
          <stop offset="100%" stopColor={palette.landDark} />
        </linearGradient>

        <linearGradient id={ids.polar} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#f3fafc" />
          <stop offset="55%" stopColor="#d4e7ee" />
          <stop offset="100%" stopColor="#92b4c2" />
        </linearGradient>

        <radialGradient id={ids.rim} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="rgba(255,244,218,0.16)" />
          <stop offset="58%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(6,8,10,0.62)" />
        </radialGradient>

        <clipPath id={ids.clip}>
          <circle cx={CENTER} cy={CENTER} r={GLOBE_R} />
        </clipPath>

        <filter id={ids.shadow} x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#070d12" floodOpacity="0.62" />
        </filter>

        <marker
          id={ids.arrow}
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="5.5"
          markerHeight="5.5"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 7 4 L 1 6.5 Z" fill="#c9a252" fillOpacity="0.82" />
        </marker>

        <marker
          id={ids.arrowActive}
          viewBox="0 0 8 8"
          refX="6"
          refY="4"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 1 1.5 L 7 4 L 1 6.5 Z" fill="#fff4d2" />
        </marker>
      </defs>

      {/* 1. 외곽: 고대 석조 워프게이트 고리 (Stone Astrolabe Ring) */}
      <g aria-hidden="true">
        <circle
          cx={CENTER}
          cy={CENTER}
          r={220}
          fill="none"
          stroke={`url(#${ids.stone})`}
          strokeWidth="30"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={235}
          fill="none"
          stroke="#9f8c6c"
          strokeOpacity="0.5"
          strokeWidth="1.4"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={205}
          fill="none"
          stroke="#d4a657"
          strokeOpacity="0.62"
          strokeWidth="1.5"
        />
        {STONE_RING_TICKS.map((t) => {
          const rad = (t.angle * Math.PI) / 180;
          const r1 = t.major ? 205 : 211;
          const r2 = t.major ? 235 : 229;
          return (
            <line
              key={t.angle}
              x1={CENTER + Math.cos(rad) * r1}
              y1={CENTER + Math.sin(rad) * r1}
              x2={CENTER + Math.cos(rad) * r2}
              y2={CENTER + Math.sin(rad) * r2}
              stroke={t.major ? "#d4a657" : "#252019"}
              strokeOpacity={t.major ? 0.68 : 0.56}
              strokeWidth={t.major ? 1.5 : 1.05}
            />
          );
        })}

        {/* 석조 고리 상단 별자리 명칭 명판 */}
        {constellationName && (
          <g transform="translate(260, 26)" filter={`url(#${ids.shadow})`}>
            <rect
              x={-84}
              y={-11}
              width={168}
              height={22}
              rx={11}
              fill="#12100d"
              fillOpacity="0.94"
              stroke="#d4a657"
              strokeOpacity="0.72"
              strokeWidth="1"
            />
            <text
              textAnchor="middle"
              y={3.5}
              fill="#f0c97a"
              fontSize="9.5"
              fontWeight="700"
              letterSpacing="0.4"
            >
              ✦ {constellationName}
            </text>
          </g>
        )}
      </g>

      {/* 2. 중간: 회전식 황동 아스트롤라베 정렬 링 */}
      <g
        style={{
          transform: `rotate(${astrolabeRotation}deg)`,
          transformOrigin: `${CENTER}px ${CENTER}px`,
          transition: "transform 620ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        aria-hidden="true"
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={184}
          fill="none"
          stroke="#d4a657"
          strokeWidth="2"
          strokeOpacity="0.84"
        />
        <circle
          cx={CENTER}
          cy={CENTER}
          r={174}
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.05"
          strokeOpacity="0.48"
          strokeDasharray={planetKey === "boolia" ? "6 4" : "4 5"}
        />
        {/* 4방위 황동 각인 핀 */}
        <polygon
          points="260,64 252.5,83 267.5,83"
          fill="#f0c97a"
          stroke="#5a3f18"
          strokeWidth="1"
        />
        <circle
          cx={CENTER}
          cy={444}
          r={5}
          fill="#261d14"
          stroke="#d4a657"
          strokeWidth="1.4"
        />
        <circle cx={76} cy={CENTER} r={3.5} fill="#d4a657" fillOpacity="0.85" />
        <circle cx={444} cy={CENTER} r={3.5} fill="#d4a657" fillOpacity="0.85" />

        {/* 행성별 고유 아스트롤라베 눈금 장식 */}
        {planetKey === "boolia" &&
          Array.from({ length: 12 }, (_, idx) => {
            const rad = (idx * 30 * Math.PI) / 180;
            return (
              <rect
                key={idx}
                x={CENTER + Math.cos(rad) * 184 - 2.5}
                y={CENTER + Math.sin(rad) * 184 - 2.5}
                width={5}
                height={5}
                fill="#c9a252"
                fillOpacity="0.72"
                transform={`rotate(${idx * 30}, ${CENTER + Math.cos(rad) * 184}, ${CENTER + Math.sin(rad) * 184})`}
              />
            );
          })}
        {planetKey === "secura" &&
          [45, 135, 225, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <circle
                key={deg}
                cx={CENTER + Math.cos(rad) * 184}
                cy={CENTER + Math.sin(rad) * 184}
                r={3.2}
                fill="#14232c"
                stroke={palette.accent}
                strokeWidth="1.1"
              />
            );
          })}
      </g>

      {/* 3. 내부: 행성 해양 구체 */}
      <circle
        cx={CENTER}
        cy={CENTER}
        r={GLOBE_R}
        fill={`url(#${ids.ocean})`}
        stroke="#d4a657"
        strokeWidth="2.3"
      />

      {/* 4. 클립된 행성 표면 · 고유 천문 문양 · 항로 · 7대 지형 등급 대륙/영지 */}
      <g clipPath={`url(#${ids.clip})`}>
        {/* 공통 천구 경위선 */}
        <g stroke="#d4a657" strokeOpacity="0.18" fill="none" strokeWidth="1" pointerEvents="none">
          <ellipse cx={CENTER} cy={CENTER} rx={GLOBE_R} ry={44} />
          <ellipse cx={CENTER} cy={CENTER} rx={GLOBE_R} ry={96} />
          <ellipse cx={CENTER} cy={CENTER} rx={52} ry={GLOBE_R} />
          <ellipse cx={CENTER} cy={CENTER} rx={104} ry={GLOBE_R} />
          <line x1={CENTER - GLOBE_R} y1={CENTER} x2={CENTER + GLOBE_R} y2={CENTER} />
          <line x1={CENTER} y1={CENTER - GLOBE_R} x2={CENTER} y2={CENTER + GLOBE_R} />
        </g>

        {/* 행성별 고유 표면/대기/제도 문양 (7대 행성 차별화) */}
        <g pointerEvents="none" aria-hidden="true">
          {planetKey === "earth" && (
            <g>
              {/* 비나리아 대양 중앙 아스트롤라베 환성 수면 고리 */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={26}
                fill="none"
                stroke="#f0c97a"
                strokeOpacity="0.34"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <circle
                cx={CENTER}
                cy={CENTER}
                r={13}
                fill="rgba(20, 32, 38, 0.45)"
                stroke="#f0c97a"
                strokeOpacity="0.6"
                strokeWidth="1.2"
              />
              <path
                d="M 260 250 L 262.4 257.6 L 270 260 L 262.4 262.4 L 260 270 L 257.6 262.4 L 250 260 L 257.6 257.6 Z"
                fill="#f4d88c"
                fillOpacity="0.72"
              />
            </g>
          )}

          {planetKey === "secura" && (
            <g stroke={palette.accent} strokeOpacity="0.16" fill="none">
              {/* 보안 길드 황동 자물쇠 동심 경계 눈금 */}
              <circle cx={CENTER} cy={CENTER} r={116} strokeWidth="0.9" strokeDasharray="6 6" />
              <circle cx={CENTER} cy={CENTER} r={68} strokeWidth="0.8" strokeDasharray="2 4" />
            </g>
          )}

          {planetKey === "hexaris" && (
            <g stroke="#e6b86a" strokeOpacity="0.16" fill="none" strokeWidth="0.9">
              {/* 인프라 길드 육각 벌집 격자 */}
              <polygon points="260,154 352,207 352,313 260,366 168,313 168,207" strokeDasharray="4 4" />
              <polygon points="260,196 315,228 315,292 260,324 205,292 205,228" />
            </g>
          )}

          {planetKey === "asciia" && (
            <g stroke={palette.accent} strokeOpacity="0.15" fill="none" strokeWidth="0.8">
              {/* 프론트엔드 길드 제도판 그리드 */}
              {[170, 215, 305, 350].map((pos) => (
                <g key={pos}>
                  <line x1={pos} y1={120} x2={pos} y2={400} strokeDasharray="2 6" />
                  <line x1={120} y1={pos} x2={400} y2={pos} strokeDasharray="2 6" />
                </g>
              ))}
            </g>
          )}

          {planetKey === "boolia" && (
            <g stroke="#f0c97a" strokeOpacity="0.16" fill="none" strokeWidth="0.9">
              {/* 풀스택 길드 청사진 천칭 축선 */}
              <circle cx={CENTER} cy={CENTER} r={88} strokeDasharray="8 4" />
              <line x1={154} y1={154} x2={366} y2={366} strokeDasharray="3 5" />
              <line x1={366} y1={154} x2={154} y2={366} strokeDasharray="3 5" />
            </g>
          )}

          {planetKey === "logica" && (
            <g stroke={palette.accent} strokeOpacity="0.2" fill="none" strokeWidth="0.9">
              {/* 데이터 길드 측량 관측 렌즈 십자선 */}
              <circle cx={CENTER} cy={CENTER} r={122} strokeDasharray="2 4" />
              <circle cx={CENTER} cy={CENTER} r={74} />
              <line x1={126} y1={CENTER} x2={394} y2={CENTER} strokeWidth="0.8" />
              <line x1={CENTER} y1={126} x2={CENTER} y2={394} strokeWidth="0.8" />
            </g>
          )}

          {planetKey === "langlia" && (
            <g stroke="#d9b3ff" strokeOpacity="0.18" fill="none" strokeWidth="0.95">
              {/* AI 길드 고대 그래프 천구 궤도 호 */}
              <ellipse cx={CENTER} cy={CENTER} rx={126} ry={66} transform="rotate(-28 260 260)" strokeDasharray="4 4" />
              <ellipse cx={CENTER} cy={CENTER} rx={126} ry={66} transform="rotate(28 260 260)" strokeDasharray="4 4" />
            </g>
          )}

          {/* 부드러운 고지도 대기 기류 곡선 */}
          <path
            d="M 116 218 Q 260 184 404 226"
            fill="none"
            stroke="#f4ebd9"
            strokeOpacity="0.12"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M 124 316 Q 260 294 396 324"
            fill="none"
            stroke="#f4ebd9"
            strokeOpacity="0.09"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </g>

        {/* 대륙 간 선행·연계 추천 항로 곡선 (Routes) */}
        {routes.length > 0 && (
          <g pointerEvents="none">
            {routes.map((route, idx) => {
              const from = nodeById.get(route.fromId);
              const to = nodeById.get(route.toId);
              if (!from || !to) return null;

              const isHighlighted =
                selectedNodeId === route.fromId ||
                selectedNodeId === route.toId ||
                hoveredNodeId === route.fromId ||
                hoveredNodeId === route.toId;

              const midX = (from.pinX + to.pinX) / 2;
              const midY = (from.pinY + to.pinY) / 2;
              const dx = to.pinX - from.pinX;
              const dy = to.pinY - from.pinY;
              const len = Math.hypot(dx, dy) || 1;
              // 곡선을 구체 중심 바깥쪽으로 완만하게 휘어지게 오프셋
              const bend = Math.min(26, len * 0.18);
              const ctrlX = midX - (dy / len) * bend;
              const ctrlY = midY + (dx / len) * bend;

              // 끝점을 핀 가장자리에서 살짝 띄워 화살표 가독성 확보
              const endOffset = 14;
              const endX = to.pinX - (dx / len) * endOffset;
              const endY = to.pinY - (dy / len) * endOffset;
              const startX = from.pinX + (dx / len) * 10;
              const startY = from.pinY + (dy / len) * 10;

              return (
                <path
                  key={`${route.fromId}-${route.toId}-${idx}`}
                  d={`M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`}
                  fill="none"
                  stroke={isHighlighted ? "#fff4d2" : "#d4a657"}
                  strokeOpacity={isHighlighted ? 0.92 : 0.54}
                  strokeWidth={isHighlighted ? 2 : 1.35}
                  strokeDasharray={route.dashed === false ? undefined : "5 4"}
                  strokeLinecap="round"
                  markerEnd={`url(#${isHighlighted ? ids.arrowActive : ids.arrow})`}
                />
              );
            })}
          </g>
        )}

        {/* 7대 지형 등급 차별화 대륙·영지 노드 */}
        {visibleNodes.map((node) => {
          const isSelected = node.id === selectedNodeId;
          const isHovered = node.id === hoveredNodeId;
          const isFocused = isSelected || isHovered;
          const statusVis = getStatusVisual(node);
          const pathData = node.svgPath ?? getFallbackLandPath(node);
          const icon = node.landformIcon ?? LANDFORM_DEFAULT_ICONS[node.landform];
          const labelX = node.labelX ?? node.pinX;
          const labelY = node.labelY ?? node.pinY + 34;

          const titleText = `${icon} ${node.name}`;
          const labelW = Math.max(102, titleText.length * 9.8 + 20);
          const isPolar = node.landform === "polar";
          const fillUrl = isPolar ? `url(#${ids.polar})` : `url(#${ids.land})`;
          const nodeOpacity =
            node.status === "hidden"
              ? 0.45
              : statusVis.muted
                ? 0.62
                : 1;

          return (
            <g
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.name} 선택 (${statusVis.badgeText}${node.subtitle ? ` · ${node.subtitle}` : ""})`}
              aria-pressed={isSelected}
              onClick={() => onSelectNode?.(node.id)}
              onKeyDown={(e) => handleNodeKeyDown(e, node.id)}
              onMouseEnter={() => onHoverNode?.(node.id)}
              onMouseLeave={() => onHoverNode?.(null)}
              onFocus={() => onHoverNode?.(node.id)}
              onBlur={() => onHoverNode?.(null)}
              opacity={nodeOpacity}
              className="cursor-pointer outline-none"
            >
              <title>{`${icon} ${node.name} · ${statusVis.badgeText}`}</title>

              {/* 지형 등급별 외곽 특수 레이어 */}
              {/* ◉ 섬 (Island): 이중 연안 파도 링 (Coastal Halo) */}
              {node.landform === "island" && (
                <g pointerEvents="none">
                  <circle
                    cx={node.pinX}
                    cy={node.pinY}
                    r={39}
                    fill="none"
                    stroke={palette.accent}
                    strokeOpacity={isFocused ? 0.52 : 0.28}
                    strokeWidth="1.1"
                    strokeDasharray="4 4"
                  />
                  <circle
                    cx={node.pinX}
                    cy={node.pinY}
                    r={47}
                    fill="none"
                    stroke="#f4ebd9"
                    strokeOpacity={isFocused ? 0.34 : 0.16}
                    strokeWidth="0.9"
                    strokeDasharray="2 5"
                  />
                </g>
              )}

              {/* ⁂ 군도 (Archipelago): 점선 연결 링 + 3개 부속 도서 클러스터 */}
              {node.landform === "archipelago" && (
                <g pointerEvents="none">
                  <circle
                    cx={node.pinX}
                    cy={node.pinY}
                    r={42}
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity={isFocused ? 0.56 : 0.3}
                    strokeWidth="1"
                    strokeDasharray="2.5 3.5"
                  />
                  <ellipse
                    cx={node.pinX - 31}
                    cy={node.pinY + 18}
                    rx={12}
                    ry={8}
                    fill={fillUrl}
                    fillOpacity="0.86"
                    stroke={isFocused ? "#fff3cc" : statusVis.stroke}
                    strokeWidth="1.1"
                  />
                  <ellipse
                    cx={node.pinX + 30}
                    cy={node.pinY - 16}
                    rx={11}
                    ry={7.5}
                    fill={fillUrl}
                    fillOpacity="0.84"
                    stroke={isFocused ? "#fff3cc" : statusVis.stroke}
                    strokeWidth="1.05"
                  />
                  <circle
                    cx={node.pinX + 24}
                    cy={node.pinY + 23}
                    r={6.5}
                    fill={fillUrl}
                    fillOpacity="0.82"
                    stroke={isFocused ? "#fff3cc" : statusVis.stroke}
                    strokeWidth="0.95"
                  />
                </g>
              )}

              {/* ❄ 극지 (Polar): 부빙 도서 2~3개 */}
              {node.landform === "polar" && (
                <g pointerEvents="none">
                  <ellipse
                    cx={node.pinX - 58}
                    cy={node.pinY + (node.pinY < CENTER ? 20 : -20)}
                    rx={14}
                    ry={5.5}
                    fill="#e6f3f7"
                    fillOpacity="0.72"
                    stroke="#ffffff"
                    strokeOpacity="0.6"
                    strokeWidth="0.8"
                  />
                  <ellipse
                    cx={node.pinX + 62}
                    cy={node.pinY + (node.pinY < CENTER ? 16 : -16)}
                    rx={11}
                    ry={4.5}
                    fill="#dff0f6"
                    fillOpacity="0.66"
                    stroke="#ffffff"
                    strokeOpacity="0.55"
                    strokeWidth="0.8"
                  />
                </g>
              )}

              {/* ✦ 신대륙 (Frontier): 이중 금박 외곽선 (Gilded Frontier Rim) */}
              {node.landform === "frontier" && (
                <path
                  d={pathData}
                  fill="none"
                  stroke="#f4d88c"
                  strokeOpacity={isFocused ? 0.85 : 0.56}
                  strokeWidth={isFocused ? 6.5 : 5}
                />
              )}

              {/* 선택/호버 시 따뜻한 양피지-황동 강조 테두리 */}
              {isFocused && (
                <path
                  d={pathData}
                  fill="none"
                  stroke="#f0c97a"
                  strokeWidth="6"
                  strokeOpacity="0.34"
                />
              )}

              {/* 기본 대륙/영지 본체 실루엣 */}
              <path
                d={pathData}
                fill={fillUrl}
                fillOpacity={isFocused ? 0.96 : 0.84}
                stroke={isFocused ? "#fff3cc" : statusVis.stroke}
                strokeWidth={isFocused ? 2.3 : 1.45}
                strokeDasharray={node.status === "hidden" ? "4 3" : undefined}
              />

              {/* 지형 등급별 내부 디테일 레이어 */}
              {/* ⛰ 대륙 (Continent): 내부 단차 능선 (Terraced Massif) */}
              {node.landform === "continent" && (
                <ellipse
                  cx={node.pinX}
                  cy={node.pinY}
                  rx={24}
                  ry={15}
                  fill="#f4ebd9"
                  fillOpacity="0.16"
                  stroke="#fff4d2"
                  strokeOpacity="0.35"
                  strokeWidth="0.9"
                  pointerEvents="none"
                />
              )}

              {/* ▲ 고원 (Highland): 2단 내부 등고선 (Contour Lines) */}
              {node.landform === "highland" && (
                <g pointerEvents="none" fill="none">
                  <ellipse
                    cx={node.pinX}
                    cy={node.pinY}
                    rx={29}
                    ry={19}
                    stroke="#fff4d2"
                    strokeOpacity="0.52"
                    strokeWidth="1.05"
                  />
                  <ellipse
                    cx={node.pinX}
                    cy={node.pinY}
                    rx={16}
                    ry={10.5}
                    fill="#f4ebd9"
                    fillOpacity="0.18"
                    stroke="#fff4d2"
                    strokeOpacity="0.68"
                    strokeWidth="0.9"
                    strokeDasharray="3 2"
                  />
                </g>
              )}

              {/* ✦ 신대륙 (Frontier): 내부 4노드 고대 그래프/천구 문양 */}
              {node.landform === "frontier" && (
                <g pointerEvents="none">
                  <g stroke="#fff4d2" strokeOpacity="0.7" strokeWidth="1">
                    <line x1={node.pinX} y1={node.pinY - 19} x2={node.pinX - 18} y2={node.pinY} />
                    <line x1={node.pinX} y1={node.pinY - 19} x2={node.pinX + 18} y2={node.pinY} />
                    <line x1={node.pinX - 18} y1={node.pinY} x2={node.pinX} y2={node.pinY + 18} />
                    <line x1={node.pinX + 18} y1={node.pinY} x2={node.pinX} y2={node.pinY + 18} />
                    <line x1={node.pinX - 18} y1={node.pinY} x2={node.pinX + 18} y2={node.pinY} strokeDasharray="2 2" />
                  </g>
                  {[
                    [0, -19],
                    [-18, 0],
                    [18, 0],
                    [0, 18],
                  ].map(([ox, oy], i) => (
                    <circle
                      key={i}
                      cx={node.pinX + ox}
                      cy={node.pinY + oy}
                      r={2.5}
                      fill="#fff8e6"
                      stroke="#5a3f18"
                      strokeWidth="0.7"
                    />
                  ))}
                </g>
              )}

              {/* ◗ 반도 (Peninsula): 연안 능선 아크 */}
              {node.landform === "peninsula" && (
                <path
                  d={`M ${node.pinX - 18} ${node.pinY - 4} Q ${node.pinX} ${node.pinY - 13} ${node.pinX + 18} ${node.pinY + 2}`}
                  fill="none"
                  stroke="#fff4d2"
                  strokeOpacity="0.45"
                  strokeWidth="1"
                  strokeLinecap="round"
                  pointerEvents="none"
                />
              )}

              {/* 거점 핀 (운영 중 활성 링 / 잠금 자물쇠 표식) */}
              {node.status === "open" && (
                <circle
                  cx={node.pinX}
                  cy={node.pinY}
                  r={isFocused ? 10.5 : 8.5}
                  fill="none"
                  stroke="#7ee3ca"
                  strokeOpacity={isFocused ? 0.65 : 0.35}
                  strokeWidth="1.2"
                  strokeDasharray="2 2.5"
                />
              )}
              <circle
                cx={node.pinX}
                cy={node.pinY}
                r={isFocused ? 6.2 : 4.8}
                fill="#1b140d"
                stroke={statusVis.pinColor}
                strokeWidth="1.8"
              />
              {node.status === "locked" ? (
                /* 미니 자물쇠 각인 */
                <g transform={`translate(${node.pinX}, ${node.pinY})`} pointerEvents="none">
                  <rect x={-2.2} y={-0.6} width={4.4} height={3.4} rx={0.7} fill="#d4c4a8" />
                  <path
                    d="M -1.3 -0.6 L -1.3 -2 A 1.3 1.3 0 0 1 1.3 -2 L 1.3 -0.6"
                    fill="none"
                    stroke="#d4c4a8"
                    strokeWidth="0.85"
                  />
                </g>
              ) : (
                <circle
                  cx={node.pinX}
                  cy={node.pinY}
                  r={2.2}
                  fill={statusVis.pinColor}
                />
              )}

              {/* 2줄 고지도 명판 (지형 아이콘 + 대륙명 / 상태·진도) */}
              <g
                transform={`translate(${labelX}, ${labelY})`}
                filter={`url(#${ids.shadow})`}
              >
                <rect
                  x={-labelW / 2}
                  y={-14}
                  width={labelW}
                  height={29}
                  rx={6}
                  fill="rgba(16, 13, 10, 0.94)"
                  stroke={isFocused ? "#f0c97a" : statusVis.stroke}
                  strokeWidth={isFocused ? 1.5 : 1}
                />
                <text
                  textAnchor="middle"
                  y={-1.5}
                  fill={isFocused ? "#fff4d2" : "#ede2cc"}
                  fontSize="10"
                  fontWeight="700"
                >
                  {titleText}
                </text>
                <text
                  textAnchor="middle"
                  y={10.5}
                  fill={statusVis.badgeColor}
                  fontSize="8"
                  fontWeight="600"
                  letterSpacing="0.2"
                >
                  {statusVis.badgeText}
                </text>
              </g>
            </g>
          );
        })}

        {/* 리카호 정박 항구 마크 (닻 아이콘 + 미니 배지) */}
        {showHarbor && activeHarbor && (
          <g
            transform={`translate(${activeHarbor.x}, ${activeHarbor.y})`}
            aria-label={`리카호 정박 항구: ${activeHarbor.name}`}
          >
            <title>
              {`리카호 정박 항구 · ${activeHarbor.name}${
                activeHarbor.description ? ` (${activeHarbor.description})` : ""
              }`}
            </title>
            <circle
              r={10.5}
              fill="#0d1b24"
              fillOpacity="0.92"
              stroke="#f0c97a"
              strokeWidth="1.25"
            />
            {/* 미니 황동 닻 (Anchor) */}
            <g stroke="#f0c97a" fill="none" strokeWidth="1.15" strokeLinecap="round">
              <circle cx={0} cy={-4.2} r={1.5} />
              <line x1={0} y1={-2.6} x2={0} y2={4.4} />
              <line x1={-3.2} y1={-0.6} x2={3.2} y2={-0.6} />
              <path d="M -4.2 1.8 Q 0 6.2 4.2 1.8" />
            </g>
            <g transform="translate(0, 17)">
              <rect
                x={-38}
                y={-6.5}
                width={76}
                height={13}
                rx={4}
                fill="#0d1b24"
                fillOpacity="0.88"
                stroke="#c9a252"
                strokeOpacity="0.7"
                strokeWidth="0.75"
              />
              <text
                textAnchor="middle"
                y={2.5}
                fill="#f0c97a"
                fontSize="7.2"
                fontWeight="700"
              >
                리카호 정박지
              </text>
            </g>
          </g>
        )}

        {/* 구체 외곽 음영 (Spherical Limb Shading) */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={GLOBE_R}
          fill={`url(#${ids.rim})`}
          pointerEvents="none"
        />
      </g>
    </svg>
  );
}

"use client";

import type { KeyboardEvent } from "react";

export type StarSeaGuildPlanetKey =
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export interface StarSeaConstellationPoint {
  readonly x: number;
  readonly y: number;
}

export interface StarSeaConstellationSpec {
  readonly key: StarSeaGuildPlanetKey;
  readonly koreanName: string;
  readonly latinName: string;
  /** Normalized coordinates in [-1, 1] space around the planet center */
  readonly stars: readonly StarSeaConstellationPoint[];
  /** Pairs of indices into `stars` connected by fine brass lines */
  readonly edges: readonly (readonly [number, number])[];
  /** Recommended label offset relative to planet center (in viewBox px) */
  readonly labelOffset: { readonly dx: number; readonly dy: number };
}

/**
 * 6대 길드 행성 고유 별자리 투영 규격 (SSOT: 12-voyage.md & lib/voyage.ts)
 * 좌표는 행성 중심 (0, 0) 기준 정규화 반경 [-1, 1] 범위로 정의합니다.
 */
export const STAR_SEA_CONSTELLATIONS: Record<
  StarSeaGuildPlanetKey,
  StarSeaConstellationSpec
> = {
  secura: {
    key: "secura",
    koreanName: "황동열쇠자리",
    latinName: "Clavis",
    stars: [
      { x: -1.18, y: -0.68 },
      { x: -0.62, y: -1.14 },
      { x: 0.14, y: -1.04 },
      { x: 0.92, y: -0.58 },
      { x: 1.16, y: 0.24 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 0],
      [2, 3],
      [3, 4],
    ],
    labelOffset: { dx: 0, dy: -56 },
  },
  hexaris: {
    key: "hexaris",
    koreanName: "육각함대자리",
    latinName: "Hexa",
    stars: [
      { x: 0, y: -1.26 },
      { x: 1.08, y: -0.62 },
      { x: 1.08, y: 0.56 },
      { x: 0, y: 1.16 },
      { x: -1.08, y: 0.56 },
      { x: -1.08, y: -0.62 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
    labelOffset: { dx: 0, dy: -62 },
  },
  asciia: {
    key: "asciia",
    koreanName: "문자격자자리",
    latinName: "Glyphos",
    stars: [
      { x: -1.18, y: 0.44 },
      { x: -0.78, y: -0.78 },
      { x: 0.04, y: -1.18 },
      { x: 0.86, y: -0.66 },
      { x: 1.18, y: 0.42 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 3],
    ],
    labelOffset: { dx: -86, dy: -26 },
  },
  boolia: {
    key: "boolia",
    koreanName: "청사진천칭자리",
    latinName: "Libra",
    stars: [
      { x: -1.14, y: -0.14 },
      { x: 0, y: -1.18 },
      { x: 1.14, y: -0.14 },
      { x: 0, y: 0.96 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
    ],
    labelOffset: { dx: 88, dy: -26 },
  },
  logica: {
    key: "logica",
    koreanName: "측량컴퍼스자리",
    latinName: "Metrica",
    stars: [
      { x: -1.12, y: 0.42 },
      { x: -0.58, y: -0.64 },
      { x: 0.06, y: -1.18 },
      { x: 0.88, y: -0.82 },
      { x: 1.06, y: 0.36 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
      [1, 4],
    ],
    labelOffset: { dx: 0, dy: -56 },
  },
  langlia: {
    key: "langlia",
    koreanName: "신탁고리자리",
    latinName: "Oraculum",
    stars: [
      { x: 0, y: -1.24 },
      { x: -1.14, y: -0.22 },
      { x: 1.14, y: -0.22 },
      { x: -0.72, y: 0.88 },
      { x: 0.72, y: 0.88 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [1, 3],
      [2, 4],
      [1, 2],
      [3, 4],
    ],
    labelOffset: { dx: 0, dy: -58 },
  },
};

export interface StarSeaPlanetSurfaceProps {
  readonly planetKey: StarSeaGuildPlanetKey;
  readonly radius: number;
  readonly landFill: string;
  readonly landStroke: string;
  readonly cloudFill: string;
  readonly accent: string;
  /** 호버·선택 시 황동 지형 세선 강조 여부 */
  readonly highlighted?: boolean;
}

/**
 * 6대 길드 행성 고유 표면 지형 SVG 패스 (행성 중심 0,0 기준 클립 내부 렌더링)
 * - secura: 서북 단차 암벽 요새 대륙(쉘리아) + 동남 이중 연안 요새섬(크립토스)
 * - hexaris: 4대 인프라 대륙(계곡·규격 자유항·4섬 군도·등고선 고원) + 육각 격자
 * - asciia: 서북 제도 공방 대륙(히페리아) + 동남 4섬 조립 군도(컴포넨타)
 * - boolia: 서북 3섬 군도(청사진) + 동북 조선소 섬(톱니바퀴) + 남부 대형 대륙(세르바)
 * - logica: 중앙 광활한 단일 평원(메트리카) + 6거점 측량 핀 + 측량 십자선
 * - langlia: 서북 2단 등고선 고원(그라디엔트) + 동남 이중 금박 신대륙(오라클 성채)
 */
export function StarSeaPlanetSurface({
  planetKey,
  radius: r,
  landFill,
  landStroke,
  cloudFill,
  accent,
  highlighted = false,
}: StarSeaPlanetSurfaceProps) {
  const strokeBoost = highlighted ? 0.78 : 0.52;

  return (
    <g pointerEvents="none">
      {/* 공통 천문 경위선 (행성별 미세 변주) */}
      <ellipse
        cx={0}
        cy={0}
        rx={r}
        ry={r * 0.36}
        fill="none"
        stroke="#f4ebd9"
        strokeOpacity={highlighted ? 0.22 : 0.14}
        strokeWidth="0.65"
      />
      <ellipse
        cx={0}
        cy={0}
        rx={r * 0.4}
        ry={r}
        fill="none"
        stroke="#f4ebd9"
        strokeOpacity={highlighted ? 0.18 : 0.11}
        strokeWidth="0.65"
      />

      {planetKey === "secura" && (
        <g>
          {/* 서북 쉘리아 암벽 요새 대륙 + 내부 단차 */}
          <path
            d={`M ${-r * 0.72} ${-r * 0.18} C ${-r * 0.56} ${-r * 0.66}, ${-r * 0.04} ${-r * 0.64}, ${r * 0.16} ${-r * 0.3} C ${r * 0.22} ${-r * 0.04}, ${-r * 0.08} ${r * 0.18}, ${-r * 0.46} ${r * 0.16} C ${-r * 0.68} ${r * 0.12}, ${-r * 0.78} ${-r * 0.02}, ${-r * 0.72} ${-r * 0.18} Z`}
            fill={landFill}
            fillOpacity="0.88"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.85"
          />
          <path
            d={`M ${-r * 0.52} ${-r * 0.22} C ${-r * 0.38} ${-r * 0.46}, ${-r * 0.08} ${-r * 0.44}, ${r * 0.02} ${-r * 0.22} C ${-r * 0.12} ${-r * 0.04}, ${-r * 0.38} ${r * 0.02}, ${-r * 0.52} ${-r * 0.22} Z`}
            fill="#f4ebd9"
            fillOpacity="0.22"
            stroke={landStroke}
            strokeOpacity="0.45"
            strokeWidth="0.5"
          />
          {/* 동남 크립토스 요새섬 + 이중 연안 링 */}
          <circle
            cx={r * 0.34}
            cy={r * 0.34}
            r={r * 0.31}
            fill="none"
            stroke={accent}
            strokeOpacity="0.34"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
          <path
            d={`M ${r * 0.16} ${r * 0.24} C ${r * 0.28} ${r * 0.12}, ${r * 0.52} ${r * 0.16}, ${r * 0.54} ${r * 0.36} C ${r * 0.52} ${r * 0.54}, ${r * 0.28} ${r * 0.56}, ${r * 0.16} ${r * 0.44} Z`}
            fill={landFill}
            fillOpacity="0.84"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.8"
          />
          <rect
            x={r * 0.3}
            y={r * 0.3}
            width={r * 0.1}
            height={r * 0.1}
            rx={1}
            fill="#231911"
            fillOpacity="0.45"
            stroke="#f0c97a"
            strokeWidth="0.45"
          />
        </g>
      )}

      {planetKey === "hexaris" && (
        <g>
          {/* 미세 육각 벌집 천구 눈금 */}
          <polygon
            points={`0,${-r * 0.72} ${r * 0.62},${-r * 0.36} ${r * 0.62},${r * 0.36} 0,${r * 0.72} ${-r * 0.62},${r * 0.36} ${-r * 0.62},${-r * 0.36}`}
            fill="none"
            stroke="#f0c97a"
            strokeOpacity="0.22"
            strokeWidth="0.6"
            strokeDasharray="2.5 2.5"
          />
          {/* 서북 미러포지 계곡 (대륙) */}
          <path
            d={`M ${-r * 0.66} ${-r * 0.32} C ${-r * 0.52} ${-r * 0.62}, ${-r * 0.14} ${-r * 0.6}, ${-r * 0.06} ${-r * 0.34} C ${-r * 0.08} ${-r * 0.12}, ${-r * 0.42} ${-r * 0.06}, ${-r * 0.64} ${-r * 0.18} Z`}
            fill={landFill}
            fillOpacity="0.86"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.75"
          />
          {/* 동북 컨테이너 자유항 (규격 섬 + 연안 링) */}
          <circle
            cx={r * 0.38}
            cy={-r * 0.32}
            r={r * 0.25}
            fill="none"
            stroke={accent}
            strokeOpacity="0.38"
            strokeWidth="0.55"
          />
          <path
            d={`M ${r * 0.2} ${-r * 0.44} L ${r * 0.52} ${-r * 0.46} C ${r * 0.62} ${-r * 0.34}, ${r * 0.56} ${-r * 0.16}, ${r * 0.36} ${-r * 0.14} L ${r * 0.18} ${-r * 0.24} Z`}
            fill={landFill}
            fillOpacity="0.9"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.75"
          />
          {/* 서남 헬름스피어 군도 (4섬 클러스터) */}
          <ellipse cx={-r * 0.38} cy={r * 0.3} rx={r * 0.16} ry={r * 0.11} fill={landFill} fillOpacity="0.86" stroke={landStroke} strokeWidth="0.65" />
          <ellipse cx={-r * 0.16} cy={r * 0.44} rx={r * 0.11} ry={r * 0.08} fill={landFill} fillOpacity="0.8" stroke={landStroke} strokeWidth="0.55" />
          <circle cx={-r * 0.52} cy={r * 0.48} r={r * 0.075} fill={landFill} fillOpacity="0.78" />
          <circle cx={-r * 0.22} cy={r * 0.2} r={r * 0.065} fill={landFill} fillOpacity="0.76" />
          {/* 동남 스트라투스 고원 (2단 등고선) */}
          <path
            d={`M ${r * 0.16} ${r * 0.22} C ${r * 0.36} ${r * 0.12}, ${r * 0.64} ${r * 0.22}, ${r * 0.58} ${r * 0.48} C ${r * 0.44} ${r * 0.62}, ${r * 0.16} ${r * 0.54}, ${r * 0.16} ${r * 0.22} Z`}
            fill={landFill}
            fillOpacity="0.84"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.75"
          />
          <ellipse
            cx={r * 0.37}
            cy={r * 0.36}
            rx={r * 0.12}
            ry={r * 0.09}
            fill="#f4ebd9"
            fillOpacity="0.28"
            stroke={landStroke}
            strokeWidth="0.5"
          />
        </g>
      )}

      {planetKey === "asciia" && (
        <g>
          {/* 제도판 미세 직교 눈금 */}
          <line x1={-r * 0.72} y1={0} x2={r * 0.72} y2={0} stroke={accent} strokeOpacity="0.2" strokeWidth="0.55" strokeDasharray="2 3" />
          <line x1={0} y1={-r * 0.72} x2={0} y2={r * 0.72} stroke={accent} strokeOpacity="0.2" strokeWidth="0.55" strokeDasharray="2 3" />
          {/* 서북 히페리아 제도 공방 대륙 */}
          <path
            d={`M ${-r * 0.68} ${-r * 0.06} C ${-r * 0.64} ${-r * 0.52}, ${-r * 0.16} ${-r * 0.66}, ${r * 0.14} ${-r * 0.42} C ${r * 0.24} ${-r * 0.18}, ${-r * 0.04} ${r * 0.12}, ${-r * 0.44} ${r * 0.14} C ${-r * 0.64} ${r * 0.12}, ${-r * 0.7} ${r * 0.02}, ${-r * 0.68} ${-r * 0.06} Z`}
            fill={landFill}
            fillOpacity="0.88"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.8"
          />
          {/* 동남 컴포넨타 4섬 조립 군도 + 연결 호 */}
          <circle
            cx={r * 0.34}
            cy={r * 0.32}
            r={r * 0.32}
            fill="none"
            stroke={landStroke}
            strokeOpacity="0.32"
            strokeWidth="0.55"
            strokeDasharray="1.8 2.2"
          />
          <path
            d={`M ${r * 0.12} ${r * 0.16} C ${r * 0.24} ${r * 0.08}, ${r * 0.4} ${r * 0.14}, ${r * 0.36} ${r * 0.28} C ${r * 0.26} ${r * 0.34}, ${r * 0.1} ${r * 0.28}, ${r * 0.12} ${r * 0.16} Z`}
            fill={landFill}
            fillOpacity="0.86"
            stroke={landStroke}
            strokeWidth="0.65"
          />
          <ellipse cx={r * 0.5} cy={r * 0.34} rx={r * 0.13} ry={r * 0.1} fill={landFill} fillOpacity="0.84" stroke={landStroke} strokeWidth="0.6" />
          <ellipse cx={r * 0.24} cy={r * 0.52} rx={r * 0.12} ry={r * 0.08} fill={landFill} fillOpacity="0.8" stroke={landStroke} strokeWidth="0.55" />
          <circle cx={r * 0.44} cy={r * 0.14} r={r * 0.07} fill={landFill} fillOpacity="0.78" />
        </g>
      )}

      {planetKey === "boolia" && (
        <g>
          {/* 서북 청사진 군도 (3섬 클러스터) */}
          <path
            d={`M ${-r * 0.64} ${-r * 0.26} C ${-r * 0.52} ${-r * 0.52}, ${-r * 0.22} ${-r * 0.52}, ${-r * 0.16} ${-r * 0.32} C ${-r * 0.2} ${-r * 0.14}, ${-r * 0.52} ${-r * 0.08}, ${-r * 0.64} ${-r * 0.26} Z`}
            fill={landFill}
            fillOpacity="0.88"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.75"
          />
          <ellipse cx={-r * 0.26} cy={-r * 0.06} rx={r * 0.13} ry={r * 0.08} fill={landFill} fillOpacity="0.82" stroke={landStroke} strokeWidth="0.6" />
          <circle cx={-r * 0.54} cy={-r * 0.02} r={r * 0.075} fill={landFill} fillOpacity="0.78" />
          {/* 동북 톱니바퀴 조선소 (독립 섬 + 이중 연안 링) */}
          <circle
            cx={r * 0.38}
            cy={-r * 0.26}
            r={r * 0.26}
            fill="none"
            stroke="#f0c97a"
            strokeOpacity="0.42"
            strokeWidth="0.6"
            strokeDasharray="2 2"
          />
          <circle
            cx={r * 0.38}
            cy={-r * 0.26}
            r={r * 0.17}
            fill={landFill}
            fillOpacity="0.88"
            stroke={landStroke}
            strokeWidth="0.75"
          />
          {/* 남부 세르바 대형 관문 대륙 */}
          <path
            d={`M ${-r * 0.5} ${r * 0.24} C ${-r * 0.22} ${r * 0.12}, ${r * 0.34} ${r * 0.14}, ${r * 0.56} ${r * 0.34} C ${r * 0.44} ${r * 0.64}, ${-r * 0.28} ${r * 0.68}, ${-r * 0.54} ${r * 0.44} Z`}
            fill={landFill}
            fillOpacity="0.86"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.8"
          />
          <path
            d={`M ${-r * 0.28} ${r * 0.36} Q 0 ${r * 0.28} ${r * 0.28} ${r * 0.38}`}
            fill="none"
            stroke="#f4ebd9"
            strokeOpacity="0.38"
            strokeWidth="0.65"
          />
        </g>
      )}

      {planetKey === "logica" && (
        <g>
          {/* 중앙 광활한 단일 메트리카 평원 대륙 */}
          <path
            d={`M ${-r * 0.74} ${-r * 0.12} C ${-r * 0.56} ${-r * 0.52}, ${r * 0.08} ${-r * 0.58}, ${r * 0.56} ${-r * 0.32} C ${r * 0.76} ${-r * 0.14}, ${r * 0.72} ${r * 0.26}, ${r * 0.44} ${r * 0.44} C ${r * 0.06} ${r * 0.58}, ${-r * 0.52} ${r * 0.46}, ${-r * 0.72} ${r * 0.16} Z`}
            fill={landFill}
            fillOpacity="0.86"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.85"
          />
          {/* 내부 측량 등고선 & 6거점 측량 핀 */}
          <path
            d={`M ${-r * 0.44} ${-r * 0.08} L ${-r * 0.12} ${-r * 0.24} L ${r * 0.24} ${-r * 0.14} L ${r * 0.42} ${r * 0.12} L ${r * 0.06} ${r * 0.24} L ${-r * 0.32} ${r * 0.16} Z`}
            fill="none"
            stroke="#f4ebd9"
            strokeOpacity="0.45"
            strokeWidth="0.55"
            strokeDasharray="1.5 1.8"
          />
          {[
            [-0.44, -0.08],
            [-0.12, -0.24],
            [0.24, -0.14],
            [0.42, 0.12],
            [0.06, 0.24],
            [-0.32, 0.16],
          ].map(([px, py], i) => (
            <circle
              key={i}
              cx={r * px}
              cy={r * py}
              r={1.15}
              fill="#f4d88c"
              stroke="#122633"
              strokeWidth="0.45"
            />
          ))}
        </g>
      )}

      {planetKey === "langlia" && (
        <g>
          {/* 서북 그라디엔트 고원 (2단 등고선) */}
          <path
            d={`M ${-r * 0.7} ${-r * 0.16} C ${-r * 0.56} ${-r * 0.6}, ${-r * 0.06} ${-r * 0.62}, ${r * 0.12} ${-r * 0.3} C ${r * 0.16} ${-r * 0.04}, ${-r * 0.16} ${r * 0.14}, ${-r * 0.52} ${r * 0.08} Z`}
            fill={landFill}
            fillOpacity="0.84"
            stroke={landStroke}
            strokeOpacity={strokeBoost}
            strokeWidth="0.8"
          />
          <ellipse
            cx={-r * 0.28}
            cy={-r * 0.26}
            rx={r * 0.22}
            ry={r * 0.14}
            fill="none"
            stroke="#f4ebd9"
            strokeOpacity="0.55"
            strokeWidth="0.6"
          />
          <ellipse
            cx={-r * 0.28}
            cy={-r * 0.26}
            rx={r * 0.11}
            ry={r * 0.07}
            fill="#f4ebd9"
            fillOpacity="0.28"
          />
          {/* 동남 오라클 그래프 성채 (이중 금박 테두리 신대륙 + 4노드 그래프) */}
          <path
            d={`M ${r * 0.04} ${r * 0.16} C ${r * 0.24} ${r * 0.02}, ${r * 0.62} ${r * 0.1}, ${r * 0.64} ${r * 0.38} C ${r * 0.54} ${r * 0.62}, ${r * 0.14} ${r * 0.62}, ${r * 0.02} ${r * 0.4} Z`}
            fill="none"
            stroke="#f0c97a"
            strokeOpacity="0.6"
            strokeWidth="1.8"
          />
          <path
            d={`M ${r * 0.06} ${r * 0.18} C ${r * 0.25} ${r * 0.05}, ${r * 0.6} ${r * 0.12}, ${r * 0.62} ${r * 0.37} C ${r * 0.52} ${r * 0.59}, ${r * 0.16} ${r * 0.59}, ${r * 0.04} ${r * 0.39} Z`}
            fill={landFill}
            fillOpacity="0.9"
            stroke="#fff3cc"
            strokeOpacity="0.72"
            strokeWidth="0.7"
          />
          {/* 4노드 그래프 문양 */}
          <g stroke="#f4d88c" strokeOpacity="0.75" strokeWidth="0.55">
            <line x1={r * 0.34} y1={r * 0.2} x2={r * 0.2} y2={r * 0.36} />
            <line x1={r * 0.34} y1={r * 0.2} x2={r * 0.48} y2={r * 0.36} />
            <line x1={r * 0.2} y1={r * 0.36} x2={r * 0.34} y2={r * 0.49} />
            <line x1={r * 0.48} y1={r * 0.36} x2={r * 0.34} y2={r * 0.49} />
          </g>
          {[
            [0.34, 0.2],
            [0.2, 0.36],
            [0.48, 0.36],
            [0.34, 0.49],
          ].map(([nx, ny], i) => (
            <circle key={i} cx={r * nx} cy={r * ny} r={1.1} fill="#fff4d2" />
          ))}
        </g>
      )}

      {/* 부드러운 고지도 대기 구름 띠 (비네온 · 따뜻한 양피지 톤) */}
      <path
        d={`M ${-r} ${-r * 0.14} Q 0 ${-r * 0.34}, ${r} ${-r * 0.04}`}
        fill="none"
        stroke={cloudFill}
        strokeOpacity="0.22"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d={`M ${-r * 0.84} ${r * 0.3} Q 0 ${r * 0.16}, ${r * 0.84} ${r * 0.34}`}
        fill="none"
        stroke={cloudFill}
        strokeOpacity="0.16"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </g>
  );
}

export interface StarSeaConstellationProps {
  readonly planetKey: StarSeaGuildPlanetKey;
  readonly cx: number;
  readonly cy: number;
  /** 행성 메달리온 반지름 (기본값 30) */
  readonly radius?: number;
  /** 호버 또는 선택 시 은은한 황동 별자리 점등 */
  readonly active: boolean;
  /** 선택적 악센트 색상 */
  readonly accentColor?: string;
  /** 활성 시 별자리 한글·라틴어 주석 표시 여부 (기본값 true) */
  readonly showLabel?: boolean;
  /** 주석 위치 커스텀 오프셋 */
  readonly labelOffset?: { readonly dx: number; readonly dy: number };
}

/**
 * 6대 길드 행성 주변 황동 별자리 투영 SVG 레이어
 * 호버·선택 시 세선과 4각 항성 별이 은은하게 점등되며, 천문 고지도 주석을 표시합니다.
 */
export function StarSeaConstellation({
  planetKey,
  cx,
  cy,
  radius = 30,
  active,
  accentColor = "#f4d88c",
  showLabel = true,
  labelOffset,
}: StarSeaConstellationProps) {
  const spec = STAR_SEA_CONSTELLATIONS[planetKey];
  const spread = radius * 1.62;
  const resolvedLabelOffset = labelOffset ?? spec.labelOffset;

  const pts = spec.stars.map((s) => ({
    x: cx + s.x * spread,
    y: cy + s.y * spread,
  }));

  const labelText = `${spec.koreanName} · ${spec.latinName}`;
  const labelW = Math.max(108, labelText.length * 6.2 + 20);

  return (
    <g
      pointerEvents="none"
      aria-hidden="true"
      style={{
        opacity: active ? 1 : 0.14,
        transition: "opacity 280ms ease",
      }}
    >
      {/* 별자리 황동 세선 */}
      {spec.edges.map(([fromIdx, toIdx], idx) => {
        const a = pts[fromIdx];
        const b = pts[toIdx];
        if (!a || !b) return null;
        return (
          <line
            key={idx}
            x1={a.x.toFixed(1)}
            y1={a.y.toFixed(1)}
            x2={b.x.toFixed(1)}
            y2={b.y.toFixed(1)}
            stroke={active ? accentColor : "#c9a252"}
            strokeOpacity={active ? 0.72 : 0.42}
            strokeWidth={active ? 1.05 : 0.7}
            strokeDasharray={active ? "3 2.5" : "2 3"}
          />
        );
      })}

      {/* 4각 나침반 별 & 항성 점 */}
      {pts.map((pt, idx) => {
        const isPrimary = idx === 0 || idx === 2;
        const size = isPrimary ? 4.2 : 2.8;
        return (
          <g key={idx} transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}>
            {active && isPrimary && (
              <circle
                r={5.8}
                fill={accentColor}
                fillOpacity="0.16"
              />
            )}
            <path
              d={`M 0 ${-size} L ${size * 0.28} ${-size * 0.28} L ${size} 0 L ${size * 0.28} ${size * 0.28} L 0 ${size} L ${-size * 0.28} ${size * 0.28} L ${-size} 0 L ${-size * 0.28} ${-size * 0.28} Z`}
              fill={active ? "#fff8e6" : "#d4b77a"}
              stroke="#122633"
              strokeWidth="0.35"
            />
          </g>
        );
      })}

      {/* 별자리 천문 주석 리본 (활성 시에만 표시) */}
      {showLabel && active && (
        <g
          transform={`translate(${(cx + resolvedLabelOffset.dx).toFixed(1)}, ${(cy + resolvedLabelOffset.dy).toFixed(1)})`}
        >
          <rect
            x={-labelW / 2}
            y={-9}
            width={labelW}
            height={18}
            rx={9}
            fill="#0d1b24"
            fillOpacity="0.92"
            stroke="#c9a252"
            strokeOpacity="0.85"
            strokeWidth="0.9"
          />
          <text
            textAnchor="middle"
            y={3}
            fill="#f4ebd9"
            fontSize="8.4"
            fontWeight="700"
            letterSpacing="0.25"
          >
            ✦ {labelText}
          </text>
        </g>
      )}
    </g>
  );
}

export interface StarSeaWarpGateProps {
  readonly x: number;
  readonly y: number;
  /** 호버·포커스 또는 별자리 정렬 활성 상태 */
  readonly active?: boolean;
  /** 접근성 안내용 현재 출항 대상 행성명 */
  readonly targetPlanetName?: string;
  /** 클릭 또는 키보드 Enter/Space 시 호출 (별자리 정렬 & 출항 모달 오픈) */
  readonly onActivate?: () => void;
  readonly onHoverChange?: (hovered: boolean) => void;
  /** 라벨 텍스트 (기본값: "석조 워프게이트") */
  readonly label?: string;
}

const WARP_GATE_RUNE_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;

/**
 * 환성 앞바다 고대 석조 워프게이트 인터랙티브 SVG 컴포넌트 (SSOT: 12-voyage.md)
 * - 풍화된 석회암 석조 고리 + 앞바다 해수면 파문
 * - 호버/포커스 시 고대 별자리 문양이 따뜻한 양피지 금빛으로 은은하게 점등
 * - 클릭 및 키보드(Enter/Space)로 리카호 별자리 정렬·출항 모달 실행
 */
export function StarSeaWarpGate({
  x,
  y,
  active = false,
  targetPlanetName,
  onActivate,
  onHoverChange,
  label = "석조 워프게이트",
}: StarSeaWarpGateProps) {
  function handleKeyDown(event: KeyboardEvent<SVGGElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onActivate?.();
    }
  }

  const ariaLabel = targetPlanetName
    ? `고대 석조 워프게이트 — 클릭하여 ${targetPlanetName}으로 별자리 정렬 및 리카호 출항`
    : "고대 석조 워프게이트 — 클릭하여 별자리 정렬 및 리카호 출항";

  return (
    <g
      role="button"
      tabIndex={0}
      data-qa="ui-portal-03-warp-gate"
      aria-label={ariaLabel}
      transform={`translate(${x}, ${y})`}
      style={{ pointerEvents: "all" }}
      onClick={(e) => {
        e.stopPropagation();
        onActivate?.();
      }}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => onHoverChange?.(true)}
      onMouseLeave={() => onHoverChange?.(false)}
      onFocus={() => onHoverChange?.(true)}
      onBlur={() => onHoverChange?.(false)}
      className="cursor-pointer outline-none"
    >
      <title>{ariaLabel}</title>

      {/* 충분한 크기의 투명 클릭 히트 영역 (터치/마우스 클릭 편의성 확보) */}
      <circle r={42} fill="transparent" pointerEvents="all" />

      {/* 호버 시 은은한 양피지-황동 아우라 (비네온) */}
      <circle
        r={active ? 22.5 : 18.5}
        fill="#f0c97a"
        fillOpacity={active ? 0.16 : 0.05}
        style={{ transition: "all 240ms ease" }}
      />

      {/* 반쯤 잠긴 앞바다 수면 파문 호 */}
      <path
        d="M -18 11 Q -9 14.5 0 13.2 Q 9 14.5 18 11"
        fill="none"
        stroke="#8ccfd9"
        strokeOpacity={active ? 0.65 : 0.38}
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M -12 15.2 Q 0 17.4 12 15.2"
        fill="none"
        stroke="#ede2cc"
        strokeOpacity={active ? 0.45 : 0.22}
        strokeWidth="0.75"
        strokeLinecap="round"
      />

      {/* 풍화된 고대 석조 아치 고리 */}
      <circle
        r={14.5}
        fill="rgba(13, 27, 36, 0.92)"
        stroke="#7b6f5b"
        strokeWidth="5.2"
      />
      <circle
        r={17.1}
        fill="none"
        stroke={active ? "#f4d88c" : "#a8987d"}
        strokeOpacity={active ? 0.92 : 0.55}
        strokeWidth={active ? 1.25 : 0.85}
      />
      <circle
        r={11.9}
        fill="none"
        stroke={active ? "#f4d88c" : "#c9a252"}
        strokeOpacity={active ? 0.95 : 0.65}
        strokeWidth="1.05"
      />

      {/* 8방위 석조 이음새 & 별자리 문양 각인 */}
      {WARP_GATE_RUNE_ANGLES.map((deg) => {
        const rad = (deg * Math.PI) / 180;
        const x1 = Math.cos(rad) * 12;
        const y1 = Math.sin(rad) * 12;
        const x2 = Math.cos(rad) * 16.8;
        const y2 = Math.sin(rad) * 16.8;
        const dotX = Math.cos(rad + Math.PI / 8) * 14.5;
        const dotY = Math.sin(rad + Math.PI / 8) * 14.5;
        return (
          <g key={deg} pointerEvents="none">
            <line
              x1={x1.toFixed(2)}
              y1={y1.toFixed(2)}
              x2={x2.toFixed(2)}
              y2={y2.toFixed(2)}
              stroke="#332c23"
              strokeWidth="0.95"
            />
            <circle
              cx={dotX.toFixed(2)}
              cy={dotY.toFixed(2)}
              r={active ? 1.25 : 0.85}
              fill={active ? "#fff4d2" : "#c9a252"}
              fillOpacity={active ? 0.96 : 0.62}
            />
          </g>
        );
      })}

      {/* 내부 별자리 정렬 고리 */}
      <circle
        r={7.8}
        fill="#f0c97a"
        fillOpacity={active ? 0.28 : 0.14}
        stroke={active ? "#fff4d2" : "#f4ebd9"}
        strokeOpacity={active ? 0.9 : 0.55}
        strokeWidth="0.85"
        strokeDasharray="2.5 2"
      />
      {/* 중앙 4각 천문 별 인장 */}
      <path
        d="M 0 -5 L 1.2 -1.2 L 5 0 L 1.2 1.2 L 0 5 L -1.2 1.2 L -5 0 L -1.2 -1.2 Z"
        fill={active ? "#fff8e6" : "#f4d88c"}
        fillOpacity={active ? 0.98 : 0.82}
      />

      {/* 워프게이트 명판 */}
      <g transform="translate(42, -19)">
        <rect
          x={-44}
          y={-9.5}
          width={88}
          height={19}
          rx={4.5}
          fill="#0d1b24"
          fillOpacity="0.95"
          stroke={active ? "#f4d88c" : "#c9a252"}
          strokeWidth={active ? 1.3 : 0.95}
        />
        <text
          textAnchor="middle"
          y={3}
          fill={active ? "#fff4d2" : "#f4ebd9"}
          fontSize="8.3"
          fontWeight="700"
        >
          {active ? `${label} · 출항` : label}
        </text>
      </g>
    </g>
  );
}

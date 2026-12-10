"use client";

import { useId, useMemo } from "react";
import type { RealmLandform } from "@/lib/explorer-world";
import type { PlanetKey, PlanetPalette } from "@/lib/planets-config";

export type PlanetAtlasFallbackLandform = RealmLandform | "frontier";

export interface PlanetAtlasFallbackNode {
  readonly id: string;
  /** 1376×768 캔버스 기준 가로 위치 (0~100 %) */
  readonly xPct: number;
  /** 1376×768 캔버스 기준 세로 위치 (0~100 %) */
  readonly yPct: number;
  readonly landform: PlanetAtlasFallbackLandform;
}

export type PlanetAtlasFallbackPalette = Pick<
  PlanetPalette,
  | "oceanLight"
  | "oceanMid"
  | "oceanDark"
  | "landLight"
  | "landMid"
  | "landDark"
  | "accent"
> &
  Partial<Pick<PlanetPalette, "landStroke" | "ringStroke" | "cloudFill" | "accentSoft">>;

export interface PlanetAtlasFallbackSvgProps {
  readonly planetKey: PlanetKey;
  readonly palette: PlanetAtlasFallbackPalette;
  readonly nodes: readonly PlanetAtlasFallbackNode[];
  /** 선택: 리카호 정박 항구 위치가 주어지면 잔잔한 방파제 파문 표시 */
  readonly harbor?: {
    readonly xPct: number;
    readonly yPct: number;
  } | null;
  readonly className?: string;
}

const VIEW_W = 1376;
const VIEW_H = 768;

const COMPASS_CX = 144;
const COMPASS_CY = 626;
const COMPASS_R = 64;

const SECONDARY_RHUMB_CX = 1236;
const SECONDARY_RHUMB_CY = 144;

const RHUMB_ANGLES_16 = Array.from({ length: 16 }, (_, i) => i * 22.5);

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function createPrng(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/**
 * Catmull-Rom 스플라인을 닫힌 Cubic Bézier 패스로 변환하여
 * 손으로 그린 듯한 유기적 고지도 해안선 블롭을 생성합니다.
 */
function buildOrganicBlobPath(params: {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly segments: number;
  readonly irregularity: number;
  readonly seed: number;
  readonly rotationDeg?: number;
  readonly harmonics?: number;
}): string {
  const {
    cx,
    cy,
    rx,
    ry,
    segments,
    irregularity,
    seed,
    rotationDeg = 0,
    harmonics = 3,
  } = params;

  const rand = createPrng(seed);
  const phase1 = rand() * Math.PI * 2;
  const phase2 = rand() * Math.PI * 2;
  const phase3 = rand() * Math.PI * 2;
  const rotRad = (rotationDeg * Math.PI) / 180;
  const cosR = Math.cos(rotRad);
  const sinR = Math.sin(rotRad);

  const pts: Point[] = [];
  for (let i = 0; i < segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const harmonicWave =
      Math.sin(theta * harmonics + phase1) * 0.45 +
      Math.cos(theta * (harmonics + 2) + phase2) * 0.3 +
      Math.sin(theta * (harmonics + 4) + phase3) * 0.15;
    const jitter = (rand() - 0.5) * 0.45;
    const scale = 1 + (harmonicWave + jitter) * irregularity;

    const lx = Math.cos(theta) * rx * scale;
    const ly = Math.sin(theta) * ry * scale;

    const x = cx + lx * cosR - ly * sinR;
    const y = cy + lx * sinR + ly * cosR;
    pts.push({ x, y });
  }

  const n = pts.length;
  if (n < 3) return "";

  const tension = 0.22;
  let d = `M ${round1(pts[0]!.x)} ${round1(pts[0]!.y)}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n]!;
    const p1 = pts[i]!;
    const p2 = pts[(i + 1) % n]!;
    const p3 = pts[(i + 2) % n]!;

    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;

    d += ` C ${round1(cp1x)} ${round1(cp1y)}, ${round1(cp2x)} ${round1(cp2y)}, ${round1(p2.x)} ${round1(p2.y)}`;
  }
  return `${d} Z`;
}

/**
 * 16방위 나침반 장미의 양면 음영 처리된 방위 침(빛/그림자 분할 삼각형) 생성
 */
function buildCompassNeedlePairs(
  cx: number,
  cy: number,
  angles: readonly number[],
  outerR: number,
  baseHalfWidth: number,
): ReadonlyArray<{ readonly light: string; readonly dark: string; readonly angle: number }> {
  return angles.map((angle) => {
    const rad = ((angle - 90) * Math.PI) / 180;
    const leftRad = rad - Math.PI / 2;
    const rightRad = rad + Math.PI / 2;

    const tipX = cx + Math.cos(rad) * outerR;
    const tipY = cy + Math.sin(rad) * outerR;
    const leftX = cx + Math.cos(leftRad) * baseHalfWidth;
    const leftY = cy + Math.sin(leftRad) * baseHalfWidth;
    const rightX = cx + Math.cos(rightRad) * baseHalfWidth;
    const rightY = cy + Math.sin(rightRad) * baseHalfWidth;

    const light = `M ${round1(cx)} ${round1(cy)} L ${round1(leftX)} ${round1(leftY)} L ${round1(tipX)} ${round1(tipY)} Z`;
    const dark = `M ${round1(cx)} ${round1(cy)} L ${round1(tipX)} ${round1(tipY)} L ${round1(rightX)} ${round1(rightY)} Z`;

    return { light, dark, angle };
  });
}

/**
 * 고지도 산맥 미니어처 기호(작은 능선 쉐브론) 패스 생성
 */
function buildMountainRidgePaths(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  seed: number,
): readonly string[] {
  const rand = createPrng(seed ^ 0x9e3779b9);
  const paths: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rand() * Math.PI * 2;
    const dist = 0.14 + rand() * 0.36;
    const mx = cx + Math.cos(angle) * rx * dist;
    const my = cy + Math.sin(angle) * ry * dist;
    const w = 8 + rand() * 7;
    const h = 5 + rand() * 5;
    paths.push(
      `M ${round1(mx - w)} ${round1(my + h * 0.5)} Q ${round1(mx - w * 0.35)} ${round1(my - h * 0.3)} ${round1(mx)} ${round1(my - h)} Q ${round1(mx + w * 0.35)} ${round1(my - h * 0.25)} ${round1(mx + w)} ${round1(my + h * 0.5)}`,
    );
  }
  return paths;
}

interface ComputedLandmass {
  readonly id: string;
  readonly landform: PlanetAtlasFallbackLandform;
  readonly cx: number;
  readonly cy: number;
  readonly shallowPath: string;
  readonly outerWavePath: string;
  readonly outerWavePath2: string;
  readonly mainPath: string;
  readonly midContourPath: string;
  readonly innerContourPath: string;
  readonly goldOuterPath?: string;
  readonly goldInnerPath?: string;
  readonly islets: ReadonlyArray<{
    readonly mainPath: string;
    readonly wavePath: string;
    readonly innerPath: string;
  }>;
  readonly mountainRidges: readonly string[];
  readonly driftShards: readonly string[];
}

function computeLandmass(
  planetKey: PlanetKey,
  node: PlanetAtlasFallbackNode,
  scaleBoost: number,
): ComputedLandmass {
  const cx = (node.xPct / 100) * VIEW_W;
  const cy = (node.yPct / 100) * VIEW_H;
  const baseSeed = hashSeed(`${planetKey}:${node.id}:${node.landform}`);
  const rand = createPrng(baseSeed);
  const rotDeg = (rand() - 0.5) * 28;

  if (node.landform === "archipelago") {
    const mainRx = 62 * scaleBoost;
    const mainRy = 46 * scaleBoost;
    const mainPath = buildOrganicBlobPath({
      cx: cx - 10,
      cy: cy - 6,
      rx: mainRx,
      ry: mainRy,
      segments: 14,
      irregularity: 0.24,
      seed: baseSeed,
      rotationDeg: rotDeg,
    });
    const shallowPath = buildOrganicBlobPath({
      cx,
      cy,
      rx: 126 * scaleBoost,
      ry: 92 * scaleBoost,
      segments: 16,
      irregularity: 0.18,
      seed: baseSeed + 11,
      rotationDeg: rotDeg,
    });
    const outerWavePath = buildOrganicBlobPath({
      cx,
      cy,
      rx: 138 * scaleBoost,
      ry: 102 * scaleBoost,
      segments: 16,
      irregularity: 0.16,
      seed: baseSeed + 11,
      rotationDeg: rotDeg,
    });
    const outerWavePath2 = buildOrganicBlobPath({
      cx: cx - 10,
      cy: cy - 6,
      rx: mainRx + 11,
      ry: mainRy + 9,
      segments: 14,
      irregularity: 0.22,
      seed: baseSeed,
      rotationDeg: rotDeg,
    });
    const midContourPath = buildOrganicBlobPath({
      cx: cx - 10,
      cy: cy - 6,
      rx: mainRx * 0.64,
      ry: mainRy * 0.62,
      segments: 12,
      irregularity: 0.18,
      seed: baseSeed + 3,
      rotationDeg: rotDeg,
    });
    const innerContourPath = buildOrganicBlobPath({
      cx: cx - 10,
      cy: cy - 6,
      rx: mainRx * 0.34,
      ry: mainRy * 0.32,
      segments: 10,
      irregularity: 0.15,
      seed: baseSeed + 5,
      rotationDeg: rotDeg,
    });

    const satelliteSpecs = [
      { dx: 74, dy: -26, rx: 38, ry: 27 },
      { dx: -68, dy: 34, rx: 34, ry: 25 },
      { dx: 48, dy: 44, rx: 30, ry: 22 },
      { dx: -44, dy: -52, rx: 24, ry: 18 },
      { dx: 8, dy: 62, rx: 18, ry: 14 },
    ];

    const islets = satelliteSpecs.map((spec, idx) => {
      const ix = cx + spec.dx * scaleBoost + (rand() - 0.5) * 14;
      const iy = cy + spec.dy * scaleBoost + (rand() - 0.5) * 12;
      const sSeed = baseSeed + 41 + idx * 17;
      return {
        mainPath: buildOrganicBlobPath({
          cx: ix,
          cy: iy,
          rx: spec.rx * scaleBoost,
          ry: spec.ry * scaleBoost,
          segments: 12,
          irregularity: 0.24,
          seed: sSeed,
          rotationDeg: rotDeg + idx * 24,
        }),
        wavePath: buildOrganicBlobPath({
          cx: ix,
          cy: iy,
          rx: (spec.rx + 8) * scaleBoost,
          ry: (spec.ry + 7) * scaleBoost,
          segments: 12,
          irregularity: 0.2,
          seed: sSeed,
          rotationDeg: rotDeg + idx * 24,
        }),
        innerPath: buildOrganicBlobPath({
          cx: ix,
          cy: iy,
          rx: spec.rx * 0.56 * scaleBoost,
          ry: spec.ry * 0.54 * scaleBoost,
          segments: 10,
          irregularity: 0.16,
          seed: sSeed + 2,
          rotationDeg: rotDeg + idx * 24,
        }),
      };
    });

    return {
      id: node.id,
      landform: node.landform,
      cx,
      cy,
      shallowPath,
      outerWavePath,
      outerWavePath2,
      mainPath,
      midContourPath,
      innerContourPath,
      islets,
      mountainRidges: buildMountainRidgePaths(cx - 10, cy - 6, mainRx, mainRy, 3, baseSeed),
      driftShards: [],
    };
  }

  const dimensionsByLandform: Record<
    Exclude<PlanetAtlasFallbackLandform, "archipelago">,
    {
      readonly rx: number;
      readonly ry: number;
      readonly segments: number;
      readonly irregularity: number;
      readonly ridges: number;
      readonly isletCount: number;
    }
  > = {
    continent: { rx: 146, ry: 104, segments: 20, irregularity: 0.23, ridges: 7, isletCount: 2 },
    peninsula: { rx: 128, ry: 72, segments: 18, irregularity: 0.24, ridges: 4, isletCount: 1 },
    island: { rx: 78, ry: 60, segments: 16, irregularity: 0.2, ridges: 3, isletCount: 1 },
    highland: { rx: 126, ry: 90, segments: 18, irregularity: 0.22, ridges: 8, isletCount: 1 },
    newworld: { rx: 138, ry: 98, segments: 20, irregularity: 0.21, ridges: 6, isletCount: 2 },
    frontier: { rx: 138, ry: 98, segments: 20, irregularity: 0.21, ridges: 6, isletCount: 2 },
    polar: { rx: 154, ry: 82, segments: 18, irregularity: 0.25, ridges: 5, isletCount: 0 },
  };

  const dims = dimensionsByLandform[node.landform];
  const rx = dims.rx * scaleBoost;
  const ry = dims.ry * scaleBoost;

  const mainPath = buildOrganicBlobPath({
    cx,
    cy,
    rx,
    ry,
    segments: dims.segments,
    irregularity: dims.irregularity,
    seed: baseSeed,
    rotationDeg: rotDeg,
  });

  const shallowPath = buildOrganicBlobPath({
    cx,
    cy,
    rx: rx + 18,
    ry: ry + 15,
    segments: dims.segments,
    irregularity: dims.irregularity * 0.85,
    seed: baseSeed,
    rotationDeg: rotDeg,
  });

  const outerWavePath = buildOrganicBlobPath({
    cx,
    cy,
    rx: rx + 11,
    ry: ry + 9,
    segments: dims.segments,
    irregularity: dims.irregularity * 0.9,
    seed: baseSeed,
    rotationDeg: rotDeg,
  });

  const outerWavePath2 = buildOrganicBlobPath({
    cx,
    cy,
    rx: rx + 23,
    ry: ry + 19,
    segments: dims.segments,
    irregularity: dims.irregularity * 0.8,
    seed: baseSeed,
    rotationDeg: rotDeg,
  });

  const midContourPath = buildOrganicBlobPath({
    cx: cx - rx * 0.04,
    cy: cy - ry * 0.04,
    rx: rx * 0.68,
    ry: ry * 0.66,
    segments: Math.max(12, dims.segments - 2),
    irregularity: dims.irregularity * 0.78,
    seed: baseSeed + 7,
    rotationDeg: rotDeg,
  });

  const innerContourPath = buildOrganicBlobPath({
    cx: cx - rx * 0.06,
    cy: cy - ry * 0.06,
    rx: rx * 0.4,
    ry: ry * 0.38,
    segments: 12,
    irregularity: dims.irregularity * 0.7,
    seed: baseSeed + 13,
    rotationDeg: rotDeg,
  });

  const isFrontier = node.landform === "newworld" || node.landform === "frontier";
  const goldOuterPath = isFrontier
    ? buildOrganicBlobPath({
        cx,
        cy,
        rx: rx + 6,
        ry: ry + 5,
        segments: dims.segments,
        irregularity: dims.irregularity * 0.94,
        seed: baseSeed,
        rotationDeg: rotDeg,
      })
    : undefined;
  const goldInnerPath = isFrontier
    ? buildOrganicBlobPath({
        cx,
        cy,
        rx: rx * 0.88,
        ry: ry * 0.86,
        segments: dims.segments,
        irregularity: dims.irregularity * 0.92,
        seed: baseSeed,
        rotationDeg: rotDeg,
      })
    : undefined;

  const islets = Array.from({ length: dims.isletCount }, (_, idx) => {
    const a = rand() * Math.PI * 2;
    const distX = rx + 26 + rand() * 24;
    const distY = ry + 20 + rand() * 18;
    const ix = cx + Math.cos(a) * distX;
    const iy = cy + Math.sin(a) * distY;
    const irx = (14 + rand() * 10) * scaleBoost;
    const iry = (10 + rand() * 8) * scaleBoost;
    const sSeed = baseSeed + 91 + idx * 19;
    return {
      mainPath: buildOrganicBlobPath({
        cx: ix,
        cy: iy,
        rx: irx,
        ry: iry,
        segments: 10,
        irregularity: 0.22,
        seed: sSeed,
      }),
      wavePath: buildOrganicBlobPath({
        cx: ix,
        cy: iy,
        rx: irx + 6,
        ry: iry + 5,
        segments: 10,
        irregularity: 0.18,
        seed: sSeed,
      }),
      innerPath: buildOrganicBlobPath({
        cx: ix,
        cy: iy,
        rx: irx * 0.5,
        ry: iry * 0.48,
        segments: 8,
        irregularity: 0.15,
        seed: sSeed + 3,
      }),
    };
  });

  const driftShards =
    node.landform === "polar"
      ? Array.from({ length: 5 }, (_, idx) => {
          const a = (idx / 5) * Math.PI * 2 + rand() * 0.6;
          const sx = cx + Math.cos(a) * (rx + 22 + rand() * 28);
          const sy = cy + Math.sin(a) * (ry + 16 + rand() * 20);
          return buildOrganicBlobPath({
            cx: sx,
            cy: sy,
            rx: 14 + rand() * 12,
            ry: 7 + rand() * 6,
            segments: 7,
            irregularity: 0.3,
            seed: baseSeed + 150 + idx * 13,
            rotationDeg: rand() * 180,
          });
        })
      : [];

  return {
    id: node.id,
    landform: node.landform,
    cx,
    cy,
    shallowPath,
    outerWavePath,
    outerWavePath2,
    mainPath,
    midContourPath,
    innerContourPath,
    goldOuterPath,
    goldInnerPath,
    islets,
    mountainRidges: buildMountainRidgePaths(cx, cy, rx, ry, dims.ridges, baseSeed),
    driftShards,
  };
}

/**
 * 6대 길드 행성 16:9 회화풍 고지도(1376×768) SVG 폴백 배경 렌더러.
 * 실제 고지도 이미지(`planet-map-*.jpg`)가 로딩 중이거나 로드 실패 시에도
 * 천문 판타지·대항해 고지도 톤의 해역·경위선·16방위 나침반 장미·7대 지형 등급 육지를 렌더링합니다.
 */
export function PlanetAtlasFallbackSvg({
  planetKey,
  palette,
  nodes,
  harbor,
  className = "",
}: PlanetAtlasFallbackSvgProps) {
  const rawUid = useId();
  const uid = rawUid.replace(/[^a-zA-Z0-9_-]/g, "");

  const ringStroke = palette.ringStroke ?? "#c9a252";
  const landStroke = palette.landStroke ?? "#f0e3c6";
  const cloudFill = palette.cloudFill ?? "#e8dec8";

  const landmasses = useMemo(() => {
    const scaleBoost = nodes.length === 1 ? 1.34 : nodes.length === 2 ? 1.08 : 0.96;
    return nodes.map((node) => computeLandmass(planetKey, node, scaleBoost));
  }, [planetKey, nodes]);

  const compassCardinals = useMemo(
    () => buildCompassNeedlePairs(COMPASS_CX, COMPASS_CY, [0, 90, 180, 270], COMPASS_R, 9.5),
    [],
  );
  const compassIntercardinals = useMemo(
    () => buildCompassNeedlePairs(COMPASS_CX, COMPASS_CY, [45, 135, 225, 315], COMPASS_R * 0.74, 6.8),
    [],
  );
  const compassTertiary = useMemo(
    () =>
      buildCompassNeedlePairs(
        COMPASS_CX,
        COMPASS_CY,
        [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5],
        COMPASS_R * 0.52,
        4.2,
      ),
    [],
  );

  // 고지도 경위선 (완만하게 휘어진 위선·경선)
  const latitudeCurves = useMemo(() => {
    const rows = [118, 226, 334, 442, 550, 658];
    return rows.map((y) => {
      const bow = ((y - VIEW_H / 2) / (VIEW_H / 2)) * 26;
      return `M 16 ${y} Q ${VIEW_W / 2} ${round1(y + bow)} ${VIEW_W - 16} ${y}`;
    });
  }, []);

  const longitudeCurves = useMemo(() => {
    const cols = [128, 252, 376, 500, 624, 752, 876, 1000, 1124, 1248];
    return cols.map((x) => {
      const bow = ((x - VIEW_W / 2) / (VIEW_W / 2)) * 34;
      return `M ${x} 16 Q ${round1(x + bow)} ${VIEW_H / 2} ${x} ${VIEW_H - 16}`;
    });
  }, []);

  // 외곽 고지도 프레임 눈금
  const topBottomTicks = useMemo(
    () => Array.from({ length: 34 }, (_, i) => 28 + i * 39.5),
    [],
  );
  const leftRightTicks = useMemo(
    () => Array.from({ length: 19 }, (_, i) => 28 + i * 39.5),
    [],
  );

  const harborPoint = harbor
    ? { x: (harbor.xPct / 100) * VIEW_W, y: (harbor.yPct / 100) * VIEW_H }
    : null;

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className={`block h-full w-full select-none ${className}`.trim()}
    >
      <defs>
        {/* 해양 방사형 그라데이션 */}
        <radialGradient id={`${uid}-ocean`} cx="50%" cy="46%" r="68%">
          <stop offset="0%" stopColor={palette.oceanLight} />
          <stop offset="56%" stopColor={palette.oceanMid} />
          <stop offset="100%" stopColor={palette.oceanDark} />
        </radialGradient>

        {/* 양피지 햇살 워시 */}
        <radialGradient id={`${uid}-vellum-wash`} cx="36%" cy="30%" r="58%">
          <stop offset="0%" stopColor="#f5e6c4" stopOpacity="0.16" />
          <stop offset="55%" stopColor="#d9be8b" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#140e09" stopOpacity="0" />
        </radialGradient>

        {/* 육지 회화풍 그라데이션 */}
        <linearGradient id={`${uid}-land`} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={palette.landLight} />
          <stop offset="54%" stopColor={palette.landMid} />
          <stop offset="100%" stopColor={palette.landDark} />
        </linearGradient>

        {/* 고원 상단 등고선 그라데이션 */}
        <linearGradient id={`${uid}-highland`} x1="20%" y1="5%" x2="80%" y2="95%">
          <stop offset="0%" stopColor={palette.landLight} />
          <stop offset="100%" stopColor={palette.landMid} />
        </linearGradient>

        {/* 극지 빙하 그라데이션 */}
        <linearGradient id={`${uid}-polar`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f1f5f7" />
          <stop offset="52%" stopColor={palette.landLight} />
          <stop offset="100%" stopColor={palette.landMid} />
        </linearGradient>

        {/* 신대륙·나침반 앤티크 금박 그라데이션 */}
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f6de9d" />
          <stop offset="48%" stopColor="#d1a04e" />
          <stop offset="100%" stopColor="#8b6123" />
        </linearGradient>

        {/* 외곽 비네팅 */}
        <radialGradient id={`${uid}-vignette`} cx="50%" cy="50%" r="72%">
          <stop offset="62%" stopColor="#120c08" stopOpacity="0" />
          <stop offset="100%" stopColor="#0f0a06" stopOpacity="0.54" />
        </radialGradient>

        {/* 대항해 고지도 수면 잔물결 동판화 패턴 */}
        <pattern
          id={`${uid}-sea-engraving`}
          width="48"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 2 10 Q 8 7 14 10 T 26 10 M 24 20 Q 30 17 36 20 T 48 20"
            fill="none"
            stroke="#f2e4c4"
            strokeWidth="0.7"
            strokeOpacity="0.075"
            strokeLinecap="round"
          />
        </pattern>

        {/* 양피지 미세 섬유 텍스처 필터 */}
        <filter id={`${uid}-parchment-grain`} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.65"
            numOctaves="3"
            seed="17"
            result="noise"
          />
          <feColorMatrix
            type="matrix"
            values="0.9 0 0 0 0.08  0 0.82 0 0 0.05  0 0 0.65 0 0.02  0 0 0 0.085 0"
          />
        </filter>

        {/* 대륙 입체 해안 그림자 */}
        <filter id={`${uid}-land-shadow`} x="-15%" y="-15%" width="130%" height="130%">
          <feDropShadow
            dx="3"
            dy="6"
            stdDeviation="6"
            floodColor="#0c0805"
            floodOpacity="0.46"
          />
        </filter>
      </defs>

      {/* 1. 고유 해양 배경 + 양피지 수면 텍스처 */}
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-ocean)`} />
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-vellum-wash)`} />
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-sea-engraving)`} />

      {/* 2. 고지도 경위선 (Graticule) */}
      <g fill="none" stroke={ringStroke} strokeOpacity="0.16" strokeWidth="0.9">
        {latitudeCurves.map((d, idx) => (
          <path
            key={`lat-${idx}`}
            d={d}
            strokeDasharray={idx === 2 || idx === 3 ? undefined : "5 6"}
          />
        ))}
        {longitudeCurves.map((d, idx) => (
          <path key={`lon-${idx}`} d={d} strokeDasharray="4 7" />
        ))}
      </g>

      {/* 3. 포르톨라노 16방위 항해선 (Rhumb Lines) */}
      <g fill="none" stroke={ringStroke} strokeOpacity="0.14" strokeWidth="0.75">
        {RHUMB_ANGLES_16.map((angle) => {
          const rad = ((angle - 90) * Math.PI) / 180;
          const x2 = COMPASS_CX + Math.cos(rad) * 1650;
          const y2 = COMPASS_CY + Math.sin(rad) * 1650;
          return (
            <line
              key={`rhumb-main-${angle}`}
              x1={COMPASS_CX}
              y1={COMPASS_CY}
              x2={round1(x2)}
              y2={round1(y2)}
              strokeOpacity={angle % 90 === 0 ? 0.22 : angle % 45 === 0 ? 0.16 : 0.1}
            />
          );
        })}
        {RHUMB_ANGLES_16.filter((_, i) => i % 2 === 0).map((angle) => {
          const rad = ((angle - 90) * Math.PI) / 180;
          const x2 = SECONDARY_RHUMB_CX + Math.cos(rad) * 1400;
          const y2 = SECONDARY_RHUMB_CY + Math.sin(rad) * 1400;
          return (
            <line
              key={`rhumb-sec-${angle}`}
              x1={SECONDARY_RHUMB_CX}
              y1={SECONDARY_RHUMB_CY}
              x2={round1(x2)}
              y2={round1(y2)}
              strokeOpacity="0.09"
              strokeDasharray="6 8"
            />
          );
        })}
      </g>

      {/* 보조 우상단 천문 교차 링 */}
      <g opacity="0.28" fill="none" stroke={ringStroke}>
        <circle cx={SECONDARY_RHUMB_CX} cy={SECONDARY_RHUMB_CY} r="32" strokeWidth="1" />
        <circle
          cx={SECONDARY_RHUMB_CX}
          cy={SECONDARY_RHUMB_CY}
          r="46"
          strokeWidth="0.75"
          strokeDasharray="3 5"
        />
        <circle cx={SECONDARY_RHUMB_CX} cy={SECONDARY_RHUMB_CY} r="3.5" fill={ringStroke} />
      </g>

      {/* 4. 7대 지형 등급별 회화풍 육지 · 등고선 · 부속 도서 · 신대륙 금박 테두리 */}
      <g>
        {landmasses.map((land) => {
          const isPolar = land.landform === "polar";
          const isHighland = land.landform === "highland";
          const isIsland = land.landform === "island";
          const isFrontier = land.landform === "newworld" || land.landform === "frontier";
          const mainFill = isPolar ? `url(#${uid}-polar)` : `url(#${uid}-land)`;

          return (
            <g key={land.id}>
              {/* 연안 얕은 바다 셸프 */}
              <path
                d={land.shallowPath}
                fill={palette.accent}
                fillOpacity={isPolar ? 0.14 : 0.1}
              />

              {/* 손으로 그린 외곽 해안 파도선 */}
              <path
                d={land.outerWavePath}
                fill="none"
                stroke={landStroke}
                strokeWidth="1.2"
                strokeOpacity="0.34"
                strokeDasharray="9 6"
              />
              <path
                d={land.outerWavePath2}
                fill="none"
                stroke={landStroke}
                strokeWidth={isIsland ? "1.1" : "0.85"}
                strokeOpacity={isIsland ? "0.3" : "0.18"}
                strokeDasharray={isIsland ? "6 5" : "4 9"}
              />

              {/* 신대륙 외곽 금박 광휘 테두리 */}
              {isFrontier && land.goldOuterPath ? (
                <path
                  d={land.goldOuterPath}
                  fill="none"
                  stroke={`url(#${uid}-gold)`}
                  strokeWidth="2.8"
                  strokeOpacity="0.86"
                />
              ) : null}

              {/* 메인 육지 실루엣 */}
              <path
                d={land.mainPath}
                fill={mainFill}
                stroke={isFrontier ? `url(#${uid}-gold)` : palette.landDark}
                strokeWidth={isFrontier ? "2.4" : "2.1"}
                filter={`url(#${uid}-land-shadow)`}
              />

              {/* 내측 해안 하이라이트 선 */}
              <path
                d={land.mainPath}
                fill="none"
                stroke={landStroke}
                strokeWidth="1"
                strokeOpacity="0.52"
              />

              {/* 신대륙 이중 금박 내측 장식 테두리 */}
              {isFrontier && land.goldInnerPath ? (
                <path
                  d={land.goldInnerPath}
                  fill="none"
                  stroke={`url(#${uid}-gold)`}
                  strokeWidth="1.35"
                  strokeOpacity="0.72"
                  strokeDasharray="10 4 2 4"
                />
              ) : null}

              {/* 중간 등고선 단차 (고원은 2단 계단식 강조) */}
              <path
                d={land.midContourPath}
                fill={isHighland ? `url(#${uid}-highland)` : palette.landLight}
                fillOpacity={isHighland ? 0.56 : 0.34}
                stroke={palette.landDark}
                strokeWidth={isHighland ? "1.45" : "1"}
                strokeOpacity={isHighland ? 0.52 : 0.3}
              />

              {/* 정상부 등고선 크레스트 */}
              <path
                d={land.innerContourPath}
                fill={isPolar ? "#f8fafc" : palette.landLight}
                fillOpacity={isHighland ? 0.68 : 0.42}
                stroke={isFrontier ? `url(#${uid}-gold)` : palette.landDark}
                strokeWidth={isHighland ? "1.3" : "0.85"}
                strokeOpacity={isHighland ? 0.54 : 0.28}
              />

              {/* 고원 안개 띠 */}
              {isHighland ? (
                <ellipse
                  cx={round1(land.cx + 24)}
                  cy={round1(land.cy - 22)}
                  rx="44"
                  ry="11"
                  fill={cloudFill}
                  fillOpacity="0.22"
                />
              ) : null}

              {/* 회화풍 산맥 능선 쉐브론 */}
              <g
                fill="none"
                stroke={palette.landDark}
                strokeWidth="1.25"
                strokeOpacity={isHighland ? 0.54 : 0.36}
                strokeLinecap="round"
              >
                {land.mountainRidges.map((ridgeD, idx) => (
                  <path key={`${land.id}-ridge-${idx}`} d={ridgeD} />
                ))}
              </g>

              {/* 군도 및 부속 도서 */}
              {land.islets.map((islet, idx) => (
                <g key={`${land.id}-islet-${idx}`}>
                  <path
                    d={islet.wavePath}
                    fill="none"
                    stroke={landStroke}
                    strokeWidth="0.9"
                    strokeOpacity="0.28"
                    strokeDasharray="5 4"
                  />
                  <path
                    d={islet.mainPath}
                    fill={mainFill}
                    stroke={palette.landDark}
                    strokeWidth="1.5"
                    filter={`url(#${uid}-land-shadow)`}
                  />
                  <path
                    d={islet.innerPath}
                    fill={palette.landLight}
                    fillOpacity="0.4"
                    stroke={palette.landDark}
                    strokeWidth="0.7"
                    strokeOpacity="0.25"
                  />
                </g>
              ))}

              {/* 극지 유빙 조각 */}
              {land.driftShards.map((shardD, idx) => (
                <path
                  key={`${land.id}-shard-${idx}`}
                  d={shardD}
                  fill="#eef5f7"
                  fillOpacity="0.58"
                  stroke={landStroke}
                  strokeWidth="0.9"
                  strokeOpacity="0.5"
                />
              ))}
            </g>
          );
        })}
      </g>

      {/* 5. 리카호 정박 항구 방파제 파문 (선택 전달 시) */}
      {harborPoint ? (
        <g opacity="0.42" fill="none" stroke={ringStroke}>
          <circle cx={round1(harborPoint.x)} cy={round1(harborPoint.y)} r="24" strokeWidth="1" strokeDasharray="4 4" />
          <circle cx={round1(harborPoint.x)} cy={round1(harborPoint.y)} r="13" strokeWidth="1.2" />
        </g>
      ) : null}

      {/* 6. 16방위 앤티크 황동 나침반 장미 (Compass Rose · 텍스트 배제) */}
      <g opacity="0.78">
        <circle
          cx={COMPASS_CX}
          cy={COMPASS_CY}
          r={COMPASS_R + 12}
          fill="#140e09"
          fillOpacity="0.22"
          stroke={`url(#${uid}-gold)`}
          strokeWidth="1.2"
          strokeOpacity="0.55"
        />
        <circle
          cx={COMPASS_CX}
          cy={COMPASS_CY}
          r={COMPASS_R + 5}
          fill="none"
          stroke={ringStroke}
          strokeWidth="0.8"
          strokeDasharray="2 4"
          strokeOpacity="0.62"
        />
        <circle
          cx={COMPASS_CX}
          cy={COMPASS_CY}
          r={COMPASS_R * 0.38}
          fill="none"
          stroke={ringStroke}
          strokeWidth="0.9"
          strokeOpacity="0.55"
        />

        {/* 8개 3차 침 */}
        {compassTertiary.map((needle) => (
          <g key={`c3-${needle.angle}`}>
            <path d={needle.light} fill="#d8b46d" fillOpacity="0.62" />
            <path d={needle.dark} fill="#6c4b1b" fillOpacity="0.68" />
          </g>
        ))}

        {/* 4개 간방위 침 */}
        {compassIntercardinals.map((needle) => (
          <g key={`c2-${needle.angle}`}>
            <path d={needle.light} fill="#ebd08c" fillOpacity="0.78" />
            <path d={needle.dark} fill="#7d5620" fillOpacity="0.82" />
          </g>
        ))}

        {/* 4개 주방위 침 */}
        {compassCardinals.map((needle) => (
          <g key={`c1-${needle.angle}`}>
            <path
              d={needle.light}
              fill="#f6e0a4"
              stroke="#5b3d14"
              strokeWidth="0.5"
            />
            <path
              d={needle.dark}
              fill="#926627"
              stroke="#4a3110"
              strokeWidth="0.5"
            />
          </g>
        ))}

        {/* 북방 백합 장식 창끝 (텍스트 없는 기하 심볼) */}
        <path
          d={`M ${COMPASS_CX} ${COMPASS_CY - COMPASS_R - 14} L ${COMPASS_CX - 5.5} ${COMPASS_CY - COMPASS_R - 2} L ${COMPASS_CX} ${COMPASS_CY - COMPASS_R - 5} L ${COMPASS_CX + 5.5} ${COMPASS_CY - COMPASS_R - 2} Z`}
          fill={`url(#${uid}-gold)`}
          stroke="#4c3210"
          strokeWidth="0.6"
        />

        {/* 중앙 황동 리벳 */}
        <circle
          cx={COMPASS_CX}
          cy={COMPASS_CY}
          r="6.5"
          fill={`url(#${uid}-gold)`}
          stroke="#4a3110"
          strokeWidth="1"
        />
        <circle cx={COMPASS_CX} cy={COMPASS_CY} r="2.2" fill="#2b1c0b" />
      </g>

      {/* 7. 고지도 외곽 이중 황동 눈금 프레임 */}
      <g fill="none" stroke={ringStroke} strokeOpacity="0.34">
        <rect x="14" y="14" width={VIEW_W - 28} height={VIEW_H - 28} strokeWidth="1.4" />
        <rect x="22" y="22" width={VIEW_W - 44} height={VIEW_H - 44} strokeWidth="0.85" />
        {topBottomTicks.map((x, idx) => (
          <g key={`tb-${idx}`}>
            <line x1={round1(x)} y1="14" x2={round1(x)} y2={idx % 2 === 0 ? "22" : "19"} strokeWidth="0.85" />
            <line
              x1={round1(x)}
              y1={VIEW_H - 14}
              x2={round1(x)}
              y2={idx % 2 === 0 ? VIEW_H - 22 : VIEW_H - 19}
              strokeWidth="0.85"
            />
          </g>
        ))}
        {leftRightTicks.map((y, idx) => (
          <g key={`lr-${idx}`}>
            <line x1="14" y1={round1(y)} x2={idx % 2 === 0 ? "22" : "19"} y2={round1(y)} strokeWidth="0.85" />
            <line
              x1={VIEW_W - 14}
              y1={round1(y)}
              x2={idx % 2 === 0 ? VIEW_W - 22 : VIEW_W - 19}
              y2={round1(y)}
              strokeWidth="0.85"
            />
          </g>
        ))}
      </g>

      {/* 8. 양피지 섬유 노이즈 & 외곽 비네팅 */}
      <rect
        width={VIEW_W}
        height={VIEW_H}
        filter={`url(#${uid}-parchment-grain)`}
        style={{ mixBlendMode: "soft-light" }}
        opacity="0.72"
      />
      <rect width={VIEW_W} height={VIEW_H} fill={`url(#${uid}-vignette)`} />
    </svg>
  );
}

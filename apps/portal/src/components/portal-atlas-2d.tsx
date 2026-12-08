"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Anchor,
  Footprints,
  Map as MapIcon,
  Moon,
  Mountain,
  Route,
  Snowflake,
  Sparkles,
  Waypoints,
} from "lucide-react";
import {
  getCharactersByRealm,
  type StoryRealmKey,
} from "@compazplay/registry";
import { CompassLogo } from "@/components/compass-logo";
import {
  EXPLORER_REALMS,
  REALM_LANDFORM_BY_KEY,
  REALM_REGION_BY_KEY,
  getRealmLandform,
  type RealmKey,
  type RealmLandform,
  type RealmRegionId,
  type WorldRealmState,
} from "@/lib/explorer-world";
import {
  HUB_GEO,
  REALM_GEO_SPECS,
  WORLD_SEA_GEO_LABELS,
  buildGeoFractalRing,
  buildGreatCirclePoints,
  buildRobinsonOutlinePath,
  buildRobinsonPolygonPath,
  buildRobinsonPolylinePath,
  projectRobinson,
  type GeoPoint,
} from "@/lib/globe-projection";
import type { EffectiveRealmManifest } from "@/lib/realm-control";

export interface PortalAtlas2DProps {
  realmStates: WorldRealmState[];
  realmConfigByKey: Map<string, EffectiveRealmManifest["realms"][number]>;
  selectedRealmKey: RealmKey;
  selectedRegion: RealmRegionId;
  mapZoom: number;
  mapPan: { x: number; y: number };
  isPanning: boolean;
  hasDraggedRef: React.MutableRefObject<{ moved: boolean }>;
  onSelectRealm: (key: RealmKey) => void;
  onOpenAstrolabe: () => void;
  onOpenShelter: () => void;
}

const CANVAS_W = 1000;
const CANVAS_H = 562;

/** Concise subject tags (<=10 chars) for Line 2 of the Official Continent Plaque */
const REALM_TECH_TAGS: Record<RealmKey, string> = {
  git: "Git · 버전관리",
  network: "네트워크 · 패킷",
  linux: "리눅스 · 쉘",
  crypto: "웹 보안 · 암호",
  virtualization: "가상화 · VM",
  docker: "Docker · 컨테이너",
  kubernetes: "Kubernetes",
  cloud: "클라우드 · IaC",
  hyperia: "HTML·CSS·JS",
  componenta: "React · 상태관리",
  sweng: "SW 공학 · UML",
  cicd: "CI/CD · 자동화",
  serva: "서버 · REST API",
  data: "데이터 분석",
  ml: "머신러닝",
  agent: "LangGraph · AI",
};

/**
 * Per-realm plaque offsets (in % of 1000x562 stage) to guarantee zero overlap at 1.0x zoom
 * while keeping each plaque anchored clearly to its Robinson landmass.
 */
const REALM_LABEL_OFFSET: Record<RealmKey, { dx: number; dy: number }> = {
  git: { dx: 0, dy: 0.4 },
  network: { dx: 0, dy: 0.6 },
  linux: { dx: -0.6, dy: 0.6 },
  crypto: { dx: 1.0, dy: 0.8 },
  hyperia: { dx: -0.8, dy: 2.6 },
  componenta: { dx: 1.8, dy: -3.2 },
  serva: { dx: -1.6, dy: -0.6 },
  sweng: { dx: -0.4, dy: -0.8 },
  data: { dx: 2.4, dy: 1.6 },
  ml: { dx: 0.4, dy: 0.2 },
  agent: { dx: -1.4, dy: 1.4 },
  virtualization: { dx: -0.4, dy: -1.4 },
  docker: { dx: 0.4, dy: 2.2 },
  cicd: { dx: 1.2, dy: 0.5 },
  kubernetes: { dx: 1.8, dy: 0.8 },
  cloud: { dx: -1.6, dy: -1.4 },
};

const NEARFIELD_RING_BADGES = [
  { id: "compass", label: "나침반 광장", dx: -6.4, dy: -4.6 },
  { id: "beacon", label: "봉화 등대 언덕", dx: 6.4, dy: -4.6 },
  { id: "workshop", label: "장인의 공방 터", dx: -7.4, dy: 5.6 },
  { id: "harbor", label: "여명 출항 부두", dx: 7.4, dy: 5.6 },
  { id: "pythonia", label: "피토니아 공방 (Python)", dx: 0, dy: 9.6 },
] as const;

/** Extra deterministic surrounding islets for archipelagos so every archipelago displays >=3 islets */
const ARCHIPELAGO_EXTRA_ISLETS: Partial<Record<RealmKey, GeoPoint[][]>> = {
  componenta: [
    buildGeoFractalRing(
      [
        [74, 48],
        [80, 50],
        [81, 44],
        [75, 43],
      ],
      421,
      1,
      0.16
    ),
    buildGeoFractalRing(
      [
        [44, 57],
        [52, 60],
        [55, 55],
        [46, 53],
      ],
      422,
      1,
      0.16
    ),
    buildGeoFractalRing(
      [
        [66, 33],
        [73, 34],
        [74, 29],
        [67, 28],
      ],
      423,
      1,
      0.16
    ),
  ],
  sweng: [
    buildGeoFractalRing(
      [
        [-84, 55],
        [-74, 57],
        [-72, 51],
        [-82, 50],
      ],
      221,
      1,
      0.16
    ),
    buildGeoFractalRing(
      [
        [-60, 24],
        [-52, 26],
        [-51, 20],
        [-59, 19],
      ],
      222,
      1,
      0.16
    ),
  ],
  kubernetes: [
    buildGeoFractalRing(
      [
        [-174, -40],
        [-164, -39],
        [-163, -45],
        [-173, -46],
      ],
      321,
      1,
      0.16
    ),
    buildGeoFractalRing(
      [
        [-144, -12],
        [-136, -10],
        [-135, -16],
        [-143, -17],
      ],
      322,
      1,
      0.16
    ),
  ],
};

/** Scales a geographic polygon ring around a center point in (lon, lat) space. */
function scaleGeoRing(ring: GeoPoint[], center: GeoPoint, factor: number): GeoPoint[] {
  return ring.map((p) => ({
    lon: Math.max(-179, Math.min(179, center.lon + (p.lon - center.lon) * factor)),
    lat: Math.max(-87, Math.min(87, center.lat + (p.lat - center.lat) * factor)),
  }));
}

/**
 * Projects a geographic polyline onto the 1000x562 Robinson canvas while splitting
 * segments that cross the +-180 antimeridian so routes never slash horizontally across the map.
 */
function buildSafeRobinsonPolylinePath(points: GeoPoint[]): string {
  if (points.length < 2) return "";
  const segments: string[] = [];
  let current: string[] = [];

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (i > 0 && Math.abs(p.lon - points[i - 1].lon) > 150) {
      if (current.length >= 2) {
        segments.push("M " + current.join(" L "));
      }
      current = [];
    }
    const pt = projectRobinson(p.lon, p.lat);
    current.push(`${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  if (current.length >= 2) {
    segments.push("M " + current.join(" L "));
  }
  return segments.join(" ");
}

/** 2D 고지도(1000x562 Robinson)에서 대륙 중심의 퍼센트(0~100) 좌표 반환 */
export function getAtlasRealmPct(key: RealmKey): { x: number; y: number } {
  const spec = REALM_GEO_SPECS[key];
  const pt = projectRobinson(spec.center.lon, spec.center.lat);
  return {
    x: Number(((pt.x / CANVAS_W) * 100).toFixed(2)),
    y: Number(((pt.y / CANVAS_H) * 100).toFixed(2)),
  };
}

/** 5대 해역 필터 선택 시 2D 고지도 포커스 좌표(0~100) 및 추천 줌 반환 */
export function getAtlasRegionFocus(regionId: RealmRegionId): {
  x: number;
  y: number;
  zoom: number;
} {
  switch (regionId) {
    case "all":
      return { x: 50, y: 50, zoom: 1 };
    case "secura":
      return { x: 49.6, y: 70.6, zoom: 1.45 };
    case "hexaris":
      return { x: 21.2, y: 62.0, zoom: 1.44 };
    case "asciia":
      return { x: 56.2, y: 27.8, zoom: 1.48 };
    case "boolia":
      return { x: 27.6, y: 39.5, zoom: 1.45 };
    case "langlia":
      return { x: 78.2, y: 50.5, zoom: 1.45 };
  }
}

function getLandformVisualTokens(landform: RealmLandform): {
  fillId: string;
  stroke: string;
  innerStroke: string;
  strokeWidth: number;
} {
  switch (landform) {
    case "polar":
      return {
        fillId: "url(#atlas-land-polar)",
        stroke: "#e4f4fa",
        innerStroke: "rgba(232, 246, 250, 0.62)",
        strokeWidth: 1.8,
      };
    case "continent":
      return {
        fillId: "url(#atlas-land-continent)",
        stroke: "#e4c992",
        innerStroke: "rgba(248, 232, 196, 0.52)",
        strokeWidth: 1.8,
      };
    case "peninsula":
      return {
        fillId: "url(#atlas-land-peninsula)",
        stroke: "#e4c992",
        innerStroke: "rgba(244, 212, 146, 0.54)",
        strokeWidth: 1.8,
      };
    case "archipelago":
      return {
        fillId: "url(#atlas-land-archipelago)",
        stroke: "#e4c992",
        innerStroke: "rgba(236, 208, 152, 0.54)",
        strokeWidth: 1.8,
      };
    case "island":
      return {
        fillId: "url(#atlas-land-island)",
        stroke: "#e4c992",
        innerStroke: "rgba(176, 224, 216, 0.56)",
        strokeWidth: 1.8,
      };
    case "highland":
      return {
        fillId: "url(#atlas-land-highland)",
        stroke: "#e4c992",
        innerStroke: "rgba(242, 210, 164, 0.54)",
        strokeWidth: 1.8,
      };
    case "newworld":
      return {
        fillId: "url(#atlas-land-newworld)",
        stroke: "#f0c97a",
        innerStroke: "rgba(252, 230, 174, 0.72)",
        strokeWidth: 1.9,
      };
  }
}

function getLandformCaption(realmKey: RealmKey): string {
  const assign = REALM_LANDFORM_BY_KEY[realmKey];
  const meta = getRealmLandform(realmKey);
  if (assign.parent) {
    return `${EXPLORER_REALMS[assign.parent].name} 부속 ${meta.label}`;
  }
  return meta.label;
}

function LandformGlyph({
  landform,
  className = "h-2.5 w-2.5 shrink-0 text-[#e6c47e]",
}: {
  landform: RealmLandform;
  className?: string;
}) {
  switch (landform) {
    case "polar":
      return <Snowflake className={className} aria-hidden="true" />;
    case "continent":
      return <MapIcon className={className} aria-hidden="true" />;
    case "peninsula":
      return <Route className={className} aria-hidden="true" />;
    case "archipelago":
      return <Waypoints className={className} aria-hidden="true" />;
    case "island":
      return <Anchor className={className} aria-hidden="true" />;
    case "highland":
      return <Mountain className={className} aria-hidden="true" />;
    case "newworld":
      return <Sparkles className={className} aria-hidden="true" />;
  }
}

export function PortalAtlas2D({
  realmStates,
  realmConfigByKey,
  selectedRealmKey,
  selectedRegion,
  mapZoom,
  mapPan,
  isPanning,
  hasDraggedRef,
  onSelectRealm,
  onOpenAstrolabe,
  onOpenShelter,
}: PortalAtlas2DProps) {
  const [hoveredRealmKey, setHoveredRealmKey] = useState<RealmKey | null>(null);

  const hubPt = useMemo(() => projectRobinson(HUB_GEO.lon, HUB_GEO.lat), []);
  const hubPct = useMemo(
    () => ({
      x: (hubPt.x / CANVAS_W) * 100,
      y: (hubPt.y / CANVAS_H) * 100,
    }),
    [hubPt]
  );

  // Precompute static Robinson geometry: outline, graticule, 16 landmass paths, islets, sea labels, hub routes
  const staticAtlas = useMemo(() => {
    const outlinePath = buildRobinsonOutlinePath();

    const parallels: Array<{ lat: number; d: string; isEquator: boolean }> = [];
    for (const lat of [-60, -30, 0, 30, 60]) {
      const pts: GeoPoint[] = [];
      for (let lon = -180; lon <= 180; lon += 10) {
        pts.push({ lon, lat });
      }
      parallels.push({
        lat,
        d: buildRobinsonPolylinePath(pts),
        isEquator: lat === 0,
      });
    }

    const meridians: Array<{ lon: number; d: string; isPrime: boolean }> = [];
    for (let lon = -150; lon <= 150; lon += 30) {
      const pts: GeoPoint[] = [];
      for (let lat = -86; lat <= 86; lat += 6) {
        pts.push({ lon, lat });
      }
      meridians.push({
        lon,
        d: buildRobinsonPolylinePath(pts),
        isPrime: lon === 0,
      });
    }

    const seaLabels = WORLD_SEA_GEO_LABELS.map((sea) => {
      const pt = projectRobinson(sea.lon, sea.lat);
      return {
        ...sea,
        x: pt.x,
        y: pt.y,
        pctX: (pt.x / CANVAS_W) * 100,
        pctY: (pt.y / CANVAS_H) * 100,
      };
    });

    const realmGeometry = new Map<
      RealmKey,
      {
        mainPath: string;
        isletPaths: string[];
        contourOuterPath: string | null;
        contourInnerPath: string | null;
        coastHalo1Path: string | null;
        coastHalo2Path: string | null;
        centerPt: { x: number; y: number };
        portPt: { x: number; y: number };
        hubRouteD: string;
      }
    >();

    for (const key of Object.keys(REALM_GEO_SPECS) as RealmKey[]) {
      const spec = REALM_GEO_SPECS[key];
      const landform = REALM_LANDFORM_BY_KEY[key].landform;
      const extraIslets = ARCHIPELAGO_EXTRA_ISLETS[key] ?? [];
      const allIslets = [...spec.islets, ...extraIslets];

      const mainPath = buildRobinsonPolygonPath(spec.ring);
      const isletPaths = allIslets.map((r) => buildRobinsonPolygonPath(r));

      const contourOuterPath =
        landform === "continent" || landform === "highland" || landform === "newworld"
          ? buildRobinsonPolygonPath(scaleGeoRing(spec.ring, spec.center, 0.72))
          : null;
      const contourInnerPath =
        landform === "highland"
          ? buildRobinsonPolygonPath(scaleGeoRing(spec.ring, spec.center, 0.44))
          : null;

      const coastHalo1Path =
        landform === "island" || landform === "archipelago"
          ? buildRobinsonPolygonPath(scaleGeoRing(spec.ring, spec.center, 1.18))
          : landform === "newworld"
            ? buildRobinsonPolygonPath(scaleGeoRing(spec.ring, spec.center, 1.12))
            : null;
      const coastHalo2Path =
        landform === "island"
          ? buildRobinsonPolygonPath(scaleGeoRing(spec.ring, spec.center, 1.32))
          : null;

      const centerPt = projectRobinson(spec.center.lon, spec.center.lat);
      const portPt = projectRobinson(spec.port.lon, spec.port.lat);
      const hubRoutePts = buildGreatCirclePoints(HUB_GEO, spec.port, 20);
      const hubRouteD = buildSafeRobinsonPolylinePath(hubRoutePts);

      realmGeometry.set(key, {
        mainPath,
        isletPaths,
        contourOuterPath,
        contourInnerPath,
        coastHalo1Path,
        coastHalo2Path,
        centerPt,
        portPt,
        hubRouteD,
      });
    }

    return {
      outlinePath,
      parallels,
      meridians,
      seaLabels,
      realmGeometry,
    };
  }, []);

  const plaqueScale = Math.max(0.85, 1 / Math.pow(mapZoom, 0.55)).toFixed(3);
  const badgeScale = Math.max(0.85, 1 / Math.pow(mapZoom, 0.55)).toFixed(3);

  return (
    <div
      className={`absolute inset-0 flex items-center justify-center bg-[#081318] ${
        isPanning ? "" : "transition-transform duration-200 ease-out"
      }`}
      style={{
        transform: `translate3d(${mapPan.x}px, ${mapPan.y}px, 0) scale(${mapZoom})`,
        transformOrigin: "center center",
      }}
    >
      {/* Aspect-locked 1000/562 Robinson Stage (object-contain fit guarantees all 16 continents visible at 1.0x zoom) */}
      <div
        className="relative shrink-0 bg-[#081318]"
        style={{
          width: "min(96vw, calc((100dvh - 120px) * 1000 / 562))",
          aspectRatio: "1000 / 562",
        }}
      >
        {/* Main Antique Cartographic Vector World Map SVG */}
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="compazplay 16대 기술 대륙 정밀 벡터 고지도"
        >
          <defs>
            <clipPath id="atlas-robinson-clip">
              <path d={staticAtlas.outlinePath} />
            </clipPath>

            {/* Outer Parchment Study Backdrop (blends seamlessly into #081318 outer stage) */}
            <radialGradient id="atlas-outer-bg" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="#142329" />
              <stop offset="68%" stopColor="#0c191f" />
              <stop offset="100%" stopColor="#081318" />
            </radialGradient>

            {/* Deep Navy-Teal Ocean Gradient */}
            <radialGradient id="atlas-ocean-grad" cx="50%" cy="48%" r="58%">
              <stop offset="0%" stopColor="#173239" />
              <stop offset="56%" stopColor="#0e2026" />
              <stop offset="100%" stopColor="#081318" />
            </radialGradient>

            {/* Subtle Nautical Chart Texture Pattern */}
            <pattern
              id="atlas-chart-weave"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="rgba(212, 166, 87, 0.045)"
                strokeWidth="0.6"
              />
              <circle cx="12" cy="12" r="0.6" fill="rgba(212, 166, 87, 0.06)" />
            </pattern>

            {/* 7 Landform Tier Gradients (brightened for unmistakable silhouette legibility) */}
            <linearGradient id="atlas-land-polar" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f0f7f8" />
              <stop offset="55%" stopColor="#d6e7ec" />
              <stop offset="100%" stopColor="#aec8d2" />
            </linearGradient>

            <linearGradient id="atlas-land-continent" x1="12%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#e2cfa6" />
              <stop offset="55%" stopColor="#ccb282" />
              <stop offset="100%" stopColor="#ac8d5c" />
            </linearGradient>

            <linearGradient id="atlas-land-peninsula" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#dcc599" />
              <stop offset="100%" stopColor="#a88757" />
            </linearGradient>

            <linearGradient id="atlas-land-archipelago" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#e0cca4" />
              <stop offset="100%" stopColor="#b19160" />
            </linearGradient>

            <linearGradient id="atlas-land-island" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d8c196" />
              <stop offset="100%" stopColor="#a48458" />
            </linearGradient>

            <linearGradient id="atlas-land-highland" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#d2a87a" />
              <stop offset="55%" stopColor="#b5895d" />
              <stop offset="100%" stopColor="#916c4a" />
            </linearGradient>

            <linearGradient id="atlas-land-newworld" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#dfb469" />
              <stop offset="55%" stopColor="#bb8948" />
              <stop offset="100%" stopColor="#8d5b33" />
            </linearGradient>

            {/* Warm Brass Landmass Shadow */}
            <filter id="atlas-land-shadow" x="-14%" y="-14%" width="128%" height="128%">
              <feDropShadow dx="0" dy="2.2" stdDeviation="2.4" floodColor="#04090c" floodOpacity="0.65" />
            </filter>

            {/* Selected Realm Warm Gold Highlight (No Neon) */}
            <filter id="atlas-land-selected" x="-18%" y="-18%" width="136%" height="136%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.4" floodColor="#f0c97a" floodOpacity="0.58" />
              <feDropShadow dx="0" dy="2" stdDeviation="2.4" floodColor="#050a0d" floodOpacity="0.7" />
            </filter>
          </defs>

          {/* Outer Frame Background */}
          <rect x={0} y={0} width={CANVAS_W} height={CANVAS_H} fill="url(#atlas-outer-bg)" />

          {/* Subtle Corner Antique Frame Hairline */}
          <rect
            x={10}
            y={10}
            width={CANVAS_W - 20}
            height={CANVAS_H - 20}
            rx={6}
            fill="none"
            stroke="rgba(212, 166, 87, 0.22)"
            strokeWidth={1}
          />
          <rect
            x={15}
            y={15}
            width={CANVAS_W - 30}
            height={CANVAS_H - 30}
            rx={4}
            fill="none"
            stroke="rgba(212, 166, 87, 0.1)"
            strokeWidth={0.7}
          />

          {/* Orbiting Shelter Satellite Dashed Arc (Top Right Orbital Path, clear of top HUD) */}
          <path
            d="M 590 54 Q 688 64 786 122"
            fill="none"
            stroke="rgba(240, 201, 122, 0.34)"
            strokeWidth={1.1}
            strokeDasharray="4 5"
          />

          {/* Robinson Ocean Oval Interior */}
          <g clipPath="url(#atlas-robinson-clip)">
            <rect x={0} y={0} width={CANVAS_W} height={CANVAS_H} fill="url(#atlas-ocean-grad)" />
            <rect x={0} y={0} width={CANVAS_W} height={CANVAS_H} fill="url(#atlas-chart-weave)" />

            {/* Subtle Rhumb Lines radiating from Central Astrolabe */}
            <g opacity={0.14}>
              {[0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dx = Math.cos(rad) * 620;
                const dy = Math.sin(rad) * 620;
                return (
                  <line
                    key={`rhumb-${deg}`}
                    x1={hubPt.x - dx}
                    y1={hubPt.y - dy}
                    x2={hubPt.x + dx}
                    y2={hubPt.y + dy}
                    stroke="#d4a657"
                    strokeWidth={deg % 45 === 0 ? 0.75 : 0.45}
                    strokeDasharray={deg % 45 === 0 ? "none" : "3 6"}
                  />
                );
              })}
            </g>

            {/* Lat / Lon Graticule */}
            <g>
              {staticAtlas.parallels.map((p) => (
                <path
                  key={`lat-${p.lat}`}
                  d={p.d}
                  fill="none"
                  stroke={p.isEquator ? "rgba(240, 201, 122, 0.28)" : "rgba(212, 166, 87, 0.14)"}
                  strokeWidth={p.isEquator ? 1.05 : 0.7}
                  strokeDasharray={p.isEquator ? "6 4" : "none"}
                />
              ))}
              {staticAtlas.meridians.map((m) => (
                <path
                  key={`lon-${m.lon}`}
                  d={m.d}
                  fill="none"
                  stroke={m.isPrime ? "rgba(240, 201, 122, 0.24)" : "rgba(212, 166, 87, 0.13)"}
                  strokeWidth={m.isPrime ? 0.95 : 0.65}
                  strokeDasharray={m.isPrime ? "5 4" : "none"}
                />
              ))}
            </g>

            {/* Central Astrolabe Concentric Rings & 8-Way Spokes */}
            <g>
              <circle
                cx={hubPt.x}
                cy={hubPt.y}
                r={36}
                fill="rgba(212, 166, 87, 0.05)"
                stroke="rgba(240, 201, 122, 0.42)"
                strokeWidth={1.3}
                strokeDasharray="6 4"
              />
              <circle
                cx={hubPt.x}
                cy={hubPt.y}
                r={56}
                fill="none"
                stroke="rgba(212, 166, 87, 0.24)"
                strokeWidth={1.0}
              />
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg * Math.PI) / 180;
                return (
                  <line
                    key={`astrolabe-spoke-${deg}`}
                    x1={hubPt.x + Math.cos(rad) * 18}
                    y1={hubPt.y + Math.sin(rad) * 18}
                    x2={hubPt.x + Math.cos(rad) * 60}
                    y2={hubPt.y + Math.sin(rad) * 60}
                    stroke="rgba(240, 201, 122, 0.32)"
                    strokeWidth={1.0}
                  />
                );
              })}
            </g>

            {/* Hub Nautical Routes (Astrolabe -> 16 Realms) */}
            <g>
              {realmStates.map((st) => {
                const key = st.realm.key;
                const geom = staticAtlas.realmGeometry.get(key);
                if (!geom) return null;
                const isOpen = Boolean(st.realm.directSiteUrl);
                const isAssigned = Boolean(st.bundle);
                const isSelected = selectedRealmKey === key;
                const inRegion =
                  selectedRegion === "all" || REALM_REGION_BY_KEY[key] === selectedRegion;
                return (
                  <path
                    key={`hub-route-${key}`}
                    d={geom.hubRouteD}
                    fill="none"
                    stroke={
                      isSelected
                        ? "#f0c97a"
                        : isOpen
                          ? "#68c7b3"
                          : isAssigned
                            ? "#d9ab5a"
                            : "rgba(212, 166, 87, 0.34)"
                    }
                    strokeWidth={isSelected ? 1.85 : isOpen || isAssigned ? 1.25 : 0.85}
                    strokeDasharray={isOpen || isAssigned || isSelected ? "none" : "3 5"}
                    strokeLinecap="round"
                    opacity={inRegion ? (isSelected ? 0.95 : isOpen || isAssigned ? 0.72 : 0.42) : 0.1}
                  />
                );
              })}
            </g>

            {/* Inter-Continent Prerequisite Routes */}
            <g>
              {realmStates.map((st) => {
                const targetKey = st.realm.key;
                const parentKey = REALM_LANDFORM_BY_KEY[targetKey].parent;
                return st.realm.prereqs.map((prereqKey) => {
                  if (parentKey === prereqKey) return null;
                  const sourceSpec = REALM_GEO_SPECS[prereqKey];
                  const targetSpec = REALM_GEO_SPECS[targetKey];
                  if (!sourceSpec || !targetSpec) return null;
                  const pts = buildGreatCirclePoints(sourceSpec.center, targetSpec.center, 22);
                  const d = buildSafeRobinsonPolylinePath(pts);
                  const isHighlighted =
                    selectedRealmKey === targetKey || selectedRealmKey === prereqKey;
                  const inRegion =
                    selectedRegion === "all" ||
                    REALM_REGION_BY_KEY[targetKey] === selectedRegion ||
                    REALM_REGION_BY_KEY[prereqKey] === selectedRegion;
                  return (
                    <path
                      key={`prereq-${prereqKey}-${targetKey}`}
                      d={d}
                      fill="none"
                      stroke={isHighlighted ? "#f0c97a" : "rgba(212, 166, 87, 0.28)"}
                      strokeWidth={isHighlighted ? 2.2 : 1.0}
                      strokeDasharray={isHighlighted ? "none" : "4 5"}
                      strokeLinecap="round"
                      opacity={isHighlighted ? 0.95 : inRegion ? 0.5 : 0.08}
                    />
                  );
                });
              })}
            </g>

            {/* Peninsula Double-Stroke Amber Overland Bridge (e.g. virtualization <-> linux) */}
            <g>
              {realmStates.map((st) => {
                const key = st.realm.key;
                const assign = REALM_LANDFORM_BY_KEY[key];
                if (assign.landform !== "peninsula" || !assign.parent) return null;
                const parentSpec = REALM_GEO_SPECS[assign.parent];
                const spec = REALM_GEO_SPECS[key];
                if (!parentSpec || !spec) return null;
                const pts = buildGreatCirclePoints(parentSpec.center, spec.center, 18);
                const d = buildSafeRobinsonPolylinePath(pts);
                const isHighlighted =
                  selectedRealmKey === key || selectedRealmKey === assign.parent;
                const inRegion =
                  selectedRegion === "all" ||
                  REALM_REGION_BY_KEY[key] === selectedRegion ||
                  REALM_REGION_BY_KEY[assign.parent] === selectedRegion;
                return (
                  <g
                    key={`peninsula-bridge-${assign.parent}-${key}`}
                    opacity={isHighlighted ? 1 : inRegion ? 0.9 : 0.2}
                  >
                    {/* Outer bronze casing */}
                    <path
                      d={d}
                      fill="none"
                      stroke="#4a2e12"
                      strokeWidth={isHighlighted ? 6.2 : 5.0}
                      strokeLinecap="round"
                    />
                    {/* Mid amber road */}
                    <path
                      d={d}
                      fill="none"
                      stroke={isHighlighted ? "#f0c97a" : "#d99642"}
                      strokeWidth={isHighlighted ? 3.2 : 2.5}
                      strokeLinecap="round"
                    />
                    {/* Inner dashed stone causeway ticks */}
                    <path
                      d={d}
                      fill="none"
                      stroke="#fff1cf"
                      strokeWidth={1.1}
                      strokeDasharray="4 4"
                      strokeLinecap="round"
                      opacity={0.85}
                    />
                  </g>
                );
              })}
            </g>

            {/* 16 Realm Vector Landmasses (7 Landform Tiers) */}
            <g>
              {realmStates.map((st) => {
                const key = st.realm.key;
                const geom = staticAtlas.realmGeometry.get(key);
                if (!geom) return null;

                const landform = REALM_LANDFORM_BY_KEY[key].landform;
                const tokens = getLandformVisualTokens(landform);
                const isSelected = selectedRealmKey === key;
                const isHovered = hoveredRealmKey === key;
                const inRegion =
                  selectedRegion === "all" || REALM_REGION_BY_KEY[key] === selectedRegion;
                const realmCfg = realmConfigByKey.get(key);
                const isOpen = Boolean(st.realm.directSiteUrl);
                const cfgAccessible = realmCfg
                  ? (realmCfg.effective_accessible ??
                    (realmCfg.status === "open" || realmCfg.status === "beta"))
                  : isOpen;
                const isLocked = realmCfg?.status === "locked" && !cfgAccessible;

                const groupOpacity = inRegion ? 1 : isHovered ? 0.85 : 0.28;

                return (
                  <g
                    key={`landmass-${key}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${st.realm.name} 대륙 선택`}
                    onClick={() => {
                      if (hasDraggedRef.current.moved) return;
                      onSelectRealm(key);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectRealm(key);
                      }
                    }}
                    onMouseEnter={() => setHoveredRealmKey(key)}
                    onMouseLeave={() => setHoveredRealmKey((prev) => (prev === key ? null : prev))}
                    className="cursor-pointer transition-opacity duration-200 focus:outline-none"
                    style={{
                      opacity: groupOpacity,
                      filter: isLocked
                        ? "saturate(0.55) brightness(0.86)"
                        : isSelected
                          ? "url(#atlas-land-selected)"
                          : isHovered
                            ? "brightness(1.08) url(#atlas-land-shadow)"
                            : "url(#atlas-land-shadow)",
                    }}
                  >
                    {/* Coastal Halos: Island double ring / Archipelago cluster ring / New World outer gilded rim */}
                    {geom.coastHalo2Path && (
                      <path
                        d={geom.coastHalo2Path}
                        fill="none"
                        stroke="rgba(138, 210, 198, 0.24)"
                        strokeWidth={1.0}
                        strokeDasharray="3 4"
                      />
                    )}
                    {geom.coastHalo1Path && (
                      <path
                        d={geom.coastHalo1Path}
                        fill="none"
                        stroke={
                          landform === "newworld"
                            ? "rgba(240, 201, 122, 0.56)"
                            : landform === "archipelago"
                              ? "rgba(212, 166, 87, 0.32)"
                              : "rgba(154, 216, 206, 0.42)"
                        }
                        strokeWidth={landform === "newworld" ? 1.4 : 1.15}
                        strokeDasharray={landform === "newworld" ? "6 3" : "3 3"}
                      />
                    )}

                    {/* Outer Shallow-Water Glow Ring behind every main landmass polygon */}
                    <path
                      d={geom.mainPath}
                      fill="none"
                      stroke={
                        isSelected
                          ? "rgba(240, 201, 122, 0.36)"
                          : isOpen
                            ? "rgba(126, 227, 202, 0.22)"
                            : "rgba(240, 201, 122, 0.28)"
                      }
                      strokeWidth={isSelected ? 5.2 : 4.5}
                      strokeLinejoin="round"
                    />

                    {/* Main Landmass Polygon */}
                    <path
                      d={geom.mainPath}
                      fill={tokens.fillId}
                      stroke={isSelected ? "#f0c97a" : isHovered ? "#f6dca0" : tokens.stroke}
                      strokeWidth={isSelected ? 2.3 : tokens.strokeWidth}
                      strokeLinejoin="round"
                    />

                    {/* Continent Terraced Inner Massif / Highland 2-Tier Contours / New World Inner Gilded Rim */}
                    {geom.contourOuterPath && (
                      <path
                        d={geom.contourOuterPath}
                        fill={
                          landform === "continent"
                            ? "rgba(245, 232, 202, 0.14)"
                            : landform === "highland"
                              ? "rgba(84, 52, 26, 0.18)"
                              : "none"
                        }
                        stroke={tokens.innerStroke}
                        strokeWidth={landform === "newworld" ? 1.25 : 0.95}
                        strokeDasharray={landform === "highland" ? "4 2.5" : "none"}
                      />
                    )}
                    {geom.contourInnerPath && (
                      <path
                        d={geom.contourInnerPath}
                        fill="rgba(72, 42, 20, 0.22)"
                        stroke="rgba(244, 214, 168, 0.52)"
                        strokeWidth={0.85}
                      />
                    )}

                    {/* Highland Mountain Ridge Chevrons */}
                    {landform === "highland" && (
                      <path
                        d={`M ${(geom.centerPt.x - 10).toFixed(1)} ${(geom.centerPt.y + 3).toFixed(1)} L ${(geom.centerPt.x - 4).toFixed(1)} ${(geom.centerPt.y - 4).toFixed(1)} L ${(geom.centerPt.x + 2).toFixed(1)} ${(geom.centerPt.y + 3).toFixed(1)} M ${(geom.centerPt.x - 1).toFixed(1)} ${(geom.centerPt.y + 4).toFixed(1)} L ${(geom.centerPt.x + 5).toFixed(1)} ${(geom.centerPt.y - 3).toFixed(1)} L ${(geom.centerPt.x + 11).toFixed(1)} ${(geom.centerPt.y + 4).toFixed(1)}`}
                        fill="none"
                        stroke="rgba(248, 227, 190, 0.62)"
                        strokeWidth={1.0}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Polar Subtle Ice Crevasse Lines */}
                    {landform === "polar" && (
                      <path
                        d={`M ${(geom.centerPt.x - 26).toFixed(1)} ${(geom.centerPt.y - 4).toFixed(1)} L ${(geom.centerPt.x - 8).toFixed(1)} ${(geom.centerPt.y + 3).toFixed(1)} L ${(geom.centerPt.x + 14).toFixed(1)} ${(geom.centerPt.y - 2).toFixed(1)} L ${(geom.centerPt.x + 28).toFixed(1)} ${(geom.centerPt.y + 4).toFixed(1)}`}
                        fill="none"
                        stroke="rgba(92, 138, 154, 0.42)"
                        strokeWidth={0.9}
                        strokeLinecap="round"
                      />
                    )}

                    {/* New World Frontier Compass Star */}
                    {landform === "newworld" && (
                      <g
                        transform={`translate(${geom.centerPt.x.toFixed(1)}, ${(geom.centerPt.y - 10).toFixed(1)})`}
                        opacity={0.78}
                      >
                        <path
                          d="M 0 -7 L 1.8 -1.8 L 7 0 L 1.8 1.8 L 0 7 L -1.8 1.8 L -7 0 L -1.8 -1.8 Z"
                          fill="#f7dc9e"
                        />
                      </g>
                    )}

                    {/* Surrounding Islets (Polar ice floes, Archipelago multi-islet clusters, etc.) */}
                    {geom.isletPaths.map((isletD, idx) => (
                      <path
                        key={`islet-${key}-${idx}`}
                        d={isletD}
                        fill={tokens.fillId}
                        stroke={isSelected ? "#f0c97a" : tokens.stroke}
                        strokeWidth={isSelected ? 1.6 : 1.25}
                        strokeLinejoin="round"
                      />
                    ))}

                    {/* Harbor Port Anchor Dot */}
                    <circle
                      cx={geom.portPt.x}
                      cy={geom.portPt.y}
                      r={isSelected ? 3.2 : 2.1}
                      fill={isOpen ? "#7ee3ca" : "#f0c97a"}
                      stroke="#140f0b"
                      strokeWidth={0.9}
                    />
                  </g>
                );
              })}
            </g>
          </g>

          {/* Robinson Oval Double Brass Border */}
          <path
            d={staticAtlas.outlinePath}
            fill="none"
            stroke="#5a4326"
            strokeWidth={4.2}
          />
          <path
            d={staticAtlas.outlinePath}
            fill="none"
            stroke="#d4a657"
            strokeWidth={1.6}
          />

          {/* Antique 8-Point Brass Compass Rose (Bottom-Right Open Margin, clear of bottom dock & zoom controls) */}
          <g transform="translate(906, 468)" opacity={0.82} aria-hidden="true">
            <circle cx={0} cy={0} r={34} fill="rgba(12, 22, 26, 0.72)" stroke="#c99b4f" strokeWidth={1.1} />
            <circle cx={0} cy={0} r={28} fill="none" stroke="rgba(212, 166, 87, 0.4)" strokeWidth={0.7} strokeDasharray="2 3" />
            {/* Minor 45-deg points */}
            <polygon points="0,-18 4,-4 18,0 4,4 0,18 -4,4 -18,0 -4,-4" fill="#8d6833" transform="rotate(45)" />
            {/* Major Cardinal points */}
            <polygon points="0,-26 5,-5 0,0" fill="#f0c97a" />
            <polygon points="0,-26 -5,-5 0,0" fill="#a97b38" />
            <polygon points="26,0 5,5 0,0" fill="#f0c97a" />
            <polygon points="26,0 5,-5 0,0" fill="#a97b38" />
            <polygon points="0,26 -5,5 0,0" fill="#f0c97a" />
            <polygon points="0,26 5,5 0,0" fill="#a97b38" />
            <polygon points="-26,0 -5,-5 0,0" fill="#f0c97a" />
            <polygon points="-26,0 -5,5 0,0" fill="#a97b38" />
            <circle cx={0} cy={0} r={3.2} fill="#fdf3d7" stroke="#5a3f1d" strokeWidth={1} />
            <text x={0} y={-37} textAnchor="middle" fill="#f0c97a" fontSize="8" fontWeight="700" fontFamily="serif">
              N
            </text>
            <text x={0} y={44} textAnchor="middle" fill="#c9a86b" fontSize="7" fontFamily="serif">
              S
            </text>
            <text x={40} y={2.5} textAnchor="middle" fill="#c9a86b" fontSize="7" fontFamily="serif">
              E
            </text>
            <text x={-40} y={2.5} textAnchor="middle" fill="#c9a86b" fontSize="7" fontFamily="serif">
              W
            </text>
          </g>

          {/* Antique Cartouche Watermark (Bottom-Left Open Margin, clear of bottom dock) */}
          <g transform="translate(92, 482)" opacity={0.68} aria-hidden="true">
            <rect
              x={-62}
              y={-22}
              width={124}
              height={42}
              rx={4}
              fill="rgba(12, 21, 25, 0.72)"
              stroke="rgba(212, 166, 87, 0.45)"
              strokeWidth={0.9}
            />
            <text
              x={0}
              y={-5}
              textAnchor="middle"
              fill="#f0c97a"
              fontSize="8.5"
              fontWeight="700"
              letterSpacing="1.6"
              fontFamily="serif"
            >
              ORBIS COMPAZIA
            </text>
            <text
              x={0}
              y={10}
              textAnchor="middle"
              fill="#cbb89b"
              fontSize="6.5"
              letterSpacing="0.8"
            >
              16 REALMS · 5 SEAS · ROBINSON
            </text>
          </g>
        </svg>

        {/* Ocean & 5 Guild Seas Watermark Labels */}
        <div className="pointer-events-none absolute inset-0 select-none" aria-hidden="true">
          {staticAtlas.seaLabels.map((sea) => {
            const isActiveRegion =
              selectedRegion === "all" ||
              sea.id === selectedRegion ||
              sea.primary;
            return (
              <div
                key={sea.id}
                style={{
                  left: `${sea.pctX}%`,
                  top: `${sea.pctY}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className={`absolute text-center transition-opacity duration-300 ${
                  selectedRegion === "all"
                    ? "opacity-55"
                    : isActiveRegion
                      ? "opacity-90"
                      : "opacity-20"
                }`}
              >
                <div
                  className={`font-display font-bold tracking-[0.18em] drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)] ${
                    sea.primary
                      ? "text-[11px] sm:text-xs text-[#f0c97a]/90"
                      : "text-[10px] sm:text-[11px] text-[#e6c88a]/85"
                  }`}
                >
                  {sea.label}
                </div>
                <div className="font-mono text-[8px] tracking-wider text-[#d9c8ae]/65">
                  {sea.sub}
                </div>
              </div>
            );
          })}
        </div>

        {/* Central CompaZ HQ (Astrolabe Ring Center) Marker */}
        <button
          type="button"
          onClick={() => {
            if (hasDraggedRef.current.moved) return;
            onOpenAstrolabe();
          }}
          style={{
            left: `${hubPct.x}%`,
            top: `${hubPct.y}%`,
            transform: `translate(-50%, -50%) scale(${badgeScale})`,
          }}
          title="아스트롤라베 환성 · 세계의 중심 거점 (길드 전당 · 생츄어리 · 근교 답사)"
          className="absolute z-15 flex flex-col items-center gap-1 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0c97a]/85 rounded-lg"
        >
          <span className="rounded-full p-0.5 border-2 border-[#f0c97a] bg-[#16100b]/92 shadow-[0_6px_18px_rgba(0,0,0,0.7)] transition group-hover:scale-105">
            <CompassLogo className="w-9 h-9" />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/65 bg-[#140f0b]/94 px-2 py-0.5 text-[11px] font-bold text-[#f0c97a] shadow-lg whitespace-nowrap">
            <span className="font-display">아스트롤라베 환성</span>
            <span className="rounded bg-[#d4a657]/25 px-1 text-[9px] text-[#fff2c6]">중심 거점</span>
          </span>
        </button>

        {/* Orbiting Shelter Satellite Marker (성좌의 틈) */}
        <button
          type="button"
          onClick={() => {
            if (hasDraggedRef.current.moved) return;
            onOpenShelter();
          }}
          style={{
            left: "73.2%",
            top: "16.6%",
            transform: `translate(-50%, -50%) scale(${badgeScale})`,
          }}
          title="쉘터 위성 · 성좌의 틈 (지구본 궤도를 도는 달 · 3단계 힌트 · 나의 서재)"
          className="absolute z-20 flex flex-col items-center gap-1 cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0c97a]/85 rounded-lg"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[#f0c97a]/75 bg-[#f0c97a]/10 shadow-[0_0_20px_rgba(240,201,122,0.35)] transition group-hover:scale-110">
            <span className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-[#fff3cc] bg-gradient-to-br from-[#fff5d6] via-[#f0c97a] to-[#a97832]">
              <Moon className="h-3.5 w-3.5 text-[#231911]" />
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#f0c97a]/85 bg-[#140f0b]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#fff5d6] shadow-[0_6px_18px_rgba(0,0,0,0.75)] whitespace-nowrap">
            <span className="font-display">성좌의 틈</span>
            <span className="rounded bg-[#f0c97a]/25 px-1 py-0.5 text-[9px] font-extrabold text-[#f0c97a]">
              쉘터 위성
            </span>
          </span>
        </button>

        {/* Zoom-In Stage 1 Nearfield Expedition 5-Spot Badges around Astrolabe Ring */}
        {mapZoom >= 1.35 &&
          NEARFIELD_RING_BADGES.map((spot) => (
            <Link
              key={spot.id}
              href="/expedition/nearfield"
              style={{
                left: `${hubPct.x + spot.dx}%`,
                top: `${hubPct.y + spot.dy}%`,
                transform: `translate(-50%, -50%) scale(${badgeScale})`,
              }}
              className="absolute z-15 inline-flex items-center gap-1 rounded-full border border-[#48a894]/75 bg-[#102622]/94 px-2 py-0.5 text-[9.5px] font-semibold text-[#9af0da] shadow-md transition hover:border-[#7ee3ca] hover:bg-[#163630] whitespace-nowrap"
            >
              <Footprints className="h-2.5 w-2.5 text-[#7ee3ca]" />
              <span>{spot.label}</span>
            </Link>
          ))}

        {/* 16 Official 2-Line Continent Plaques */}
        {realmStates.map((st) => {
          const key = st.realm.key;
          const basePct = getAtlasRealmPct(key);
          const offset = REALM_LABEL_OFFSET[key];
          const leftPct = basePct.x + offset.dx;
          const topPct = basePct.y + offset.dy;

          const isOpen = Boolean(st.realm.directSiteUrl);
          const isSelected = selectedRealmKey === key;
          const isHovered = hoveredRealmKey === key;
          const inRegion =
            selectedRegion === "all" || REALM_REGION_BY_KEY[key] === selectedRegion;
          const landformMeta = getRealmLandform(key);
          const realmCfg = realmConfigByKey.get(key);
          const cfgAccessible = realmCfg
            ? (realmCfg.effective_accessible ??
              (realmCfg.status === "open" || realmCfg.status === "beta"))
            : isOpen;
          const isBeta = realmCfg?.status === "beta" && cfgAccessible;
          const isLocked = realmCfg?.status === "locked" && !cfgAccessible;

          const badgeLabel = isBeta
            ? "베타"
            : isLocked
              ? "잠금"
              : isOpen || (realmCfg?.status === "open" && cfgAccessible)
                ? "입장"
                : st.bundle
                  ? `${st.progressPercent}%`
                  : "예정";

          const badgeClassName = isBeta
            ? "bg-[#e29d47]/28 text-[#ffe3a8] border border-[#f0c97a]/40"
            : isLocked
              ? "bg-[#631812]/80 text-[#efb2a8] border border-[#9f2d24]/55"
              : isOpen || (realmCfg?.status === "open" && cfgAccessible)
                ? "bg-[#2d6a5e]/45 text-[#8cecd5] border border-[#57a998]/45"
                : st.bundle
                  ? "bg-[#d4a657]/25 text-[#ffe3a8] border border-[#f0c97a]/35"
                  : "bg-[#d4a657]/16 text-[#d4b06a] border border-[#d4a657]/25";

          const chars = getCharactersByRealm(key as StoryRealmKey);
          const techTag = REALM_TECH_TAGS[key] ?? st.realm.subject.slice(0, 10);
          const isOpenOrActive = isOpen || (realmCfg?.status === "open" && cfgAccessible);

          return (
            <button
              key={`plaque-${key}`}
              type="button"
              onClick={() => {
                if (hasDraggedRef.current.moved) return;
                onSelectRealm(key);
              }}
              onMouseEnter={() => setHoveredRealmKey(key)}
              onMouseLeave={() => setHoveredRealmKey((prev) => (prev === key ? null : prev))}
              style={{
                left: `${leftPct}%`,
                top: `${topPct}%`,
                transform: `translate(-50%, -50%) scale(${plaqueScale})`,
              }}
              aria-label={`${st.realm.name} (${landformMeta.label} · ${st.realm.subject}) 선택`}
              title={`${getLandformCaption(key)} · ${st.realm.subject}`}
              className={`absolute flex flex-col items-start rounded-md border px-2.5 py-1 text-left cursor-pointer transition-all duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0c97a]/85 bg-[#0d0906]/96 ${
                isSelected
                  ? "z-30 border-[#7ee3ca] shadow-[0_6px_22px_rgba(0,0,0,0.88),0_0_0_1px_rgba(126,227,202,0.45)]"
                  : isHovered
                    ? "z-25 border-[#f0c97a] shadow-[0_6px_18px_rgba(0,0,0,0.84)]"
                    : isOpenOrActive
                      ? "z-20 border-[#7ee3ca] shadow-[0_5px_16px_rgba(0,0,0,0.82)]"
                      : "z-20 border-[#f0c97a]/70 shadow-[0_4px_14px_rgba(0,0,0,0.78)]"
              } ${
                inRegion ? "opacity-100" : "opacity-28 hover:opacity-88"
              } ${isLocked ? "saturate-[0.65]" : ""}`}
            >
              {/* Line 1: Official Storyboard Continent Name */}
              <span
                className="font-display text-[13px] sm:text-[14px] font-extrabold leading-tight tracking-tight text-[#fffdf6] [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]"
              >
                {st.realm.name}
              </span>

              {/* Line 2: Landform Icon + Subject/Tech Tag + Optional Character + Status Pill */}
              <span className="mt-0.5 flex items-center gap-1.5 leading-none">
                <LandformGlyph landform={landformMeta.id} />
                <span className="text-[10px] font-medium text-[#d5c3a8]">
                  {techTag}
                </span>
                {(isSelected || mapZoom >= 1.25) && chars.length > 0 && (
                  <span className="text-[9.5px] text-[#b8a386]">
                    · {chars[0].name}
                  </span>
                )}
                <span
                  className={`rounded px-1.5 py-[1.5px] text-[9px] font-extrabold tabular-nums ${badgeClassName}`}
                >
                  {badgeLabel}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

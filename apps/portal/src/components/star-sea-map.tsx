"use client";

import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  Anchor,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Footprints,
  GitBranch,
  Globe2,
  Lock,
  Map as MapIcon,
  Orbit,
  Radio,
  RotateCcw,
  Sailboat,
  Shield,
  Sparkles,
  Users,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { RekcahCrewPopover } from "@/components/rekcah-crew-popover";
import {
  StarSeaConstellation,
  StarSeaPlanetSurface,
  StarSeaWarpGate,
} from "@/components/star-sea-planet-glyphs";
import { playCompassClick } from "@/lib/audio/compaz-sfx";
import {
  useAtlasZoomPan,
  type AtlasPanOffset,
  type AtlasZoomPanHandlers,
} from "@/hooks/use-atlas-zoom-pan";
import type { RealmKey } from "@/lib/explorer-world";
import {
  EARTH_DOMAINS,
  GUILD_PLANET_ORDER,
  GUILD_PLANETS_LIST,
  PLANETS_CONFIG,
  getPlanetCharacterById,
  isGuildPlanetKey,
  resolveAllPlanetsWithManifest,
  type GuildPlanetKey,
  type GuildRankKey,
  type PlanetConfig,
  type PlanetKey,
  type ResolvedContinentState,
  type ResolvedPlanetState,
} from "@/lib/planets-config";
import type {
  EffectiveRealmManifest,
  RealmControlStatus,
} from "@/lib/realm-control";
import {
  computeRekcahCrew,
  fetchRekcahCrewState,
  loadLocalRekcahCrewState,
  type RekcahCrewSummary,
} from "@/lib/voyage";

export type StarSeaPlanetKey = GuildPlanetKey;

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

function getGuildMasterName(planet: PlanetConfig): string {
  if (!planet.guildMasterId) return "";
  const char = getPlanetCharacterById(planet.key, planet.guildMasterId);
  return char?.name ?? planet.guildMasterId;
}

/**
 * 하위 호환 Export: `portal-left-globe.tsx`, `planet-globe-client.tsx`,
 * `app/planets/[planetKey]/page.tsx` 등이 참조하는 정적 행성 메타 목록.
 * 단일 진실 공급원(`lib/planets-config.ts`)에서 파생됩니다.
 */
export const STAR_SEA_PLANETS: readonly StarSeaPlanetMeta[] =
  GUILD_PLANETS_LIST.map((planet, idx) => ({
    key: planet.key as StarSeaPlanetKey,
    name: planet.name,
    shortName: planet.shortName,
    englishName: planet.englishName,
    etymology: planet.etymology,
    guildName: planet.guildName,
    guildMaster: getGuildMasterName(planet),
    summary: planet.overview,
    cx: planet.starSea.cx,
    cy: planet.starSea.cy,
    radius: planet.starSea.radius,
    ringTilt: planet.starSea.ringTilt,
    routeCtrlOffset: planet.starSea.routeCtrlOffset,
    landSeed: idx,
    palette: {
      oceanLight: planet.palette.oceanLight,
      oceanMid: planet.palette.oceanMid,
      oceanDark: planet.palette.oceanDark,
      landFill: planet.palette.landFill,
      landStroke: planet.palette.landStroke,
      cloudFill: planet.palette.cloudFill,
      accent: planet.palette.accent,
      ringStroke: planet.palette.ringStroke,
      badgeBg: planet.palette.badgeBg,
    },
    continents: planet.continents.map((c) => ({
      key: c.realmKey,
      name: c.name,
      terrain: c.landformLabel,
      subject: c.subject,
      status: c.defaultStatus === "open" ? "open" : "planned",
      ...(c.defaultHref ? { href: c.defaultHref } : {}),
      ...(c.external ? { external: true } : {}),
    })),
  }));

const VIEW_W = 960;
const VIEW_H = 540;
const EARTH_X = PLANETS_CONFIG.earth.starSea.cx;
const EARTH_Y = PLANETS_CONFIG.earth.starSea.cy;
const EARTH_R = 46;

const WARP_GATE_X = 568;
const WARP_GATE_Y = 236;

const SHELTER_X = 404;
const SHELTER_Y = 198;

const GUILD_RANK_LABELS: Record<GuildRankKey, string> = {
  apprentice: "견습",
  journeyman: "기능공",
  artisan: "장인",
  elder: "원로",
};

const CONTINENT_STATUS_LABELS: Record<RealmControlStatus, string> = {
  open: "운영 중",
  beta: "베타",
  locked: "잠금",
  coming_soon: "예정",
  hidden: "숨김(관리자)",
};

export interface StarSeaMapProps {
  onSelectPlanet?: (planetKey: PlanetKey | string) => void;
  onOpenShelter?: () => void;
  onOpenVoyage?: (planetKey?: GuildPlanetKey | string) => void;
  onOpenEarthMap?: () => void;
  /** @deprecated Use onOpenEarthMap instead */
  onOpenEarthGlobe?: () => void;
  selectedPlanetKey?: PlanetKey | string;
  /** /admin/realms 실시간 통제 매니페스트 (Fallback-First) */
  realmManifest?: EffectiveRealmManifest | null;
  /** 학습자 대륙별 진도율 맵 (선택) */
  realmProgressByKey?: Partial<Record<RealmKey, number>>;
  /** 학습자 소속 길드 및 등급 맵 (선택) */
  guildRanksByPlanet?: Partial<Record<GuildPlanetKey, GuildRankKey>>;
  /** 외부 줌/팬 컨트롤 연동 (PortalDashboard useAtlasZoomPan) */
  zoomPan?: {
    viewportRef: RefObject<HTMLElement | null>;
    zoom: number;
    pan: AtlasPanOffset;
    isPanning: boolean;
    wasDragged: () => boolean;
    handlers: AtlasZoomPanHandlers;
    applyZoom?: (
      nextRawZoom: number,
      focalClientX?: number,
      focalClientY?: number,
    ) => void;
    resetView?: () => void;
  };
}

function evalQuadBezier(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
) {
  const u = 1 - t;
  return {
    x: u * u * x0 + 2 * u * t * cx + t * t * x1,
    y: u * u * y0 + 2 * u * t * cy + t * t * y1,
  };
}

function getContinentChipStyle(continent: ResolvedContinentState): string {
  if (continent.isHidden) {
    return "border-[#c9a252]/35 border-dashed bg-[#161c22]/80 text-[#b7aa93] opacity-75";
  }
  if (continent.status === "locked" && !continent.accessible) {
    return "border-[#9a7b4f]/40 bg-[#1a1815]/90 text-[#b8a991]";
  }
  if (continent.status === "beta" && continent.accessible) {
    return "border-[#d89c42]/70 bg-[#2a1f10] text-[#f5cf84] hover:border-[#f0c97a]";
  }
  if (continent.status === "open" && continent.accessible) {
    return "border-[#48a894]/60 bg-[#132f2a] text-[#a7f2df] hover:border-[#7ee3ca]";
  }
  return "border-[#c9a252]/30 bg-[#15242e] text-[#d6c7ad]";
}

export function StarSeaMap({
  onSelectPlanet,
  onOpenShelter,
  onOpenVoyage,
  onOpenEarthMap,
  onOpenEarthGlobe,
  selectedPlanetKey,
  realmManifest = null,
  realmProgressByKey,
  guildRanksByPlanet,
  zoomPan,
}: StarSeaMapProps) {
  const internalZoomPan = useAtlasZoomPan({ minZoom: 1, maxZoom: 2.5 });
  const activeZoomPan = zoomPan ?? internalZoomPan;
  const showInternalZoomControls = !zoomPan;
  const [internalSelected, setInternalSelected] = useState<string>(
    selectedPlanetKey ?? "earth",
  );
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [warpGateHovered, setWarpGateHovered] = useState(false);
  const [crewPopoverOpen, setCrewPopoverOpen] = useState(false);
  const [briefingExpanded, setBriefingExpanded] = useState(false);
  const crewTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [crew, setCrew] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] }),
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

  // Fallback-First 매니페스트 병합 (오프라인/미전달 시 정적 SSOT 유지)
  const resolvedByPlanet = useMemo(
    () => resolveAllPlanetsWithManifest(realmManifest, realmProgressByKey),
    [realmManifest, realmProgressByKey],
  );

  const earthState = resolvedByPlanet.earth;
  const visibleGuildPlanets = useMemo<readonly ResolvedPlanetState[]>(
    () =>
      GUILD_PLANET_ORDER.map((key) => resolvedByPlanet[key]).filter(
        (state) => !state.isPlanetHidden,
      ),
    [resolvedByPlanet],
  );

  const { totalOpenContinents, totalVisibleContinents } = useMemo(() => {
    let open = earthState.openCount;
    let total = earthState.totalCount;
    for (const state of visibleGuildPlanets) {
      open += state.openCount;
      total += state.totalCount;
    }
    return { totalOpenContinents: open, totalVisibleContinents: total };
  }, [earthState, visibleGuildPlanets]);

  const boardedMascotIds = useMemo(
    () => new Set(crew.boardedCrew.map((m) => m.id)),
    [crew.boardedCrew],
  );
  const isEarthPartnersBoarded =
    boardedMascotIds.has("pingu") && boardedMascotIds.has("pully");

  const activeKey = selectedPlanetKey ?? internalSelected;
  const activeGuildState =
    visibleGuildPlanets.find((state) => state.planet.key === activeKey) ?? null;
  const isEarthSelected = !activeGuildState;
  const handleEarthMapAction = onOpenEarthMap ?? onOpenEarthGlobe;

  const fallbackGuildState =
    visibleGuildPlanets.find((state) => state.openCount > 0) ??
    visibleGuildPlanets[0] ??
    resolvedByPlanet.secura;
  const shipTargetPlanetState = activeGuildState ?? fallbackGuildState;

  function handleSelect(key: PlanetKey) {
    if (activeZoomPan.wasDragged()) return;
    playCompassClick();
    setInternalSelected(key);
    onSelectPlanet?.(key);
  }

  function handleKeyActivate(
    event: KeyboardEvent<SVGGElement>,
    action: () => void,
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      action();
    }
  }

  function handleShelterClick() {
    if (activeZoomPan.wasDragged()) return;
    if (onOpenShelter) {
      onOpenShelter();
    } else {
      window.location.assign("/shelter?from=starsea&return=/");
    }
  }

  function handleVoyageClick(planetKey?: GuildPlanetKey | string) {
    if (activeZoomPan.wasDragged()) return;
    const resolvedTarget = isGuildPlanetKey(planetKey)
      ? planetKey
      : (shipTargetPlanetState.planet.key as GuildPlanetKey);
    if (onOpenVoyage) {
      onOpenVoyage(resolvedTarget);
    } else {
      window.location.assign(`/planets/${resolvedTarget}`);
    }
  }

  // Compute Protocola route geometry from Stone Warp Gate to each visible guild planet
  const routeMap = useMemo(
    () =>
      visibleGuildPlanets.map((state) => {
        const { planet } = state;
        const { cx, cy, radius, routeCtrlOffset } = planet.starSea;
        const angle = Math.atan2(cy - WARP_GATE_Y, cx - WARP_GATE_X);
        const startX = WARP_GATE_X + Math.cos(angle) * 16;
        const startY = WARP_GATE_Y + Math.sin(angle) * 16;
        const endX = cx - Math.cos(angle) * (radius + 11);
        const endY = cy - Math.sin(angle) * (radius + 11);
        const ctrlX = (startX + endX) / 2 + routeCtrlOffset.dx;
        const ctrlY = (startY + endY) / 2 + routeCtrlOffset.dy;
        const d = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;
        const shipPt = evalQuadBezier(
          0.52,
          startX,
          startY,
          ctrlX,
          ctrlY,
          endX,
          endY,
        );
        const waypoints = [0.27, 0.74].map((t) =>
          evalQuadBezier(t, startX, startY, ctrlX, ctrlY, endX, endY),
        );
        return { state, planet, d, shipPt, waypoints };
      }),
    [visibleGuildPlanets],
  );

  const activeRoute =
    routeMap.find(
      (r) => r.planet.key === shipTargetPlanetState.planet.key,
    ) ?? routeMap[0];

  const earthDegreeTicks = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => {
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
      }),
    [],
  );

  // Layer 1: 12-division ecliptic ticks
  const zodiacTicks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const rad = (idx * 30 * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        return {
          idx,
          x1: EARTH_X + cos * 316,
          y1: EARTH_Y + sin * 189,
          x2: EARTH_X + cos * 332,
          y2: EARTH_Y + sin * 199,
        };
      }),
    [],
  );

  const earthGitContinent = earthState.continents.find(
    (c) => c.realmKey === "git",
  );
  const earthNetworkContinent = earthState.continents.find(
    (c) => c.realmKey === "network",
  );
  const earthQuickDomains = useMemo(
    () =>
      EARTH_DOMAINS.filter(
        (d) =>
          d.id !== "astrolabe-ring" &&
          d.id !== "mercenary-harbor",
      ),
    [],
  );

  return (
    <section
      data-qa="scr-portal-01-starsea"
      aria-label="컴파즈 성해 지도 (CompaZ Star Sea Map)"
      className="absolute inset-0 h-full w-full overflow-hidden bg-[#0d1b24] select-none"
    >
      {/* 100% Full-Bleed Zoom/Pan 16:9 Astronomical Atlas Canvas Stage */}
      <div
        ref={activeZoomPan.viewportRef as RefObject<HTMLDivElement | null>}
        {...activeZoomPan.handlers}
        className={`absolute inset-0 overflow-hidden bg-[#0d1b24] touch-none select-none ${
          activeZoomPan.zoom > 1
            ? activeZoomPan.isPanning
              ? "cursor-grabbing"
              : "cursor-grab"
            : ""
        }`}
      >
        <div
          className={`absolute inset-0 flex items-center justify-center ${
            activeZoomPan.isPanning ? "" : "transition-transform duration-200 ease-out"
          }`}
          style={{
            transform: `translate3d(${activeZoomPan.pan.x}px, ${activeZoomPan.pan.y}px, 0) scale(${activeZoomPan.zoom})`,
            transformOrigin: "center center",
          }}
        >
          {/* Single Centered 1376/768 Aspect-Locked Stage (80%+ viewport utilization matching Earth/Planet 2D Atlas) */}
          <div
            className="relative shrink-0 overflow-hidden bg-[#0d1b24] shadow-[0_18px_60px_rgba(0,0,0,0.68)] ring-1 ring-[#c9a252]/38"
            style={{
              width: "min(98vw, calc((100dvh - 56px) * 1376 / 768))",
              height: "min(calc(100dvh - 56px), calc(98vw * 768 / 1376))",
              aspectRatio: "1376 / 768",
            }}
          >
            {/* Illustrated Medieval Celestial Atlas Background */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/star-sea-atlas-bg.webp"
              alt=""
              aria-hidden="true"
              draggable={false}
              fetchPriority="high"
              decoding="sync"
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
              className="pointer-events-none absolute inset-2 rounded-lg border border-[#c9a252]/38 shadow-[inset_0_0_24px_rgba(13,27,36,0.45)] sm:inset-3"
            />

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
            <linearGradient
              id="starsea-rekcah-hull"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#9c6632" />
              <stop offset="52%" stopColor="#653c19" />
              <stop offset="100%" stopColor="#2e190a" />
            </linearGradient>
            <linearGradient
              id="starsea-rekcah-sail"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#fbf4e3" />
              <stop offset="58%" stopColor="#ebd9b7" />
              <stop offset="100%" stopColor="#c5a46b" />
            </linearGradient>
            <linearGradient
              id="starsea-rekcah-sail-back"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#eee2ca" />
              <stop offset="100%" stopColor="#ae8d57" />
            </linearGradient>
            <radialGradient
              id="starsea-rekcah-lantern"
              cx="50%"
              cy="50%"
              r="50%"
            >
              <stop offset="0%" stopColor="#fff8d6" />
              <stop offset="48%" stopColor="rgba(244, 200, 102, 0.72)" />
              <stop offset="100%" stopColor="rgba(201, 162, 82, 0)" />
            </radialGradient>
            <linearGradient
              id="starsea-parchment-band"
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#f4ebd9" />
              <stop offset="100%" stopColor="#e5d6b8" />
            </linearGradient>
            <linearGradient
              id="starsea-brass-ring"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#f4ebd9" />
              <stop offset="45%" stopColor="#c9a252" />
              <stop offset="100%" stopColor="#8d6528" />
            </linearGradient>
            <filter
              id="starsea-plate-shadow"
              x="-14%"
              y="-20%"
              width="128%"
              height="150%"
            >
              <feDropShadow
                dx="0"
                dy="3"
                stdDeviation="2.6"
                floodColor="#070e13"
                floodOpacity="0.68"
              />
            </filter>
            <clipPath id="starsea-earth-clip">
              <circle cx={0} cy={0} r={EARTH_R} />
            </clipPath>
            <radialGradient
              id="starsea-sphere-highlight"
              cx="30%"
              cy="26%"
              r="58%"
            >
              <stop offset="0%" stopColor="#fff4d6" stopOpacity="0.30" />
              <stop offset="48%" stopColor="#f0c97a" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#f0c97a" stopOpacity="0" />
            </radialGradient>
            <radialGradient
              id="starsea-sphere-terminator"
              cx="34%"
              cy="30%"
              r="72%"
            >
              <stop offset="0%" stopColor="#070d12" stopOpacity="0" />
              <stop offset="60%" stopColor="#070d12" stopOpacity="0.14" />
              <stop offset="86%" stopColor="#050a0e" stopOpacity="0.46" />
              <stop offset="100%" stopColor="#03070a" stopOpacity="0.68" />
            </radialGradient>
            <clipPath id="starsea-mascot-medal-clip">
              <circle cx={0} cy={0} r={8.5} />
            </clipPath>
            {GUILD_PLANETS_LIST.map((planet) => (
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
            {GUILD_PLANETS_LIST.map((planet) => (
              <clipPath
                key={`clip-${planet.key}`}
                id={`starsea-clip-${planet.key}`}
              >
                <circle cx={0} cy={0} r={planet.starSea.radius} />
              </clipPath>
            ))}
          </defs>

          {/* Layer 1: Cartographic Ecliptic Guide, 12-Division Zodiac Ticks & Rhumb Lines */}
          <g pointerEvents="none">
            <g opacity="0.42">
              <ellipse
                cx={EARTH_X}
                cy={EARTH_Y}
                rx={324}
                ry={194}
                fill="none"
                stroke="#c9a252"
                strokeOpacity="0.44"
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
              {zodiacTicks.map((tick) => (
                <line
                  key={tick.idx}
                  x1={tick.x1.toFixed(1)}
                  y1={tick.y1.toFixed(1)}
                  x2={tick.x2.toFixed(1)}
                  y2={tick.y2.toFixed(1)}
                  stroke="#c9a252"
                  strokeOpacity="0.52"
                  strokeWidth="0.9"
                />
              ))}
            </g>
            {/* 6-Planet Rhumb Lines from Earth */}
            {visibleGuildPlanets.map(({ planet }) => (
              <line
                key={`rhumb-${planet.key}`}
                x1={EARTH_X}
                y1={EARTH_Y}
                x2={planet.starSea.cx}
                y2={planet.starSea.cy}
                stroke="#c9a252"
                strokeOpacity="0.2"
                strokeWidth="0.7"
                strokeDasharray="2 7"
              />
            ))}
          </g>

          {/* Layer 2: Protocola Star Routes (성간 항로 · 프로토콜라) */}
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

          {/* Layer 3: 6 Guild Planet Constellations (호버·선택 시 황동 별자리 투영) */}
          {visibleGuildPlanets.map(({ planet }) => {
            const key = planet.key as GuildPlanetKey;
            const isActive = activeKey === key || hoveredKey === key;
            return (
              <StarSeaConstellation
                key={`constellation-${key}`}
                planetKey={key}
                cx={planet.starSea.cx}
                cy={planet.starSea.cy}
                radius={planet.starSea.radius}
                active={isActive}
                accentColor={planet.palette.accent}
                showLabel
              />
            );
          })}

          {/* Protocola Cartographic Cartouche Ribbon */}
          <g
            pointerEvents="none"
            transform="translate(480, 492)"
            filter="url(#starsea-plate-shadow)"
          >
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
            <line
              x1={-105}
              y1={0}
              x2={-94}
              y2={0}
              stroke="#c9a252"
              strokeWidth="1"
            />
            <line
              x1={94}
              y1={0}
              x2={105}
              y2={0}
              stroke="#c9a252"
              strokeWidth="1"
            />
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

          {/* Layer 4: Central Earth (지구 · 비나리아 대양) — Antique Cartographic Medallion */}
          <g
            role="button"
            tabIndex={0}
            aria-label="지구 · 공통 기초 (비나리아 대양 · 아스트롤라베 환성)"
            aria-pressed={isEarthSelected}
            transform={`translate(${EARTH_X}, ${EARTH_Y})`}
            onClick={() => handleSelect("earth")}
            onKeyDown={(e) => handleKeyActivate(e, () => handleSelect("earth"))}
            onMouseEnter={() => setHoveredKey("earth")}
            onMouseLeave={() =>
              setHoveredKey((k) => (k === "earth" ? null : k))
            }
            className="cursor-pointer outline-none"
          >
            <title>
              지구 (Earth · 공통 기초 · 비나리아 대양 · 아스트롤라베 환성)
            </title>
            <circle r={76} fill="url(#starsea-earth-halo)" pointerEvents="none" />

            {/* Outer Engraved Brass Armillary Ring & Degree Ticks */}
            <circle
              r={EARTH_R + 12}
              fill="none"
              stroke={
                isEarthSelected || hoveredKey === "earth"
                  ? "#f4d88c"
                  : isEarthPartnersBoarded
                    ? "#e5be69"
                    : "#c9a252"
              }
              strokeOpacity={
                isEarthSelected || hoveredKey === "earth" ? 0.92 : 0.62
              }
              strokeWidth={
                isEarthSelected || isEarthPartnersBoarded ? 1.55 : 1.05
              }
            />
            <circle
              r={EARTH_R + 6}
              fill="none"
              stroke={isEarthPartnersBoarded ? "#7ee3ca" : "#c9a252"}
              strokeOpacity={
                isEarthSelected || hoveredKey === "earth" ? 0.85 : 0.5
              }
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

            {/* Painterly Earth 2D Atlas Texture (IMP-04) + Graticule + Spherical Shading */}
            <g clipPath="url(#starsea-earth-clip)">
              <image
                href={PLANETS_CONFIG.earth.atlas2d.mapImage}
                x={-EARTH_R * 1.16}
                y={-EARTH_R * 1.16}
                width={EARTH_R * 2.32}
                height={EARTH_R * 2.32}
                preserveAspectRatio="xMidYMid slice"
                opacity="0.92"
              />
              <ellipse
                cx={0}
                cy={0}
                rx={EARTH_R}
                ry={17}
                fill="none"
                stroke="#f4ebd9"
                strokeOpacity="0.18"
                strokeWidth="0.7"
              />
              <ellipse
                cx={0}
                cy={0}
                rx={18}
                ry={EARTH_R}
                fill="none"
                stroke="#f4ebd9"
                strokeOpacity="0.16"
                strokeWidth="0.7"
              />
              <line
                x1={-EARTH_R}
                y1={0}
                x2={EARTH_R}
                y2={0}
                stroke="#c9a252"
                strokeOpacity="0.24"
                strokeWidth="0.7"
              />
              <line
                x1={0}
                y1={-EARTH_R}
                x2={0}
                y2={EARTH_R}
                stroke="#c9a252"
                strokeOpacity="0.24"
                strokeWidth="0.7"
              />
              <circle r={EARTH_R} fill="url(#starsea-sphere-highlight)" />
              <circle r={EARTH_R} fill="url(#starsea-sphere-terminator)" />
              <circle
                r={EARTH_R - 1.2}
                fill="none"
                stroke="#7ee3ca"
                strokeOpacity={isEarthSelected || hoveredKey === "earth" ? 0.55 : 0.32}
                strokeWidth="2.2"
              />

              {/* Polar Ice Caps (북극 Git · 남극 Ping9) */}
              <ellipse
                cx={0}
                cy={-42}
                rx={27}
                ry={10}
                fill="#ebe7dc"
                fillOpacity="0.82"
              />
              <ellipse
                cx={0}
                cy={43}
                rx={29}
                ry={10}
                fill="#ebe7dc"
                fillOpacity="0.82"
              />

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
              <circle
                cx={0}
                cy={0}
                r={4.5}
                fill="none"
                stroke="#f4ebd9"
                strokeOpacity="0.7"
                strokeWidth="0.7"
              />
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
                stroke={
                  isEarthSelected || hoveredKey === "earth"
                    ? "#f4d88c"
                    : "#c9a252"
                }
                strokeWidth={isEarthSelected ? 1.6 : 1.15}
              />
              <path
                d="M -75 -12 Q -75 -16 -71 -16 L 71 -16 Q 75 -16 75 -12 L 75 1 L -75 1 Z"
                fill="url(#starsea-parchment-band)"
              />
              <line
                x1={-75}
                y1={1}
                x2={75}
                y2={1}
                stroke="#b8873c"
                strokeWidth="0.9"
              />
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
              <rect
                x={37}
                y={-13.5}
                width={34}
                height={12.5}
                rx={6.25}
                fill="#1b4d42"
                stroke="#7ee3ca"
                strokeWidth="0.7"
              />
              <text
                x={54}
                y={-4.8}
                textAnchor="middle"
                fill="#e9fff8"
                fontSize="7.4"
                fontWeight="700"
              >
                {isEarthPartnersBoarded ? "완주 ✦" : "운영 중"}
              </text>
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

          {/* Layer 6: Orbiting Shelter Moon: 성좌의 틈 (Astral Fold) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="성좌의 틈 · 컴파즈 쉘터 (어디서든 귀환 포털로 이동)"
            transform={`translate(${SHELTER_X}, ${SHELTER_Y})`}
            onClick={handleShelterClick}
            onKeyDown={(e) => handleKeyActivate(e, handleShelterClick)}
            onMouseEnter={() => setHoveredKey("shelter")}
            onMouseLeave={() =>
              setHoveredKey((k) => (k === "shelter" ? null : k))
            }
            className="cursor-pointer outline-none"
          >
            <title>성좌의 틈 · 컴파즈 쉘터 (어디서든 귀환 포털로 이동)</title>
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
            <path
              d="M 3 -11 A 11 11 0 0 1 3 11 A 7.6 11 0 0 0 3 -11 Z"
              fill="#122633"
              fillOpacity="0.52"
            />
            <path
              d="M -14 -12 L -12.5 -16 L -11 -12 L -7 -10.5 L -11 -9 L -12.5 -5 L -14 -9 L -18 -10.5 Z"
              fill="#f4ebd9"
              opacity="0.88"
            />
            <g
              transform="translate(-44, -22)"
              filter="url(#starsea-plate-shadow)"
            >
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
              <text
                textAnchor="middle"
                y={3}
                fill="#f4ebd9"
                fontSize="8.8"
                fontWeight="700"
              >
                성좌의 틈 · 쉘터
              </text>
            </g>
            {hoveredKey === "shelter" && (
              <g transform="translate(-44, -40)" pointerEvents="none">
                <rect
                  x={-58}
                  y={-8}
                  width={116}
                  height={16}
                  rx={8}
                  fill="#17120c"
                  fillOpacity="0.96"
                  stroke="#c9a252"
                  strokeWidth="0.8"
                />
                <text
                  textAnchor="middle"
                  y={2.8}
                  fill="#f0c97a"
                  fontSize="7.4"
                  fontWeight="600"
                >
                  어디서든 귀환 포털로 이동
                </text>
              </g>
            )}
          </g>

          {/* Layer 8 (positioned above routes/earth): Medieval Star-Sea Sailing Ship 리카호 */}
          {activeRoute &&
            (() => {
              const isRekcahHovered = hoveredKey === "rekcah";
              const targetPlanet = shipTargetPlanetState.planet;
              const shipFacingLeft = targetPlanet.starSea.cx < WARP_GATE_X;
              return (
                <g
                  role="button"
                  tabIndex={0}
                  aria-label={`리카호 (Rekcah) — ${targetPlanet.name} 항로 항해 중`}
                  style={{
                    transform: `translate(${activeRoute.shipPt.x.toFixed(1)}px, ${activeRoute.shipPt.y.toFixed(1)}px)`,
                  }}
                  onClick={() => handleVoyageClick(targetPlanet.key)}
                  onKeyDown={(e) =>
                    handleKeyActivate(e, () =>
                      handleVoyageClick(targetPlanet.key),
                    )
                  }
                  onMouseEnter={() => setHoveredKey("rekcah")}
                  onMouseLeave={() =>
                    setHoveredKey((k) => (k === "rekcah" ? null : k))
                  }
                  className="cursor-pointer outline-none transition-transform duration-500 ease-out motion-reduce:transition-none"
                >
                  <title>{`리카호 (Rekcah) · 클릭하여 ${targetPlanet.name}으로 출항`}</title>

                  <circle
                    r={isRekcahHovered ? 31 : 27}
                    fill="url(#starsea-rekcah-halo)"
                    pointerEvents="none"
                  />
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
                  <g
                    pointerEvents="none"
                    stroke={isRekcahHovered ? "#f4ebd9" : "#c9a252"}
                    strokeOpacity="0.82"
                    strokeWidth="1"
                  >
                    <line x1={0} y1={-22.5} x2={0} y2={-19.5} />
                    <line x1={0} y1={19.5} x2={0} y2={22.5} />
                    <line x1={-22.5} y1={0} x2={-19.5} y2={0} />
                    <line x1={19.5} y1={0} x2={22.5} y2={0} />
                  </g>

                  <g transform={shipFacingLeft ? "scale(-1, 1)" : undefined}>
                    <g className="voyage-ship-bob">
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
                      <path
                        d="M -15 4.2 L -14.4 2.8 L -13.8 4.2 L -12.4 4.8 L -13.8 5.4 L -14.4 6.8 L -15 5.4 L -16.4 4.8 Z"
                        fill="#f4ebd9"
                        className="compaz-star-twinkle"
                      />
                      <circle
                        cx={-12}
                        cy={11.5}
                        r={0.9}
                        fill="#f4d88c"
                        opacity="0.78"
                      />
                      <g
                        stroke="#d8b97c"
                        strokeOpacity="0.48"
                        strokeWidth="0.6"
                        fill="none"
                      >
                        <line x1={0.5} y1={-13.5} x2={15.8} y2={-0.6} />
                        <line x1={0.5} y1={-13.5} x2={-11.2} y2={1.2} />
                        <line x1={6.8} y1={-9.6} x2={15.8} y2={-0.6} />
                        <line x1={-6.4} y1={-7.8} x2={-11.8} y2={0.6} />
                      </g>
                      <line
                        x1={9.2}
                        y1={3.2}
                        x2={16.5}
                        y2={-0.8}
                        stroke="#d4af64"
                        strokeWidth="1.15"
                        strokeLinecap="round"
                      />
                      <line
                        x1={-6.4}
                        y1={-8.2}
                        x2={-6.4}
                        y2={2.6}
                        stroke="#c9a252"
                        strokeWidth="0.9"
                      />
                      <line
                        x1={6.8}
                        y1={-10}
                        x2={6.8}
                        y2={2.8}
                        stroke="#d4af64"
                        strokeWidth="1"
                      />
                      <line
                        x1={0.5}
                        y1={-14.2}
                        x2={0.5}
                        y2={3}
                        stroke="#ebd39f"
                        strokeWidth="1.25"
                      />
                      <line
                        x1={-4.6}
                        y1={-11.2}
                        x2={5.8}
                        y2={-11.2}
                        stroke="#c9a252"
                        strokeWidth="0.95"
                        strokeLinecap="round"
                      />
                      <path
                        d="M -9.2 -7.4 Q -4.6 -5.2 -5.2 1.8 Q -7.8 1.2 -10.2 2 Q -8.4 -3 -9.2 -7.4 Z"
                        fill="url(#starsea-rekcah-sail-back)"
                        stroke="#9e7334"
                        strokeWidth="0.65"
                      />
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
                      <path
                        d="M -4.4 -11.2 Q 0.8 -12.1 5.4 -11.2 Q 9.2 -4.8 5.6 2.2 Q 0.6 1 -4.8 2.3 Q -1.6 -4.6 -4.4 -11.2 Z"
                        fill="url(#starsea-rekcah-sail)"
                        stroke="#9a6b2f"
                        strokeWidth="0.8"
                      />
                      <g transform="translate(1.2, -4.5)" pointerEvents="none">
                        <circle
                          r={2.45}
                          fill="none"
                          stroke="#9a6b2f"
                          strokeOpacity="0.72"
                          strokeWidth="0.55"
                        />
                        <path
                          d="M 0 -3.4 L 0.75 -0.75 L 3.4 0 L 0.75 0.75 L 0 3.4 L -0.75 0.75 L -3.4 0 L -0.75 -0.75 Z"
                          fill="#b8873c"
                          stroke="#6e4a1b"
                          strokeWidth="0.25"
                        />
                        <circle r={0.65} fill="#fbf4e3" />
                      </g>
                      <path
                        d="M 0.5 -14.4 Q 4.4 -15.6 8.2 -13.9 Q 4.8 -12.8 0.5 -12.6 Z"
                        fill="#3d8c7c"
                        stroke="#d4af64"
                        strokeWidth="0.45"
                      />
                      <circle cx={0.5} cy={-14.4} r={0.9} fill="#f4d88c" />
                      <path
                        d="M -13.4 0.6 L -8.4 1.3 L -6.6 2.9 L 9.8 2.9 L 13.6 1.5 L 10.6 8.9 Q 0 11.1 -10.8 8.9 Z"
                        fill="url(#starsea-rekcah-hull)"
                        stroke="#c9a252"
                        strokeWidth="1.05"
                        strokeLinejoin="round"
                      />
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
                      <circle cx={-5.2} cy={5.8} r={0.8} fill="#f0c97a" />
                      <circle cx={0.2} cy={6.2} r={0.8} fill="#f0c97a" />
                      <circle cx={5.4} cy={5.8} r={0.8} fill="#f0c97a" />
                      <g className="voyage-lantern-glow" pointerEvents="none">
                        <circle
                          cx={-13}
                          cy={-0.7}
                          r={3.6}
                          fill="url(#starsea-rekcah-lantern)"
                        />
                        <circle
                          cx={-13}
                          cy={-0.7}
                          r={1.15}
                          fill="#fff8d6"
                          stroke="#c9a252"
                          strokeWidth="0.4"
                        />
                        <circle
                          cx={12.4}
                          cy={0.3}
                          r={2.8}
                          fill="url(#starsea-rekcah-lantern)"
                        />
                        <circle
                          cx={12.4}
                          cy={0.3}
                          r={0.95}
                          fill="#fff8d6"
                          stroke="#c9a252"
                          strokeWidth="0.35"
                        />
                      </g>
                    </g>
                  </g>

                  <g
                    transform="translate(0, 31)"
                    filter="url(#starsea-plate-shadow)"
                  >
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
                    <path
                      d="M -47 -7.5 Q -47 -10.5 -44 -10.5 L 44 -10.5 Q 47 -10.5 47 -7.5 L 47 0.8 L -47 0.8 Z"
                      fill="url(#starsea-parchment-band)"
                    />
                    <line
                      x1={-47}
                      y1={0.8}
                      x2={47}
                      y2={0.8}
                      stroke="#b8873c"
                      strokeWidth="0.75"
                    />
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
                      {targetPlanet.shortName} 항로 · 출항
                    </text>
                  </g>
                </g>
              );
            })()}

          {/* Layer 7: 6 Guild Planets — Unique Terrain Glyphs + Mascot Medals */}
          {visibleGuildPlanets.map((state) => {
            const { planet, openCount, totalCount } = state;
            const key = planet.key as GuildPlanetKey;
            const { cx, cy, radius, ringTilt } = planet.starSea;
            const isSelected = activeKey === key;
            const isHovered = hoveredKey === key;
            const highlight = isSelected || isHovered;
            const guildMasterName = getGuildMasterName(planet);
            const mascot = planet.mascots[0] ?? null;
            const isMascotBoarded = mascot
              ? boardedMascotIds.has(mascot.id)
              : false;
            const allHiddenAdmin =
              state.isAdminView &&
              state.continents.length > 0 &&
              state.continents.every((c) => c.isHidden);
            const statusText = allHiddenAdmin
              ? "숨김"
              : openCount > 0
                ? `${openCount}/${totalCount}`
                : "예정";
            const rx = radius + 15;
            const ry = Math.round(radius * 0.34);

            return (
              <g
                key={key}
                role="button"
                tabIndex={0}
                data-qa="ui-portal-01-planet-node"
                data-qa-key={key}
                aria-label={`${planet.name} (${planet.guildName} · 길드장 ${guildMasterName} · ${totalCount}개 대륙 중 ${openCount}개 운영 중)`}
                aria-pressed={isSelected}
                transform={`translate(${cx}, ${cy})`}
                onClick={() => handleSelect(key)}
                onKeyDown={(e) =>
                  handleKeyActivate(e, () => handleSelect(key))
                }
                onMouseEnter={() => {
                  setHoveredKey(key);
                  if (typeof window !== "undefined") {
                    const img = new window.Image();
                    img.src = `/images/planets/planet-map-${key}.webp`;
                  }
                }}
                onFocus={() => {
                  if (typeof window !== "undefined") {
                    const img = new window.Image();
                    img.src = `/images/planets/planet-map-${key}.webp`;
                  }
                }}
                onMouseLeave={() =>
                  setHoveredKey((k) => (k === key ? null : k))
                }
                className="cursor-pointer outline-none"
              >
                <title>{`${planet.name} (${planet.englishName}) · ${planet.guildName} · 길드장 ${guildMasterName}`}</title>

                {/* Subtle Compass Halo Ring */}
                <circle
                  r={radius + 9}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : "#c9a252"}
                  strokeOpacity={highlight ? 0.78 : 0.3}
                  strokeWidth={highlight ? 1.3 : 0.85}
                  strokeDasharray={highlight ? "4 3" : "2 5"}
                />

                {/* Back Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 1 ${rx} 0`}
                  transform={`rotate(${ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : planet.palette.ringStroke}
                  strokeOpacity={0.55}
                  strokeWidth="1.35"
                />

                {/* Planet Sphere Base */}
                <circle
                  r={radius}
                  fill={`url(#starsea-planet-${key})`}
                  stroke={highlight ? "#f4d88c" : "#c9a252"}
                  strokeWidth={highlight ? 2.2 : 1.5}
                />

                {/* Clipped Planet 2D Atlas Texture (IMP-04) + Fallback Terrain + Spherical Shading */}
                <g clipPath={`url(#starsea-clip-${key})`}>
                  <StarSeaPlanetSurface
                    planetKey={key}
                    radius={radius}
                    landFill={planet.palette.landFill}
                    landStroke={planet.palette.landStroke}
                    cloudFill={planet.palette.cloudFill}
                    accent={planet.palette.accent}
                    highlighted={highlight}
                  />
                  <image
                    href={planet.atlas2d.mapImage}
                    x={-radius * 1.14}
                    y={-radius * 1.14}
                    width={radius * 2.28}
                    height={radius * 2.28}
                    preserveAspectRatio="xMidYMid slice"
                    opacity="0.94"
                  />
                  {/* Subtle Cartographic Graticule */}
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={radius}
                    ry={radius * 0.34}
                    fill="none"
                    stroke="#f4ebd9"
                    strokeOpacity="0.14"
                    strokeWidth="0.6"
                  />
                  <ellipse
                    cx={0}
                    cy={0}
                    rx={radius * 0.36}
                    ry={radius}
                    fill="none"
                    stroke="#f4ebd9"
                    strokeOpacity="0.12"
                    strokeWidth="0.6"
                  />
                  <circle r={radius} fill="url(#starsea-sphere-highlight)" />
                  <circle r={radius} fill="url(#starsea-sphere-terminator)" />
                  <circle r={radius} fill="url(#starsea-sphere-shade)" />
                  <circle
                    r={radius - 1.1}
                    fill="none"
                    stroke={planet.palette.accent}
                    strokeOpacity={highlight ? 0.62 : 0.36}
                    strokeWidth="2.1"
                  />
                </g>

                {/* Front Half of Tilted Brass Orbit Ring */}
                <path
                  d={`M ${-rx} 0 A ${rx} ${ry} 0 0 0 ${rx} 0`}
                  transform={`rotate(${ringTilt})`}
                  fill="none"
                  stroke={highlight ? "#f4d88c" : planet.palette.ringStroke}
                  strokeOpacity={0.92}
                  strokeWidth={highlight ? 1.85 : 1.35}
                />

                {/* Planet Mascot Mini Portrait Medal (Top-Right of Orb) */}
                {mascot && (
                  <g
                    transform={`translate(${(radius * 0.82).toFixed(1)}, ${(-radius * 0.74).toFixed(1)})`}
                    pointerEvents="none"
                  >
                    {isMascotBoarded && (
                      <circle
                        r={12.2}
                        fill="#f4d88c"
                        fillOpacity="0.22"
                      />
                    )}
                    <circle
                      r={9.8}
                      fill="#0d1b24"
                      stroke={isMascotBoarded ? "#f4d88c" : "#9c8764"}
                      strokeWidth={isMascotBoarded ? 1.65 : 1.05}
                    />
                    <image
                      href={mascot.image}
                      x={-8.5}
                      y={-8.5}
                      width={17}
                      height={17}
                      preserveAspectRatio="xMidYMid slice"
                      clipPath="url(#starsea-mascot-medal-clip)"
                      opacity={isMascotBoarded ? 1 : 0.72}
                    />
                    {isMascotBoarded && (
                      <g transform="translate(7.2, 6.8)">
                        <circle
                          r={4.2}
                          fill="#16473d"
                          stroke="#7ee3ca"
                          strokeWidth="0.9"
                        />
                        <path
                          d="M -1.8 0.1 L -0.4 1.5 L 2 -1.3"
                          fill="none"
                          stroke="#e7fff8"
                          strokeWidth="1.05"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </g>
                    )}
                  </g>
                )}

                {/* 2-Tier Antique Parchment / Deep-Navy Brass Nameplate */}
                <g
                  transform={`translate(0, ${radius + 23})`}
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
                  <path
                    d="M -71 -11 Q -71 -15 -67 -15 L 67 -15 Q 71 -15 71 -11 L 71 1 L -71 1 Z"
                    fill="url(#starsea-parchment-band)"
                  />
                  <line
                    x1={-71}
                    y1={1}
                    x2={71}
                    y2={1}
                    stroke="#b8873c"
                    strokeWidth="0.85"
                  />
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
                  <rect
                    x={37}
                    y={-12.5}
                    width={30}
                    height={11.5}
                    rx={5.75}
                    fill={
                      allHiddenAdmin
                        ? "#2b241d"
                        : openCount > 0
                          ? "#1b4d42"
                          : "#3a2a19"
                    }
                    stroke={
                      allHiddenAdmin
                        ? "#9a8a71"
                        : openCount > 0
                          ? "#7ee3ca"
                          : "#c9a252"
                    }
                    strokeWidth="0.65"
                  />
                  <text
                    x={52}
                    y={-4.3}
                    textAnchor="middle"
                    fill={openCount > 0 && !allHiddenAdmin ? "#e9fff8" : "#f4ebd9"}
                    fontSize="7.4"
                    fontWeight="700"
                  >
                    {statusText}
                  </text>
                  <text
                    textAnchor="middle"
                    y={12.5}
                    fill="#ede2cc"
                    fontSize="8.3"
                    fontWeight="600"
                  >
                    {planet.guildName} · {guildMasterName}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Topmost Interactive Layer: Ancient Stone Warp Gate (rendered AFTER Earth/Shelter/Rekcah/Planets so nothing intercepts clicks) */}
          <StarSeaWarpGate
            x={WARP_GATE_X}
            y={WARP_GATE_Y}
            active={
              warpGateHovered ||
              hoveredKey === "rekcah" ||
              !isEarthSelected
            }
            targetPlanetName={shipTargetPlanetState.planet.name}
            onActivate={() =>
              handleVoyageClick(shipTargetPlanetState.planet.key)
            }
            onHoverChange={setWarpGateHovered}
          />
        </svg>

            {/* Four Ornate Antique Brass Corner Brackets (pinned to 16:9 stage frame) */}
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
                className={`pointer-events-none absolute z-20 h-6 w-6 sm:h-8 sm:w-8 ${posClass}`}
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
                <circle
                  cx="6.5"
                  cy="6.5"
                  r="2.2"
                  fill="#c9a252"
                  stroke="#122633"
                  strokeWidth="0.8"
                />
              </svg>
            ))}
          </div>
        </div>
        <div
          aria-hidden="true"
          className="portal-slg-vignette pointer-events-none absolute inset-0"
        />
      </div>

      {/* Floating Top-Center Compact Astronomical Controls (positioned below PortalDashboard mode toggle, clear of left/right panels) */}
      <div className="pointer-events-none absolute top-[106px] left-1/2 z-20 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center justify-center px-2">
        <div className="pointer-events-auto inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-[#c9a252]/45 bg-[#0d1b24]/88 px-2.5 py-1 text-[10.5px] shadow-[0_8px_22px_rgba(0,0,0,0.55)] backdrop-blur-md">
          <span
            title="관리자 통제 기준 현재 개방된 대륙 수"
            className="hidden items-center gap-1 rounded-full border border-[#48a894]/45 bg-[#102724]/90 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#8de8d2] md:inline-flex"
          >
            <span>운영 중 대륙</span>
            <strong className="text-[#e7fff8]">
              {totalOpenContinents}/{totalVisibleContinents}
            </strong>
          </span>

          {/* Rekcah Crew Popover Trigger */}
          <div className="relative">
            <button
              ref={crewTriggerRef}
              type="button"
              data-qa="ui-portal-04-rekcah-crew-trigger"
              aria-expanded={crewPopoverOpen}
              aria-haspopup="dialog"
              onClick={() => setCrewPopoverOpen((prev) => !prev)}
              title="리카호 8파트너 승선 명부 열기"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-semibold transition cursor-pointer ${
                crewPopoverOpen
                  ? "border-[#f0c97a] bg-[#2a2013] text-[#fff3d2]"
                  : "border-[#c9a252]/60 bg-[#1b150e]/95 text-[#f0c97a] hover:border-[#f0c97a] hover:bg-[#2a2013]"
              }`}
            >
              <Sailboat className="h-3 w-3 text-[#7ee3ca]" />
              <span className="font-mono tabular-nums">
                리카호 ({crew.boardedCount}/{crew.totalCount})
              </span>
              {crew.boardedCrew.length > 0 && (
                <span className="hidden items-center -space-x-1.5 pl-0.5 sm:flex">
                  {crew.boardedCrew.slice(0, 4).map((member) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={member.id}
                      src={member.image}
                      alt={member.name}
                      title={`${member.name} 승선 완료`}
                      className="h-3.5 w-3.5 rounded-full border border-[#f0c97a] bg-[#121c21] object-contain"
                    />
                  ))}
                  {crew.boardedCrew.length > 4 && (
                    <span className="inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-[#c9a252]/60 bg-[#261c11] px-1 font-mono text-[8px] font-bold text-[#f0c97a]">
                      +{crew.boardedCrew.length - 4}
                    </span>
                  )}
                </span>
              )}
              <ChevronDown
                className={`h-3 w-3 transition-transform ${
                  crewPopoverOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <RekcahCrewPopover
              open={crewPopoverOpen}
              onClose={() => setCrewPopoverOpen(false)}
              crew={crew}
              triggerRef={crewTriggerRef}
              onLaunchVoyage={() =>
                handleVoyageClick(
                  activeGuildState?.planet.key ??
                    shipTargetPlanetState.planet.key,
                )
              }
            />
          </div>

          <button
            type="button"
            onClick={() => handleSelect("earth")}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold transition cursor-pointer ${
              isEarthSelected
                ? "border-[#c9a252] bg-[#f4ebd9] text-[#231911] shadow-sm"
                : "border-[#c9a252]/45 bg-[#122633]/90 text-[#ede2cc] hover:border-[#c9a252]"
            }`}
          >
            <Globe2 className="h-3 w-3 text-[#2d6a5e]" />
            <span>지구</span>
          </button>

          <button
            type="button"
            onClick={handleShelterClick}
            className="inline-flex items-center gap-1 rounded-full border border-[#c9a252]/55 bg-[#1d160e]/92 px-2 py-0.5 font-semibold text-[#f4ebd9] transition hover:border-[#f0c97a] hover:bg-[#2a2014] cursor-pointer"
          >
            <Sparkles className="h-3 w-3 text-[#c9a252]" />
            <span>쉘터</span>
          </button>
        </div>
      </div>

      {/* Standalone Zoom Controls (shown when StarSeaMap manages its own useAtlasZoomPan without external PortalDashboard controls) */}
      {showInternalZoomControls && (
        <div
          data-qa="ui-starsea-zoom-controls"
          className="absolute right-3.5 bottom-[78px] z-30 flex flex-col items-center gap-1 rounded-xl border border-[#c9a252]/50 bg-[#140f0b]/92 p-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md"
          role="group"
          aria-label="성해 지도 확대 축소"
        >
          <button
            type="button"
            onClick={() => internalZoomPan.applyZoom(internalZoomPan.zoom + 0.25)}
            disabled={internalZoomPan.zoom >= 2.5}
            title="지도 확대 (+)"
            aria-label="지도 확대"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c9a252]/30 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#c9a252]/20 disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={internalZoomPan.resetView}
            title="지도 배율 100% 초기화"
            aria-label="초기화"
            className="w-10 rounded-md py-0.5 text-center font-mono text-[10px] font-bold text-[#f0c97a] hover:bg-white/[0.08] cursor-pointer"
          >
            {Math.round(internalZoomPan.zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => internalZoomPan.applyZoom(internalZoomPan.zoom - 0.25)}
            disabled={internalZoomPan.zoom <= 1}
            title="지도 축소 (-)"
            aria-label="지도 축소"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#c9a252]/30 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#c9a252]/20 disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          {internalZoomPan.zoom > 1 && (
            <button
              type="button"
              onClick={internalZoomPan.resetView}
              title="원래 화면으로 복귀 (100%)"
              aria-label="원래 화면으로 복귀"
              className="inline-flex h-7 w-8 items-center justify-center rounded-lg border border-[#48a894]/40 bg-[#245b50]/35 text-[#7ee3ca] transition hover:border-[#7ee3ca] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Bottom-Left Collapsible Compact Briefing Overlay Card (prevents viewport overflow & right-panel/dock overlap) */}
      <aside
        data-qa="ui-starsea-briefing-card"
        aria-label="선택 행성 브리핑"
        className="pointer-events-auto absolute left-3 bottom-[78px] z-20 w-[calc(100vw-80px)] max-w-[420px] sm:left-3.5 sm:w-[430px] md:max-w-[460px] rounded-xl border border-[#c9a252]/55 bg-gradient-to-b from-[#122633]/94 to-[#0d1b24]/95 shadow-[0_14px_36px_rgba(0,0,0,0.68)] ring-1 ring-[#f4ebd9]/10 backdrop-blur-md overflow-hidden"
      >
        {/* Mobile Quick Planet Selector Chip Bar (< 768px) */}
        <div
          role="tablist"
          aria-label="행성 빠른 선택"
          className="flex items-center gap-1 overflow-x-auto border-b border-[#c9a252]/28 bg-[#0b1720]/90 px-2.5 py-1.5 md:hidden"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isEarthSelected}
            onClick={() => handleSelect("earth")}
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold transition cursor-pointer ${
              isEarthSelected
                ? "border-[#f0c97a] bg-[#f4ebd9] text-[#231911]"
                : "border-[#c9a252]/40 bg-[#122633] text-[#ede2cc]"
            }`}
          >
            <Globe2 className="h-2.5 w-2.5 text-[#2d6a5e]" />
            <span>지구</span>
          </button>
          {visibleGuildPlanets.map(({ planet, openCount, totalCount }) => {
            const isSelected = activeKey === planet.key;
            return (
              <button
                key={planet.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelect(planet.key)}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold transition cursor-pointer ${
                  isSelected
                    ? "border-[#f0c97a] bg-[#f4ebd9] text-[#231911]"
                    : "border-[#c9a252]/40 bg-[#122633] text-[#ede2cc]"
                }`}
              >
                <span>{planet.shortName}</span>
                <span
                  className={`font-mono text-[9px] tabular-nums ${
                    isSelected ? "text-[#5a4220]" : "text-[#c9b798]"
                  }`}
                >
                  {openCount}/{totalCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="max-h-[min(50dvh,360px)] overflow-y-auto px-3 py-2.5">
          {activeGuildState ? (
            (() => {
              const { planet, continents } = activeGuildState;
              const guildPlanetKey = planet.key as GuildPlanetKey;
              const guildMasterName = getGuildMasterName(planet);
              const mascot = planet.mascots[0] ?? null;
              const isMascotBoarded = mascot
                ? boardedMascotIds.has(mascot.id)
                : false;
              const guildRank = guildRanksByPlanet?.[guildPlanetKey];

              return (
                <div className="space-y-2">
                  {/* Compact Header Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            borderColor: planet.palette.accent,
                            color: planet.palette.accent,
                            backgroundColor: planet.palette.badgeBg,
                          }}
                        >
                          <Orbit className="h-2.5 w-2.5" />
                          {planet.guildName}
                        </span>
                        <h3 className="truncate font-display text-sm font-bold text-[#f4ebd9]">
                          {planet.name}
                        </h3>
                        <span className="font-mono text-[10px] text-[#c9b798]">
                          ({planet.englishName})
                        </span>
                      </div>
                      {!briefingExpanded && (
                        <p className="mt-1 line-clamp-1 text-[11px] text-[#d6c8ae]">
                          길드장 {guildMasterName} · {planet.overview}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      data-qa="ui-starsea-briefing-toggle"
                      aria-expanded={briefingExpanded}
                      onClick={() => setBriefingExpanded((prev) => !prev)}
                      title={briefingExpanded ? "브리핑 접기" : "행성 상세 펼치기"}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#c9a252]/45 bg-[#172530]/90 px-2 py-1 text-[10.5px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] cursor-pointer"
                    >
                      <span>{briefingExpanded ? "접기" : "상세"}</span>
                      {briefingExpanded ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronUp className="h-3 w-3" />
                      )}
                    </button>
                  </div>

                  {/* Expanded Details */}
                  {briefingExpanded && (
                    <div className="space-y-2 border-t border-[#c9a252]/25 pt-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#c9a252]/45 bg-[#1e1710] px-2 py-0.5 text-[10.5px] font-semibold text-[#f0c97a]">
                          <Users className="h-3 w-3" />
                          길드장 {guildMasterName}
                        </span>
                        {guildRank && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/50 bg-[#122e28] px-2 py-0.5 text-[10.5px] font-semibold text-[#9bf1db]">
                            <Shield className="h-3 w-3" />내 등급{" "}
                            {GUILD_RANK_LABELS[guildRank]}
                          </span>
                        )}
                        {mascot && (
                          <span
                            title={
                              isMascotBoarded
                                ? `${mascot.name} 리카호 승선 완료`
                                : `${mascot.name} — ${mascot.unlockCondition}`
                            }
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                              isMascotBoarded
                                ? "border-[#48a894]/65 bg-[#12302a] text-[#9df2dd]"
                                : "border-[#c9a252]/40 bg-[#171f26] text-[#d9c9ae]"
                            }`}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={mascot.image}
                              alt={mascot.name}
                              className={`h-3.5 w-3.5 rounded-full border object-contain ${
                                isMascotBoarded
                                  ? "border-[#f0c97a]"
                                  : "border-[#8c7a5f] grayscale opacity-75"
                              }`}
                            />
                            <span>
                              {mascot.name} ·{" "}
                              {isMascotBoarded ? "승선" : "마중 중"}
                            </span>
                          </span>
                        )}
                      </div>

                      <p className="text-[11.5px] leading-relaxed text-[#ede2cc]">
                        {planet.overview}
                      </p>

                      {/* Belonging Continents List */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        {continents.map((c) => {
                          const chipClass = `inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10.5px] font-semibold transition ${getContinentChipStyle(c)}`;
                          const statusLabel = CONTINENT_STATUS_LABELS[c.status];
                          const isLockedBlocked =
                            c.status === "locked" && !c.accessible;
                          const canOpen = c.accessible && Boolean(c.href);

                          const content = (
                            <>
                              <span
                                aria-hidden="true"
                                className="text-[10.5px] leading-none"
                              >
                                {c.landformIcon}
                              </span>
                              <span>{c.name}</span>
                              {isLockedBlocked && (
                                <Lock className="h-2.5 w-2.5 shrink-0 opacity-80" />
                              )}
                              <span className="text-[9.5px] opacity-85">
                                · {statusLabel}
                              </span>
                              {typeof c.progressPercent === "number" && (
                                <span className="rounded bg-[#0d1b24]/70 px-1 py-0.5 font-mono text-[9px] tabular-nums text-[#f0c97a]">
                                  {c.progressPercent}%
                                </span>
                              )}
                              {c.noticeBanner && (
                                <span
                                  title={c.noticeBanner}
                                  className="inline-flex items-center gap-0.5 text-[9.5px] text-[#f0c97a]"
                                >
                                  <Bell className="h-2.5 w-2.5 shrink-0" />
                                </span>
                              )}
                            </>
                          );

                          if (canOpen && c.href) {
                            return c.external ? (
                              <a
                                key={c.realmKey}
                                href={c.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={c.noticeBanner ?? c.subject}
                                className={chipClass}
                              >
                                {content}
                                <ArrowUpRight className="h-2.5 w-2.5 shrink-0" />
                              </a>
                            ) : (
                              <Link
                                key={c.realmKey}
                                href={c.href}
                                title={c.noticeBanner ?? c.subject}
                                className={chipClass}
                              >
                                {content}
                                <ArrowUpRight className="h-2.5 w-2.5 shrink-0" />
                              </Link>
                            );
                          }

                          return (
                            <span
                              key={c.realmKey}
                              title={c.noticeBanner ?? c.subject}
                              className={chipClass}
                            >
                              {content}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Compact Action Buttons Row */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <Link
                      href={planet.routePath}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#48a894]/60 bg-[#14322d] px-3 py-1.5 text-[11.5px] font-bold text-[#a7f2df] transition hover:border-[#7ee3ca] hover:bg-[#1b433c] whitespace-nowrap"
                    >
                      <Globe2 className="h-3.5 w-3.5" />
                      <span>행성 지도 열기</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleVoyageClick(guildPlanetKey)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#c9a252] bg-gradient-to-b from-[#b8873c] to-[#875e24] px-3 py-1.5 text-[11.5px] font-bold text-[#f4ebd9] shadow-sm transition hover:brightness-110 cursor-pointer whitespace-nowrap"
                    >
                      <Sailboat className="h-3.5 w-3.5" />
                      <span>리카호로 출항</span>
                    </button>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="space-y-2">
              {/* Compact Earth Header Row */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/55 bg-[#132f2a] px-2 py-0.5 text-[10px] font-bold text-[#7ee3ca]">
                      <Anchor className="h-2.5 w-2.5" />
                      공통 기초 · 운영 중
                    </span>
                    <h3 className="truncate font-display text-sm font-bold text-[#f4ebd9]">
                      지구 · Earth
                    </h3>
                  </div>
                  {!briefingExpanded && (
                    <p className="mt-1 line-clamp-1 text-[11px] text-[#d6c8ae]">
                      비나리아 대양 · 아스트롤라베 환성 — {PLANETS_CONFIG.earth.overview}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  data-qa="ui-starsea-briefing-toggle"
                  aria-expanded={briefingExpanded}
                  onClick={() => setBriefingExpanded((prev) => !prev)}
                  title={briefingExpanded ? "브리핑 접기" : "지구 상세 펼치기"}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#c9a252]/45 bg-[#172530]/90 px-2 py-1 text-[10.5px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] cursor-pointer"
                >
                  <span>{briefingExpanded ? "접기" : "상세"}</span>
                  {briefingExpanded ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronUp className="h-3 w-3" />
                  )}
                </button>
              </div>

              {/* Expanded Earth Details */}
              {briefingExpanded && (
                <div className="space-y-2 border-t border-[#c9a252]/25 pt-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                      isEarthPartnersBoarded
                        ? "border-[#48a894]/65 bg-[#12302a] text-[#9df2dd]"
                        : "border-[#c9a252]/45 bg-[#1d170f] text-[#e7cf9e]"
                    }`}
                  >
                    {isEarthPartnersBoarded ? (
                      <CheckCircle2 className="h-3 w-3 text-[#7ee3ca]" />
                    ) : (
                      <Footprints className="h-3 w-3 text-[#c9a252]" />
                    )}
                    <span className="flex items-center -space-x-1">
                      {PLANETS_CONFIG.earth.mascots.map((m) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={m.id}
                          src={m.image}
                          alt={m.name}
                          className={`h-3.5 w-3.5 rounded-full border bg-[#121c21] object-contain ${
                            boardedMascotIds.has(m.id)
                              ? "border-[#f0c97a]"
                              : "border-[#8c7a5f] grayscale opacity-75"
                          }`}
                        />
                      ))}
                    </span>
                    <span>
                      {isEarthPartnersBoarded
                        ? "지구 탐사 완주 · 핑구·풀리 승선 완료"
                        : "지구 탐사 진행 중 · 핑구·풀리 승선 대기"}
                    </span>
                  </span>

                  <p className="text-[11.5px] leading-relaxed text-[#ede2cc]">
                    {PLANETS_CONFIG.earth.overview}
                  </p>

                  {/* Earth 7 Domains & 2 Polar Continents Quick Briefing Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {earthQuickDomains.map((domain) => {
                      if (domain.id === "scholar-archipelago" && domain.subLinks) {
                        return domain.subLinks.map((sub) => (
                          <Link
                            key={sub.id}
                            href={sub.href}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#c9a252]/40 bg-[#15242e] px-2 py-0.5 text-[10.5px] font-semibold text-[#ede2cc] transition hover:border-[#f0c97a] hover:text-[#fff6e3]"
                          >
                            <span aria-hidden="true">{domain.landformIcon}</span>
                            <span>{sub.name}</span>
                            <ArrowUpRight className="h-2.5 w-2.5 opacity-80" />
                          </Link>
                        ));
                      }
                      if (!domain.href) return null;
                      return (
                        <Link
                          key={domain.id}
                          href={domain.href}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#c9a252]/40 bg-[#15242e] px-2 py-0.5 text-[10.5px] font-semibold text-[#ede2cc] transition hover:border-[#f0c97a] hover:text-[#fff6e3]"
                        >
                          <span aria-hidden="true">{domain.landformIcon}</span>
                          <span>{domain.name}</span>
                          <ArrowUpRight className="h-2.5 w-2.5 opacity-80" />
                        </Link>
                      );
                    })}

                    {earthGitContinent &&
                      earthGitContinent.accessible &&
                      earthGitContinent.href && (
                        <Link
                          href={earthGitContinent.href}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#c9a252]/50 bg-[#1a150e] px-2 py-0.5 text-[10.5px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                        >
                          <GitBranch className="h-2.5 w-2.5" />
                          <span>{earthGitContinent.name}</span>
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </Link>
                      )}

                    {earthNetworkContinent &&
                      earthNetworkContinent.accessible &&
                      earthNetworkContinent.href && (
                        <a
                          href={earthNetworkContinent.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#132b26] px-2 py-0.5 text-[10.5px] font-semibold text-[#a7f2df] transition hover:border-[#7ee3ca]"
                        >
                          <Radio className="h-2.5 w-2.5" />
                          <span>{earthNetworkContinent.name}</span>
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </a>
                      )}
                  </div>
                </div>
              )}

              {/* Compact Earth Action Buttons Row */}
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <Link
                  href="/planets/earth"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#48a894]/65 bg-[#14322d] px-2.5 py-1.5 text-[11px] font-bold text-[#a7f2df] transition hover:border-[#7ee3ca] hover:bg-[#1b433c] whitespace-nowrap"
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>지구 지도</span>
                </Link>
                {handleEarthMapAction && (
                  <button
                    type="button"
                    onClick={handleEarthMapAction}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#c9a252]/55 bg-[#17232c] px-2.5 py-1.5 text-[11px] font-bold text-[#ede2cc] transition hover:border-[#f0c97a] cursor-pointer whitespace-nowrap"
                  >
                    <MapIcon className="h-3.5 w-3.5 text-[#c9a252]" />
                    <span>2D 대양</span>
                  </button>
                )}
                <Link
                  href="/expedition/nearfield"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#c9a252] bg-gradient-to-b from-[#b8873c] to-[#875e24] px-2.5 py-1.5 text-[11px] font-bold text-[#f4ebd9] transition hover:brightness-110 whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5" />
                  <span>근교 답사</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </aside>
    </section>
  );
}

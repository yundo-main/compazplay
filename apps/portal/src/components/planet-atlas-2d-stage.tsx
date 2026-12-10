"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe2,
  Info,
  Lock,
  Map as MapIcon,
  MapPin,
  Minimize2,
  Orbit,
  Quote,
  RotateCcw,
  Sailboat,
  ScrollText,
  ShieldAlert,
  Sparkles,
  Star,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import {
  PlanetAtlasFallbackSvg,
  type PlanetAtlasFallbackNode,
} from "@/components/planet-atlas-fallback-svg";
import {
  PlanetObservatorySvg,
  type ObservatoryNode,
  type ObservatoryRoute,
} from "@/components/planet-observatory-svg";
import { useAtlasZoomPan } from "@/hooks/use-atlas-zoom-pan";
import { playCompassClick } from "@/lib/audio/compaz-sfx";
import {
  EXPLORER_REALMS,
  type RealmKey,
  type RealmLandform,
} from "@/lib/explorer-world";
import {
  getGuildQuestsByGuild,
  type GuildHallKey,
  type GuildHallState,
  type GuildRankKey,
} from "@/lib/guild-hall";
import {
  getPlanetCharacterById,
  getPlanetKeyForRealm,
  GUILD_PLANET_ORDER,
  type PlanetCharacter,
  type PlanetKey,
  type ResolvedContinentState,
  type ResolvedPlanetState,
} from "@/lib/planets-config";
import type { RealmControlStatus } from "@/lib/realm-control";
import type { RekcahCrewSummary } from "@/lib/voyage";

export interface PlanetAtlas2DStageProps {
  planetKey: PlanetKey;
  resolvedPlanet: ResolvedPlanetState;
  allPlanetsResolved: Record<PlanetKey, ResolvedPlanetState>;
  selectedContinent: ResolvedContinentState | null;
  openFallbackContinent: ResolvedContinentState | null;
  selectedId: string | null;
  hoveredId: string | null;
  onSelectNode: (nodeId: string) => void;
  onHoverNode: (nodeId: string | null) => void;
  displayName: string;
  isAdmin: boolean;
  guildState: GuildHallState;
  crewSummary: RekcahCrewSummary;
  observatoryNodes: readonly ObservatoryNode[];
  observatoryRoutes: readonly ObservatoryRoute[];
  astrolabeRotation: number;
  constellationLabel: string;
  onSwitchToObservatory: () => void;
  onOpenVoyage: () => void;
}

const VIEW_W = 1376;
const VIEW_H = 768;

function toSvgX(pct: number): number {
  return (pct / 100) * VIEW_W;
}

function toSvgY(pct: number): number {
  return (pct / 100) * VIEW_H;
}

function getLandformRingSizeClass(landform: RealmLandform): string {
  switch (landform) {
    case "continent":
    case "polar":
      return "h-7 w-7";
    case "archipelago":
    case "highland":
    case "newworld":
      return "h-6 w-6";
    case "island":
    case "peninsula":
      return "h-5 w-5";
  }
}

function getLandformSilhouetteRadii(landform: RealmLandform): {
  rx: number;
  ry: number;
} {
  switch (landform) {
    case "continent":
    case "polar":
      return { rx: 48, ry: 28 };
    case "archipelago":
    case "highland":
    case "newworld":
      return { rx: 40, ry: 24 };
    case "island":
    case "peninsula":
      return { rx: 32, ry: 20 };
  }
}

const GUILD_RANK_LABELS: Record<GuildRankKey, string> = {
  apprentice: "견습",
  journeyman: "기능공",
  artisan: "장인",
};

const STATUS_META: Record<
  RealmControlStatus,
  {
    readonly label: string;
    readonly shortLabel: string;
    readonly chipClass: string;
    readonly markerBadgeClass: string;
    readonly dotColor: string;
  }
> = {
  open: {
    label: "운영 중",
    shortLabel: "입장",
    chipClass: "border-[#5ebea6]/45 bg-[#2d6a5e]/25 text-[#9cf0da]",
    markerBadgeClass:
      "bg-[#48a894]/30 text-[#7ee3ca] border border-[#7ee3ca]/30",
    dotColor: "#7ee3ca",
  },
  beta: {
    label: "베타",
    shortLabel: "베타",
    chipClass: "border-[#f0c97a]/45 bg-[#9a6b2f]/25 text-[#f4d88c]",
    markerBadgeClass:
      "bg-[#e29d47]/28 text-[#ffe3a8] border border-[#f0c97a]/35",
    dotColor: "#f0c97a",
  },
  locked: {
    label: "잠금",
    shortLabel: "잠금",
    chipClass: "border-[#9f2d24]/50 bg-[#631812]/55 text-[#e8a89e]",
    markerBadgeClass:
      "bg-[#631812]/75 text-[#e8a89e] border border-[#9f2d24]/45",
    dotColor: "#d99b91",
  },
  coming_soon: {
    label: "개방 예정",
    shortLabel: "예정",
    chipClass: "border-[#c9a252]/35 bg-[#2a2219]/65 text-[#d8c4a0]",
    markerBadgeClass:
      "bg-[#d4a657]/18 text-[#d4a657] border border-[#d4a657]/25",
    dotColor: "#e6c37a",
  },
  hidden: {
    label: "숨김 (관리자)",
    shortLabel: "숨김",
    chipClass: "border-[#b8975d]/50 bg-[#2b2318]/80 text-[#d9c49e]",
    markerBadgeClass:
      "bg-[#2b2318]/85 text-[#d9c49e] border border-[#b8975d]/50",
    dotColor: "#c9b48c",
  },
};

function CharacterAvatar({
  character,
  accent,
}: {
  character: PlanetCharacter;
  accent: string;
}) {
  const initial = character.name.slice(0, 1);
  if (character.image) {
    return (
      <div
        className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border bg-[#14100b]"
        style={{ borderColor: `${accent}88` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={character.image}
          alt={character.name}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }
  return (
    <div
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-display text-xs font-bold"
      style={{
        borderColor: `${accent}88`,
        background:
          "radial-gradient(circle at 35% 30%, rgba(240,201,122,0.22), rgba(20,16,11,0.92))",
        color: "#f4d88c",
      }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

export function PlanetAtlas2DStage({
  planetKey,
  resolvedPlanet,
  allPlanetsResolved,
  selectedContinent,
  openFallbackContinent,
  selectedId,
  hoveredId,
  onSelectNode,
  onHoverNode,
  displayName,
  isAdmin,
  guildState,
  crewSummary,
  observatoryNodes,
  observatoryRoutes,
  astrolabeRotation,
  constellationLabel,
  onSwitchToObservatory,
  onOpenVoyage,
}: PlanetAtlas2DStageProps) {
  const planet = resolvedPlanet.planet;
  const continents = resolvedPlanet.continents;
  const { atlas2d } = planet;

  const {
    viewportRef,
    zoom: mapZoom,
    pan: mapPan,
    isPanning,
    applyZoom,
    resetView: resetMapView,
    wasDragged,
    handlers: zoomPanHandlers,
  } = useAtlasZoomPan({ minZoom: 1, maxZoom: 2.5 });

  const [imgError, setImgError] = useState(false);

  const [leftWidgetOpen, setLeftWidgetOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [rightTab, setRightTab] = useState<"continents" | "roster">(
    "continents",
  );
  const [briefingVisible, setBriefingVisible] = useState(true);
  const [curriculumOpen, setCurriculumOpen] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [portraitImgFailed, setPortraitImgFailed] = useState(false);

  // Reset image error state when planet map changes
  useEffect(() => {
    setImgError(false);
    resetMapView();
    setCurriculumOpen(false);
  }, [atlas2d.mapImage, resetMapView]);

  // Reset portrait error state & collapse curriculum preview on continent switch
  useEffect(() => {
    setPortraitImgFailed(false);
    setCurriculumOpen(false);
  }, [selectedContinent?.realmKey, planetKey]);

  // Keyboard shortcuts for zoom (+ / - / 0)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "+" || e.key === "=") {
        applyZoom(mapZoom + 0.25);
      } else if (e.key === "-" || e.key === "_") {
        applyZoom(mapZoom - 0.25);
      } else if (e.key === "0") {
        resetMapView();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [applyZoom, mapZoom, resetMapView]);

  const guildMaster = useMemo(
    () =>
      planet.characters.find((c) => c.id === planet.guildMasterId) ??
      planet.characters[0] ??
      null,
    [planet.characters, planet.guildMasterId],
  );

  const primaryMascot = planet.mascots[0] ?? null;

  const guildKey = planet.guildKey as GuildHallKey | null;
  const guildMembership = guildKey ? guildState.memberships[guildKey] : null;
  const guildRank: GuildRankKey | null = guildMembership?.rank ?? null;
  const guildQuests = useMemo(
    () => (guildKey ? getGuildQuestsByGuild(guildKey) : []),
    [guildKey],
  );
  const completedQuests = useMemo(
    () =>
      guildQuests.filter(
        (q) => guildState.quests[q.slug]?.status === "completed",
      ).length,
    [guildQuests, guildState.quests],
  );
  const totalQuests = guildQuests.length;

  const isPrimaryMascotBoarded = useMemo(() => {
    if (!primaryMascot) return false;
    return crewSummary.roster.some(
      (r) => r.id === primaryMascot.id && r.boarded,
    );
  }, [crewSummary.roster, primaryMascot]);

  const hasPlanetMascotBoarded = (key: PlanetKey): boolean => {
    const p = allPlanetsResolved[key].planet;
    if (p.mascots.length === 0) return false;
    return p.mascots.some((m) =>
      crewSummary.roster.some((r) => r.id === m.id && r.boarded),
    );
  };

  // Fallback SVG nodes
  const fallbackNodes = useMemo<PlanetAtlasFallbackNode[]>(
    () =>
      continents.map((c) => ({
        id: c.realmKey,
        xPct: c.atlasX,
        yPct: c.atlasY,
        landform: c.landform,
      })),
    [continents],
  );

  // Continent lookup by realmKey for intra-planet routes
  const continentByKey = useMemo(() => {
    const map = new Map<RealmKey, ResolvedContinentState>();
    for (const c of continents) {
      map.set(c.realmKey, c);
    }
    return map;
  }, [continents]);

  // Visible guild planet tabs (respect admin hidden state)
  const visibleGuildPlanets = useMemo(
    () =>
      GUILD_PLANET_ORDER.filter(
        (key) => !allPlanetsResolved[key].isPlanetHidden || key === planetKey,
      ),
    [allPlanetsResolved, planetKey],
  );

  // Selected continent mentor & portrait resolution (Decision #2)
  const selectedMentor = useMemo(() => {
    if (!selectedContinent) return guildMaster;
    return (
      getPlanetCharacterById(planet.key, selectedContinent.leadCharacterId) ??
      guildMaster
    );
  }, [guildMaster, planet.key, selectedContinent]);

  const portraitOwner = selectedMentor?.image
    ? selectedMentor
    : guildMaster?.image
      ? guildMaster
      : null;
  const hasMentorPortrait =
    Boolean(portraitOwner?.image) && !portraitImgFailed;
  const portraitSrc = hasMentorPortrait
    ? portraitOwner!.image!
    : (primaryMascot?.image ?? "/images/guide-orion.png");
  const portraitAlt = hasMentorPortrait
    ? `${portraitOwner!.name} (${portraitOwner!.role})`
    : primaryMascot
      ? `${primaryMascot.name} (${primaryMascot.species}) · ${selectedMentor?.name ?? planet.name} 동행`
      : planet.name;

  // Decision #3: Admin/user access policy strictly uses continent.accessible && Boolean(continent.href)
  const canEnterSelected = Boolean(
    selectedContinent &&
      selectedContinent.accessible &&
      Boolean(selectedContinent.href),
  );

  const selectedCtaLabel = selectedContinent
    ? `${selectedContinent.landformIcon} ${selectedContinent.name} ${selectedContinent.travelVerb}`
    : "";

  const shelterHref = `/shelter?from=planet-${planetKey}&return=${encodeURIComponent(
    `/planets/${planetKey}`,
  )}`;

  const guildHallHref = planet.guildKey
    ? `/guilds?guild=${planet.guildKey}`
    : "/guilds";

  const markerScale = (1 / Math.pow(mapZoom, 0.55)).toFixed(3);

  // Guild Mastery 4-step compact track
  const masterySteps = useMemo(() => {
    const step1Done = guildRank !== null;
    const step2Done = guildRank === "journeyman" || guildRank === "artisan";
    const step3Done = guildRank === "artisan";
    const step4Done = isPrimaryMascotBoarded;
    return [
      {
        step: 1,
        label: "견습 · 길드 등록",
        detail: step1Done ? "등록 완료" : "미등록",
        done: step1Done,
      },
      {
        step: 2,
        label: "기능공 · 대륙 의뢰",
        detail: `${completedQuests}/${totalQuests} 완료`,
        done: step2Done,
      },
      {
        step: 3,
        label: "장인 · 온라인 인증",
        detail: step3Done ? "인증 완료" : "시험장 도전",
        done: step3Done,
      },
      {
        step: 4,
        label: primaryMascot
          ? `${primaryMascot.name} 승선`
          : "마스코트 승선",
        detail: step4Done ? "리카호 승선" : "장인 인증 시",
        done: step4Done,
      },
    ];
  }, [
    completedQuests,
    guildRank,
    isPrimaryMascotBoarded,
    primaryMascot,
    totalQuests,
  ]);

  const openPct =
    resolvedPlanet.totalCount > 0
      ? Math.round((resolvedPlanet.openCount / resolvedPlanet.totalCount) * 100)
      : 0;
  const rankPct =
    guildRank === "artisan"
      ? 100
      : guildRank === "journeyman"
        ? 66
        : guildRank === "apprentice"
          ? 33
          : 0;
  const questPct =
    totalQuests > 0 ? Math.round((completedQuests / totalQuests) * 100) : 0;

  function handleMarkerClick(realmKey: RealmKey) {
    if (wasDragged()) return;
    playCompassClick();
    onSelectNode(realmKey);
    setBriefingVisible(true);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSheetOpen(true);
    }
  }

  return (
    <div
      data-qa="scr-planet-01-atlas2d"
      className="portal-slg-stage relative text-[#f4ebdc]"
    >
      {/* ================================================================
          ZONE 1: 1376×768 Full-Bleed 2D Painterly Antique Atlas Canvas
      ================================================================ */}
      <section
        ref={viewportRef}
        data-qa="ui-planet-01-map-stage"
        {...zoomPanHandlers}
        className={`absolute inset-0 overflow-x-auto overflow-y-hidden sm:overflow-hidden touch-pan-x sm:touch-none select-none ${
          mapZoom > 1 ? (isPanning ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
        style={{
          background: `radial-gradient(circle at 50% 45%, ${planet.palette.oceanLight}, ${planet.palette.oceanMid} 56%, ${planet.palette.oceanDark})`,
        }}
        aria-label={`${planet.name} 2D 대항해 고지도`}
      >
        <div
          className={`relative flex min-h-full min-w-full w-max sm:w-full items-center justify-start sm:justify-center px-3 sm:px-0 ${
            isPanning ? "" : "transition-transform duration-200 ease-out"
          }`}
          style={{
            transform: `translate3d(${mapPan.x}px, ${mapPan.y}px, 0) scale(${mapZoom})`,
            transformOrigin: "center center",
          }}
        >
          {/* Centered 1376/768 Aspect-Locked Stage (min-h-[52dvh] scrollable canvas on mobile so 16:9 atlas never shrinks into a thin strip) */}
          <div
            className="relative shrink-0 aspect-[1376/768] min-h-[52dvh] w-[max(760px,calc(52dvh*1376/768))] sm:min-h-0 sm:min-w-0 sm:w-[min(98vw,calc((100dvh-56px)*1376/768))] shadow-[0_18px_60px_rgba(0,0,0,0.65)] ring-1 ring-[#d4a657]/30"
          >
            {/* Layer 1A: Painterly SVG Fallback (only when WebP image fails to load) */}
            {imgError && (
              <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
              >
                <PlanetAtlasFallbackSvg
                  planetKey={planetKey}
                  palette={planet.palette}
                  nodes={fallbackNodes}
                  harbor={{
                    xPct: atlas2d.harborPos.x,
                    yPct: atlas2d.harborPos.y,
                  }}
                />
              </div>
            )}

            {/* Layer 1B: 16:9 Painted Antique Atlas Illustration (instant WebP paint) */}
            {!imgError && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={atlas2d.mapImage}
                alt={`${planet.name} (${planet.guildName}) 2D 대항해 고지도`}
                draggable={false}
                fetchPriority="high"
                decoding="sync"
                onError={() => setImgError(true)}
                className="pointer-events-none absolute inset-0 h-full w-full object-fill"
              />
            )}

            {/* Layer 2: Isometric Nautical Grid Overlay */}
            <div
              className="portal-slg-grid pointer-events-none absolute inset-0"
              aria-hidden="true"
            />

            {/* Layer 3: Ocean & Constellation Watermark Label */}
            <div
              className="pointer-events-none absolute inset-0 select-none"
              aria-hidden="true"
            >
              <div
                style={{
                  left: `${atlas2d.oceanLabel.x}%`,
                  top: `${atlas2d.oceanLabel.y}%`,
                  transform: "translate(-50%, -50%)",
                }}
                className="absolute text-center opacity-55"
              >
                <div className="font-display text-[11px] sm:text-xs font-bold tracking-[0.2em] text-[#f0c97a]/85 drop-shadow-[0_1px_5px_rgba(0,0,0,0.9)]">
                  {atlas2d.oceanLabel.label}
                </div>
                <div className="font-mono text-[8.5px] tracking-wider text-[#e2d2b5]/70 drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
                  {atlas2d.oceanLabel.sub}
                </div>
              </div>
            </div>

            {/* Layer 4: SVG Routes, Coastal Silhouettes, Harbor-Gate Connector & Constellation */}
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              {/* Subtle Brass Constellation Projection (upper-right margin) */}
              {planet.constellation && planet.constellation.stars.length > 0 && (
                <g opacity="0.34" transform="translate(1140, 88)">
                  <circle
                    cx={0}
                    cy={0}
                    r={44}
                    fill="none"
                    stroke={planet.palette.accent}
                    strokeWidth={0.8}
                    strokeDasharray="3 5"
                  />
                  {planet.constellation.stars.map((star, idx) => {
                    const next = planet.constellation!.stars[idx + 1];
                    const sx = (star.x - 0.5) * 68;
                    const sy = (star.y - 0.5) * 68;
                    return (
                      <g key={`cstar-${idx}`}>
                        {next && (
                          <line
                            x1={sx}
                            y1={sy}
                            x2={(next.x - 0.5) * 68}
                            y2={(next.y - 0.5) * 68}
                            stroke="#f0c97a"
                            strokeWidth={0.9}
                            strokeOpacity={0.65}
                          />
                        )}
                        <circle
                          cx={sx}
                          cy={sy}
                          r={idx === 0 ? 2.6 : 1.8}
                          fill="#fff3cc"
                        />
                      </g>
                    );
                  })}
                </g>
              )}

              {/* Subtle Harbor <-> Warp Gate Coastal Route */}
              <line
                x1={toSvgX(atlas2d.harborPos.x)}
                y1={toSvgY(atlas2d.harborPos.y)}
                x2={toSvgX(atlas2d.warpGatePos.x)}
                y2={toSvgY(atlas2d.warpGatePos.y)}
                stroke="rgba(240, 201, 122, 0.38)"
                strokeWidth={1.6}
                strokeDasharray="5 6"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />

              {/* Intra-Planet Prerequisite Nautical Curves */}
              {planet.intraRoutes.map((route) => {
                const fromC = continentByKey.get(route.from);
                const toC = continentByKey.get(route.to);
                if (!fromC || !toC) return null;

                const x1 = toSvgX(fromC.atlasX);
                const y1 = toSvgY(fromC.atlasY);
                const x2 = toSvgX(toC.atlasX);
                const y2 = toSvgY(toC.atlasY);
                const dx = x2 - x1;
                const dy = y2 - y1;
                const dist = Math.hypot(dx, dy) || 1;
                const curveOffset = Math.min(46, dist * 0.16);
                const cx = (x1 + x2) / 2 - (dy / dist) * curveOffset;
                const cy = (y1 + y2) / 2 + (dx / dist) * curveOffset;

                const bothOpen =
                  (fromC.status === "open" || fromC.status === "beta") &&
                  (toC.status === "open" || toC.status === "beta");
                const isHighlighted =
                  selectedId === route.from ||
                  selectedId === route.to ||
                  hoveredId === route.from ||
                  hoveredId === route.to;

                // Quadratic Bézier midpoint (t = 0.5) for route label
                const midX = 0.25 * x1 + 0.5 * cx + 0.25 * x2;
                const midY = 0.25 * y1 + 0.5 * cy + 0.25 * y2;

                return (
                  <g key={`intra-${route.from}-${route.to}`}>
                    <path
                      d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                      className={
                        bothOpen || isHighlighted
                          ? "portal-slg-route portal-slg-route-open"
                          : "portal-slg-route"
                      }
                      stroke={
                        isHighlighted
                          ? "#f0c97a"
                          : bothOpen
                            ? "#7ee3ca"
                            : undefined
                      }
                      strokeWidth={isHighlighted ? 2.8 : undefined}
                      opacity={isHighlighted ? 0.96 : bothOpen ? 0.85 : 0.6}
                      vectorEffect="non-scaling-stroke"
                    />
                    {route.label && (
                      <g transform={`translate(${midX}, ${midY})`}>
                        <rect
                          x={-54}
                          y={-11}
                          width={108}
                          height={20}
                          rx={10}
                          fill="rgba(16, 12, 9, 0.86)"
                          stroke="rgba(212, 166, 87, 0.5)"
                          strokeWidth={1}
                        />
                        <text
                          textAnchor="middle"
                          dominantBaseline="central"
                          y={-1}
                          fill="#f0d9a8"
                          fontSize="10.5"
                          fontWeight="600"
                        >
                          {route.label}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Planned / Locked Continent Coastal Silhouette Halos */}
              {continents.map((c, idx) => {
                const isLive = c.status === "open" || c.status === "beta";
                if (isLive) return null;
                const sx = toSvgX(c.atlasX);
                const sy = toSvgY(c.atlasY);
                const { rx, ry } = getLandformSilhouetteRadii(c.landform);
                const tiltDeg = ((idx * 19) % 24) - 12;
                const isSelected = selectedId === c.realmKey;
                return (
                  <g
                    key={`halo-${c.realmKey}`}
                    transform={`translate(${sx} ${sy}) rotate(${tiltDeg})`}
                    opacity={isSelected ? 1 : 0.82}
                  >
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={rx}
                      ry={ry}
                      fill={
                        isSelected
                          ? "rgba(240, 201, 122, 0.14)"
                          : "rgba(240, 201, 122, 0.07)"
                      }
                      stroke={
                        isSelected
                          ? "rgba(255, 242, 198, 0.72)"
                          : "rgba(240, 201, 122, 0.36)"
                      }
                      strokeWidth={isSelected ? 1.8 : 1.25}
                      strokeDasharray="5 4"
                      vectorEffect="non-scaling-stroke"
                    />
                    <ellipse
                      cx={0}
                      cy={0}
                      rx={rx * 0.72}
                      ry={ry * 0.68}
                      fill="none"
                      stroke="rgba(240, 201, 122, 0.22)"
                      strokeWidth={1}
                      strokeDasharray="2 4"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Layer 5A: Rekcah Harbor Marker */}
            <button
              type="button"
              onClick={() => {
                if (wasDragged()) return;
                onOpenVoyage();
              }}
              style={{
                left: `${atlas2d.harborPos.x}%`,
                top: `${atlas2d.harborPos.y}%`,
                transform: `translate(-50%, -50%) scale(${markerScale})`,
              }}
              title={`${planet.harbor.name} · ${planet.harbor.description}`}
              aria-label={`${planet.harbor.name} 리카호 정박 항구`}
              className="group absolute z-15 flex cursor-pointer flex-col items-center gap-1"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-[#122e29]/95 text-[#7ee3ca] shadow-lg transition group-hover:scale-105">
                <Anchor className="h-4 w-4" />
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#7ee3ca]/60 bg-[#0e1917]/95 px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold text-[#dffef6] shadow-lg">
                <span>{planet.harbor.name}</span>
                <span className="hidden sm:inline text-[9px] text-[#9ee8d5]">리카호 정박</span>
              </span>
            </button>

            {/* Layer 5B: Stone Warp Gate Marker */}
            <button
              type="button"
              data-qa="ui-planet-05-warp-gate"
              onClick={() => {
                if (wasDragged()) return;
                onOpenVoyage();
              }}
              style={{
                left: `${atlas2d.warpGatePos.x}%`,
                top: `${atlas2d.warpGatePos.y}%`,
                transform: `translate(-50%, -50%) scale(${markerScale})`,
              }}
              title="석조 워프게이트 · 지구 귀환 및 타 길드 행성 성간 항해"
              aria-label="석조 워프게이트 리카호 출항 열기"
              className="group absolute z-15 flex cursor-pointer flex-col items-center gap-1"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#f0c97a] bg-[#21180f]/95 text-[#f0c97a] shadow-lg transition group-hover:scale-105">
                <Orbit className="h-4 w-4" />
              </span>
              <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#f0c97a]/70 bg-[#140f0b]/95 px-1.5 sm:px-2 py-0.5 text-[9.5px] sm:text-[10px] font-bold text-[#fff3d2] shadow-lg">
                <span>석조 워프게이트</span>
                <span className="hidden sm:inline text-[9px] text-[#f0c97a]">리카호 출항</span>
              </span>
            </button>

            {/* Layer 5C: 7-Landform Continent Pin Markers (5 Admin Statuses) */}
            {continents.map((c) => {
              const isSelected = selectedId === c.realmKey;
              const isOpen = c.status === "open";
              const isBeta = c.status === "beta";
              const isLocked = c.status === "locked";
              const isHiddenPreview = c.isHidden && resolvedPlanet.isAdminView;
              const ringSizeClass = getLandformRingSizeClass(c.landform);
              const statusMeta = STATUS_META[c.status] ?? STATUS_META.coming_soon;
              const mentor = getPlanetCharacterById(
                planet.key,
                c.leadCharacterId,
              );

              return (
                <button
                  key={c.realmKey}
                  type="button"
                  data-qa="ui-planet-01-continent-pin"
                  data-qa-key={c.realmKey}
                  onClick={() => handleMarkerClick(c.realmKey)}
                  onMouseEnter={() => onHoverNode(c.realmKey)}
                  onMouseLeave={() => onHoverNode(null)}
                  style={{
                    left: `${c.atlasX}%`,
                    top: `${c.atlasY}%`,
                    transform: `translate(-50%, -50%) scale(${markerScale})`,
                  }}
                  aria-label={`${c.name} (${c.landformLabel} · ${c.subject}) 선택`}
                  title={`${c.landformIcon} ${c.landformLabel} · ${c.name} · ${c.subject}`}
                  className={`absolute flex cursor-pointer flex-col items-center gap-0.5 transition-opacity hover:brightness-110 ${
                    isSelected ? "z-20" : "z-10"
                  } ${isHiddenPreview ? "opacity-70" : "opacity-100"}`}
                >
                  <span
                    className={`portal-slg-tile ${
                      isSelected
                        ? "portal-slg-tile-active"
                        : isOpen || isBeta
                          ? "portal-slg-tile-open"
                          : ""
                    }`}
                  >
                    <span
                      className={`relative z-10 flex ${ringSizeClass} items-center justify-center rounded-full border-2 font-mono text-[10px] font-extrabold shadow-lg ${
                        isHiddenPreview
                          ? "border-dashed border-[#c9b48c]/85 bg-[#1e1812]/90 text-[#d9c49e]"
                          : isLocked
                            ? "border-[#9f2d24]/85 bg-[#231210]/92 text-[#d99b91]"
                            : isBeta
                              ? "border-[#e29d47] bg-[#241b0f]/95 text-[#ffe3a8]"
                              : isOpen
                                ? "border-[#7ee3ca] bg-[#153932]/95 text-[#7ee3ca]"
                                : "border-[#d4a657]/75 bg-[#18120d]/92 text-[#f0c97a]"
                      }`}
                    >
                      {isLocked ? (
                        <Lock className="h-3 w-3" />
                      ) : isOpen || isBeta ? (
                        <Compass className="h-3.5 w-3.5" />
                      ) : (
                        <MapIcon className="h-3 w-3 opacity-85" />
                      )}
                    </span>
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 sm:px-2 py-0.5 shadow-[0_6px_18px_rgba(0,0,0,0.82)] ${
                      isHiddenPreview
                        ? "border-dashed border-[#c9b48c]/65 bg-[#17120c]/92"
                        : isSelected
                          ? "border-[#f0c97a] bg-[#17110a]/96"
                          : "border-[#f0c97a]/60 bg-[#0e0a07]/95"
                    }`}
                  >
                    <span
                      className="text-[9.5px] sm:text-[10px] leading-none text-[#e6c47e]"
                      aria-hidden="true"
                      title={c.landformLabel}
                    >
                      {c.landformIcon}
                    </span>
                    <span className="font-display text-[10px] sm:text-[11px] font-bold tracking-tight text-[#fffdf6]">
                      {c.name}
                    </span>
                    {(isSelected || mapZoom >= 1.25) && mentor && (
                      <span className="hidden sm:inline text-[9.5px] text-[#cbb89b]">
                        · {mentor.name}
                      </span>
                    )}
                    <span
                      className={`rounded px-1 py-0 text-[8px] sm:text-[8.5px] font-extrabold tabular-nums ${statusMeta.markerBadgeClass}`}
                    >
                      {statusMeta.shortLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Layer 6: Vignette Frame */}
        <div
          className="portal-slg-vignette pointer-events-none absolute inset-0"
          aria-hidden="true"
        />
      </section>

      {/* ================================================================
          ZONE 2-A: Top Slim Commander HUD Bar (z-30)
      ================================================================ */}
      <header className="absolute top-0 left-0 right-0 z-30 flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/88 px-3.5 py-2 backdrop-blur-md">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/?view=starsea"
            title="compazplay 메인 지도실로 돌아가기"
            aria-label="compazplay 메인 지도실로 돌아가기"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
          >
            <CompassLogo className="h-8 w-8" />
            <span className="flex flex-col leading-tight">
              <span className="flex items-center gap-1.5">
                <span className="font-display text-[13px] font-bold text-[#f0c97a]">
                  {planet.name}
                </span>
                <span
                  className="hidden sm:inline-flex rounded-full border px-1.5 py-0 text-[9.5px] font-semibold"
                  style={{
                    borderColor: `${planet.palette.accent}55`,
                    backgroundColor: planet.palette.accentSoft,
                    color: planet.palette.accent,
                  }}
                >
                  {planet.guildName}
                </span>
              </span>
              <span className="text-[10px] text-[#b8a58b]">
                {planet.englishName}
                {guildMaster ? ` · 길드장 ${guildMaster.name}` : ""}
              </span>
            </span>
          </Link>

          <div className="hidden xl:flex items-center gap-2 border-l border-[#d4a657]/25 pl-2.5">
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] font-semibold text-[#f5efe3] max-w-[140px] truncate">
                {displayName}
              </span>
              <span className="font-mono text-[9.5px] text-[#c9a252] max-w-[160px] truncate">
                {planet.constellation
                  ? `${planet.constellation.name} (${planet.constellation.latinName})`
                  : planet.etymology}
              </span>
            </div>
            {isAdmin && (
              <span className="rounded-full border border-[#f0c97a]/55 bg-[#9a6b2f]/30 px-2 py-0.5 text-[9.5px] font-bold tracking-wide text-[#f4d88c]">
                ADMIN
              </span>
            )}
          </div>
        </div>

        {/* 4 Planet/Guild Metrics Strip */}
        <div
          className="hidden lg:flex items-center gap-2"
          aria-label="행성 길드 4대 지표"
        >
          <div className="min-w-[86px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold text-[#b8a58b]">열린 대륙</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {resolvedPlanet.openCount}/{resolvedPlanet.totalCount}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#48a894]"
                style={{ width: `${openPct}%` }}
              />
            </div>
          </div>

          <div className="min-w-[86px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold text-[#b8a58b]">길드 등급</span>
              <span className="font-mono font-bold text-[#f5efe3]">
                {guildRank ? GUILD_RANK_LABELS[guildRank] : "미등록"}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#d4a657]"
                style={{ width: `${rankPct}%` }}
              />
            </div>
          </div>

          <div className="min-w-[86px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold text-[#b8a58b]">길드 의뢰</span>
              <span className="font-mono font-bold text-[#f5efe3] tabular-nums">
                {completedQuests}/{totalQuests}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-[#e29d47]"
                style={{ width: `${questPct}%` }}
              />
            </div>
          </div>

          <div className="min-w-[96px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2.5 py-1">
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className="font-semibold text-[#b8a58b]">
                {primaryMascot ? primaryMascot.name : "마스코트"}
              </span>
              <span
                className={`font-mono font-bold ${
                  isPrimaryMascotBoarded ? "text-[#7ee3ca]" : "text-[#f0c97a]"
                }`}
              >
                {isPrimaryMascotBoarded ? "승선" : "마중 중"}
              </span>
            </div>
            <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full"
                style={{
                  width: isPrimaryMascotBoarded ? "100%" : "28%",
                  backgroundColor: planet.palette.accent,
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <Link
            href={shelterHref}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#231b12]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#2f2317] whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>✦ 쉘터 소환</span>
          </Link>
          <button
            type="button"
            onClick={() => setBriefingVisible((v) => !v)}
            className="hidden lg:inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white whitespace-nowrap"
          >
            <span>{briefingVisible ? "지도 크게 보기" : "브리핑 열기"}</span>
          </button>
          <Link
            href="/?view=atlas2d"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#17120d]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6d6bc] transition hover:border-[#f0c97a] hover:text-[#fff6e5] whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>지구 귀환</span>
          </Link>
        </div>
      </header>

      {/* ================================================================
          ZONE 2-B: Center Floating Unified Map Switcher Bar (z-25)
      ================================================================ */}
      <div
        className="pointer-events-none absolute left-1/2 top-[60px] z-25 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center justify-center px-2"
        aria-label="성해 지도 · 지구 지도 · 행성별 지도 전환"
      >
        <div
          className="pointer-events-auto inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-[#d4a657]/50 bg-[#120d0a]/92 p-1 shadow-[0_8px_24px_rgba(0,0,0,0.55)] backdrop-blur-md"
          role="group"
          aria-label="성해 지도 / 지구 지도 / 6대 행성 전환"
        >
          <Link
            href="/?view=starsea"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-transparent px-2.5 py-1 text-[11px] font-bold text-[#b8a58b] transition hover:text-[#f5efe3]"
          >
            <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>성해 지도</span>
          </Link>
          <Link
            href="/?view=atlas2d"
            className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-transparent px-2.5 py-1 text-[11px] font-bold text-[#b8a58b] transition hover:text-[#f5efe3]"
          >
            <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>지구 지도</span>
          </Link>

          <span
            className="mx-1 h-4 w-px shrink-0 bg-[#d4a657]/30"
            aria-hidden="true"
          />

          {visibleGuildPlanets.map((key) => {
            const item = allPlanetsResolved[key];
            const isCurrent = key === planetKey;
            const boarded = hasPlanetMascotBoarded(key);
            return (
              <Link
                key={key}
                href={`/planets/${key}`}
                aria-current={isCurrent ? "page" : undefined}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  isCurrent
                    ? "border-[#f0c97a]/70 bg-[#d4a657]/28 text-[#fff3d2]"
                    : "border-transparent text-[#cbb89b] hover:border-[#d4a657]/45 hover:bg-[#d4a657]/12 hover:text-[#fff3d2]"
                }`}
                title={`${item.planet.name} (${item.planet.guildName}) 지도 열기`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.planet.palette.accent }}
                />
                <span>{item.planet.shortName}</span>
                {boarded && (
                  <Star
                    className="h-2.5 w-2.5 fill-[#f0c97a] text-[#f0c97a]"
                    aria-label="마스코트 승선 완료"
                  />
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* ================================================================
          ZONE 3: Left Compact Mini-Observatory & Guild Mastery Track (z-20)
      ================================================================ */}
      {leftWidgetOpen ? (
        <aside
          className="hidden lg:flex absolute top-[112px] left-3.5 z-20 w-[218px] flex-col overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#15100c]/90 shadow-2xl backdrop-blur-md"
          aria-label="미니 천문 구체 및 길드 마스터리"
        >
          <div className="flex items-center justify-between border-b border-[#d4a657]/25 bg-[#0e0a07]/65 px-2.5 py-1.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#f0c97a]">
              <Globe2 className="h-3.5 w-3.5" />
              <span>천문 구체 관측</span>
            </span>
            <div className="flex items-center gap-1">
              <span className="font-mono text-[9.5px] text-[#cbb695] tabular-nums">
                {astrolabeRotation}°
              </span>
              <button
                type="button"
                onClick={() => setLeftWidgetOpen(false)}
                title="위젯 접기"
                aria-label="좌측 미니 구체 위젯 접기"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] hover:border-[#f0c97a] hover:text-white"
              >
                <Minimize2 className="h-2.5 w-2.5" />
              </button>
            </div>
          </div>

          {/* Clickable Mini PlanetObservatorySvg */}
          <button
            type="button"
            onClick={onSwitchToObservatory}
            title="클릭하여 천문 구체 확대 보기로 전환"
            className="group relative flex flex-col items-center justify-center bg-[#0f0b08]/75 px-2 pt-2 pb-1.5 cursor-pointer transition hover:bg-[#1a130d]/85"
          >
            <div className="pointer-events-none h-[162px] w-[162px]">
              <PlanetObservatorySvg
                planetKey={planetKey}
                planetName={planet.name}
                palette={planet.palette}
                nodes={observatoryNodes}
                selectedNodeId={selectedId}
                hoveredNodeId={hoveredId}
                routes={observatoryRoutes}
                harbor={{
                  name: planet.harbor.name,
                  x: planet.harbor.pinX,
                  y: planet.harbor.pinY,
                }}
                astrolabeRotation={astrolabeRotation}
                constellationName={constellationLabel}
                showHarbor={true}
                className="h-full w-full"
              />
            </div>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1b140d]/90 px-2 py-0.5 text-[10px] font-semibold text-[#f0c97a] group-hover:border-[#f0c97a]">
              <span>천문 구체 확대 보기</span>
              <ArrowUpRight className="h-3 w-3" />
            </span>
          </button>

          {/* Compact 4-Step Guild Mastery Track */}
          <div className="border-t border-[#d4a657]/25 p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#f3e6cf]">
                <Award className="h-3 w-3 text-[#f0c97a]" />
                <span>길드 마스터리</span>
              </span>
              <span className="font-mono text-[9.5px] text-[#cbb695] tabular-nums">
                {masterySteps.filter((s) => s.done).length}/4
              </span>
            </div>
            <div className="space-y-1">
              {masterySteps.map((s) => (
                <div
                  key={s.step}
                  className={`flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[10px] ${
                    s.done
                      ? "border-[#5ebea6]/40 bg-[#2d6a5e]/20 text-[#b6f7e6]"
                      : "border-[#d4a657]/18 bg-[#120d09]/75 text-[#cbb89b]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    {s.done ? (
                      <CheckCircle2 className="h-3 w-3 shrink-0 text-[#7ee3ca]" />
                    ) : (
                      <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border border-[#c9a252]/45 font-mono text-[8.5px] font-bold text-[#e6c989]">
                        {s.step}
                      </span>
                    )}
                    <span className="truncate font-semibold">{s.label}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[9px] opacity-85">
                    {s.detail}
                  </span>
                </div>
              ))}
            </div>
            <Link
              href={guildHallHref}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#221911]/90 py-1 text-[10.5px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#2d2115]"
            >
              <span>길드 전당 · 시험장</span>
              <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
        </aside>
      ) : (
        <aside className="hidden lg:flex absolute top-[112px] left-3.5 z-20">
          <button
            type="button"
            onClick={() => setLeftWidgetOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d4a657]/55 bg-[#16110d]/92 px-3 py-2 text-xs font-bold text-[#f0c97a] shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#221912]"
          >
            <Globe2 className="h-4 w-4 text-[#f0c97a]" />
            <span>구체 · 마스터리</span>
          </button>
        </aside>
      )}

      {/* ================================================================
          ZONE 4: Right Tactical Panel (소속 대륙 / 캐릭터·마스코트, z-20)
      ================================================================ */}
      {rightPanelOpen ? (
        <aside
          className="hidden md:block absolute top-[62px] right-3.5 z-20 w-[264px] overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#16110d]/92 shadow-2xl backdrop-blur-md"
          aria-label="행성 소속 대륙 및 캐릭터 패널"
        >
          <div className="flex items-center border-b border-[#d4a657]/35 bg-[#0e0a07]/65">
            <div className="grid flex-1 grid-cols-2">
              <button
                type="button"
                onClick={() => setRightTab("continents")}
                className={`cursor-pointer py-2 text-[11.5px] font-bold transition ${
                  rightTab === "continents"
                    ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                    : "text-[#b8a58b] hover:text-[#f5efe3]"
                }`}
              >
                소속 대륙 ({continents.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("roster")}
                className={`cursor-pointer py-2 text-[11.5px] font-bold transition ${
                  rightTab === "roster"
                    ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                    : "text-[#b8a58b] hover:text-[#f5efe3]"
                }`}
              >
                캐릭터 · 마스코트
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRightPanelOpen(false)}
              title="패널 접기"
              aria-label="우측 전술 패널 접기"
              className="mx-1.5 inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] transition hover:border-[#f0c97a] hover:text-white"
            >
              <Minimize2 className="h-2.5 w-2.5" />
            </button>
          </div>

          <div className="portal-slg-scroll flex max-h-[300px] flex-col gap-1.5 overflow-y-auto p-2">
            {rightTab === "continents" ? (
              <>
                {continents.length === 0 ? (
                  <div className="rounded-lg border border-[#d4a657]/20 bg-[#120d09]/80 p-3 text-center text-xs text-[#b8a58b]">
                    현재 공개된 대륙이 없습니다.
                  </div>
                ) : (
                  continents.map((c) => {
                    const isActive = selectedId === c.realmKey;
                    const meta = STATUS_META[c.status] ?? STATUS_META.coming_soon;
                    return (
                      <button
                        key={c.realmKey}
                        type="button"
                        onClick={() => {
                          onSelectNode(c.realmKey);
                          setBriefingVisible(true);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                          isActive
                            ? "border-[#f0c97a] bg-[#d4a657]/18"
                            : "border-[#d4a657]/20 bg-white/[0.03] hover:border-[#d4a657]/55"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.dotColor }}
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-xs font-bold text-[#f5efe3]">
                              <span className="mr-1 text-[#f0c97a]">
                                {c.landformIcon}
                              </span>
                              {c.name}
                            </span>
                            <span className="block truncate text-[10px] text-[#b8a58b]">
                              {c.subject}
                            </span>
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold ${meta.markerBadgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </button>
                    );
                  })
                )}

                {/* Quick Harbor & Guild Hall Cards */}
                <div className="mt-1 space-y-1.5 border-t border-[#d4a657]/20 pt-2">
                  <button
                    type="button"
                    onClick={onOpenVoyage}
                    className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#7ee3ca]/40 bg-gradient-to-r from-[#142d28]/90 to-[#111918]/90 px-2.5 py-2 text-left transition hover:border-[#7ee3ca]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Anchor className="h-3.5 w-3.5 shrink-0 text-[#7ee3ca]" />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-[#e6fff8]">
                          {planet.harbor.name}
                        </span>
                        <span className="block truncate text-[9.5px] text-[#9ecbc1]">
                          리카호 정박 항구 · 성간 출항
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 rounded bg-[#48a894]/25 px-1.5 py-0.5 text-[9.5px] font-bold text-[#7ee3ca]">
                      출항 →
                    </span>
                  </button>

                  <Link
                    href={guildHallHref}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/40 bg-gradient-to-r from-[#241b12]/90 to-[#16110c]/90 px-2.5 py-2 text-left transition hover:border-[#f0c97a]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <ScrollText className="h-3.5 w-3.5 shrink-0 text-[#f0c97a]" />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold text-[#f5efe3]">
                          {planet.guildName} 전당
                        </span>
                        <span className="block truncate text-[9.5px] text-[#cbb695]">
                          실무 의뢰 · 장인 시험장
                        </span>
                      </span>
                    </span>
                    <span className="shrink-0 rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[9.5px] font-bold text-[#f0c97a]">
                      전당 →
                    </span>
                  </Link>
                </div>
              </>
            ) : (
              /* Tab 2: Characters & Mascots */
              <div className="space-y-2">
                {/* Guild Master */}
                {guildMaster && (
                  <div className="rounded-lg border border-[#d4a657]/30 bg-[#120d09]/85 p-2.5">
                    <div className="flex items-center gap-2">
                      <CharacterAvatar
                        character={guildMaster}
                        accent={planet.palette.accent}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-display text-xs font-bold text-[#f5ebd9]">
                            {guildMaster.name}
                          </span>
                          <span className="rounded bg-[#d4a657]/20 px-1.5 py-0 text-[9px] font-semibold text-[#f0c97a]">
                            {guildMaster.role}
                          </span>
                        </div>
                        <div className="truncate text-[10px] text-[#a7957a]">
                          {guildMaster.location}
                        </div>
                      </div>
                    </div>
                    <p className="mt-1.5 flex gap-1 text-[10.5px] italic leading-snug text-[#ded0b8]">
                      <Quote className="mt-0.5 h-3 w-3 shrink-0 text-[#c9a252]" />
                      <span>“{guildMaster.quote}”</span>
                    </p>
                  </div>
                )}

                {/* Mascots */}
                {planet.mascots.map((mascot) => {
                  const boarded = crewSummary.roster.some(
                    (r) => r.id === mascot.id && r.boarded,
                  );
                  return (
                    <div
                      key={mascot.id}
                      className={`rounded-lg border p-2 ${
                        boarded
                          ? "border-[#5ebea6]/45 bg-[#122420]/85"
                          : "border-[#d4a657]/25 bg-[#120d09]/85"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-[#d4a657]/40 bg-[#0d141a]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={mascot.image}
                            alt={mascot.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate font-display text-xs font-bold text-[#f5ebd9]">
                              {mascot.name}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-1.5 py-0 text-[9px] font-bold ${
                                boarded
                                  ? "bg-[#2d6a5e]/45 text-[#9cf0da]"
                                  : "bg-[#261d14] text-[#d8c4a0]"
                              }`}
                            >
                              {boarded ? "승선 완료" : "마중 중"}
                            </span>
                          </div>
                          <div className="truncate text-[10px] text-[#b4a187]">
                            {mascot.species}
                          </div>
                        </div>
                      </div>
                      <p className="mt-1.5 text-[10.5px] leading-snug text-[#e2d4bc]">
                        “{boarded ? mascot.boardingLine : mascot.greeting}”
                      </p>
                    </div>
                  );
                })}

                {/* Full Character Roster */}
                <div className="border-t border-[#d4a657]/20 pt-2">
                  <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold text-[#cbb89b]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3 text-[#d4a657]" />
                      소속 캐릭터단 ({planet.characters.length}인)
                    </span>
                  </div>
                  <div className="space-y-1">
                    {planet.characters.map((ch) => (
                      <div
                        key={ch.id}
                        className="flex items-center gap-2 rounded-md border border-[#d4a657]/16 bg-[#110d09]/80 px-2 py-1.5"
                      >
                        <CharacterAvatar
                          character={ch}
                          accent={planet.palette.accent}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-semibold text-[#f3e6cf]">
                            {ch.name}
                            <span className="ml-1 font-normal text-[9.5px] text-[#bda889]">
                              {ch.role}
                            </span>
                          </div>
                          <div className="truncate text-[9.5px] text-[#9b896f]">
                            {ch.location}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>
      ) : (
        <aside className="hidden md:block absolute top-[62px] right-3.5 z-20">
          <button
            type="button"
            onClick={() => setRightPanelOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#d4a657]/55 bg-[#16110d]/92 px-3 py-2 text-xs font-bold text-[#f0c97a] shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#221912]"
          >
            <Compass className="h-4 w-4 text-[#7ee3ca]" />
            <span>
              소속 대륙 ({continents.length}) · 캐릭터 ({planet.characters.length})
            </span>
          </button>
        </aside>
      )}

      {/* ================================================================
          ZONE 5: Bottom-Left Mentor/Mascot Cutout Portrait + Continent Briefing
          (Desktop >= lg inline; Mobile < lg bottom drawer)
      ================================================================ */}
      {selectedContinent && (
        <section
          className={`pointer-events-none absolute left-0 right-0 bottom-[70px] z-20 hidden lg:flex justify-center px-5 transition duration-200 ${
            briefingVisible
              ? "translate-y-0 opacity-100"
              : "translate-y-6 opacity-0"
          }`}
          aria-label="선택 대륙 브리핑"
        >
          <div className="pointer-events-none relative flex w-full max-w-[1040px] items-end">
            {/* Overlapping Transparent Cutout Portrait (Mentor or Planet Mascot Fallback) */}
            <div
              className="pointer-events-none relative z-20 -mr-10 -mb-3 flex h-[280px] w-[220px] xl:h-[310px] xl:w-[248px] shrink-0 items-end justify-center"
              aria-hidden="true"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={portraitSrc}
                alt={portraitAlt}
                onError={() => {
                  if (hasMentorPortrait) {
                    setPortraitImgFailed(true);
                  }
                }}
                className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.68)]"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, #000 84%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, #000 84%, transparent 100%)",
                }}
              />
            </div>

            {/* Dark Semi-Transparent Briefing & Direct Launch Box */}
            <div
              className={`relative z-10 flex min-w-0 flex-1 flex-col gap-2 rounded-xl border border-[#d4a657]/45 bg-gradient-to-r from-[#110c09]/95 via-[#18120d]/92 to-[#140f0b]/88 py-3.5 pr-5 pl-14 shadow-[0_18px_44px_rgba(0,0,0,0.65)] backdrop-blur-md ${
                briefingVisible ? "pointer-events-auto" : "pointer-events-none"
              }`}
            >
              {/* Header Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border-l-3 border-[#f0c97a] bg-[#9a6b2f]/30 px-2.5 py-0.5 font-display text-sm font-bold text-[#f0c97a]">
                    {selectedMentor
                      ? hasMentorPortrait
                        ? selectedMentor.name
                        : primaryMascot
                          ? `${selectedMentor.name} · ${primaryMascot.name}`
                          : selectedMentor.name
                      : primaryMascot?.name ?? planet.name}
                  </span>
                  <span className="text-[11px] text-[#b8a58b]">
                    {hasMentorPortrait
                      ? selectedMentor?.role
                      : "담당 멘토 · 마스코트 동행"}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded border border-[#d4a657]/25 bg-white/[0.05] px-2 py-0.5 font-mono text-[10.5px] text-[#d9c7a8]">
                    {selectedContinent.coordinateLabel}
                  </span>
                  <span className="rounded border border-[#f0c97a]/40 bg-[#d4a657]/16 px-2 py-0.5 text-[10.5px] font-bold text-[#f0c97a]">
                    {selectedContinent.landformIcon}{" "}
                    {selectedContinent.landformLabel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                      (
                        STATUS_META[selectedContinent.status] ??
                        STATUS_META.coming_soon
                      ).chipClass
                    }`}
                  >
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: (
                          STATUS_META[selectedContinent.status] ??
                          STATUS_META.coming_soon
                        ).dotColor,
                      }}
                    />
                    {
                      (
                        STATUS_META[selectedContinent.status] ??
                        STATUS_META.coming_soon
                      ).label
                    }
                  </span>
                  <button
                    type="button"
                    onClick={() => setBriefingVisible(false)}
                    title="브리핑 잠시 접기"
                    aria-label="브리핑 잠시 접기"
                    className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] hover:border-[#f0c97a] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Admin Notice Banner */}
              {selectedContinent.noticeBanner && (
                <div className="flex items-start gap-2 rounded-lg border border-[#f0c97a]/45 bg-[#362814]/85 px-2.5 py-1.5 text-[11.5px] text-[#f7e7c4]">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#f0c97a]" />
                  <span>{selectedContinent.noticeBanner}</span>
                </div>
              )}

              {/* Title + Summary + Mentor Quote */}
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <h2 className="font-display text-base font-bold text-[#fdf7ea]">
                    {selectedContinent.name}
                  </h2>
                  <span className="text-xs font-semibold text-[#d4c2a3]">
                    {selectedContinent.subject}
                  </span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-[12.5px] leading-relaxed text-[#e6dac3]">
                  {selectedContinent.summary}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                  {selectedMentor && (
                    <span className="italic text-[#cbb695]">
                      “{selectedMentor.quote}”
                    </span>
                  )}

                  {selectedContinent.prereqs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10.5px] font-semibold text-[#bda889]">
                        선행:
                      </span>
                      {selectedContinent.prereqs.map((prereqKey) => {
                        const prereqRealm = EXPLORER_REALMS[prereqKey];
                        const prereqPlanet = getPlanetKeyForRealm(prereqKey);
                        if (prereqPlanet === planet.key) {
                          return (
                            <button
                              key={prereqKey}
                              type="button"
                              onClick={() => onSelectNode(prereqKey)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1710] px-2 py-0 text-[10px] font-medium text-[#e8d5b3] hover:border-[#f0c97a]"
                            >
                              <MapPin className="h-2.5 w-2.5 text-[#d4a657]" />
                              {prereqRealm.name}
                            </button>
                          );
                        }
                        return (
                          <Link
                            key={prereqKey}
                            href={
                              prereqPlanet === "earth"
                                ? "/?view=atlas2d"
                                : `/planets/${prereqPlanet}?continent=${prereqKey}`
                            }
                            className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1710] px-2 py-0 text-[10px] font-medium text-[#e8d5b3] hover:border-[#f0c97a]"
                          >
                            <Orbit className="h-2.5 w-2.5 text-[#d4a657]" />
                            {prereqRealm.name}
                            <ArrowUpRight className="h-2.5 w-2.5 text-[#c9a252]" />
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Curriculum Units Preview Accordion + Capstone Relic */}
              <div className="flex flex-wrap items-center gap-2">
                {selectedContinent.units.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCurriculumOpen((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#1a130c]/90 px-2.5 py-1 text-[11px] font-semibold text-[#f3e6cf] transition hover:border-[#f0c97a]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#f0c97a]" />
                    <span>
                      커리큘럼 거점 {selectedContinent.units.length}개 미리보기
                    </span>
                    {curriculumOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-[#c9a252]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[#c9a252]" />
                    )}
                  </button>
                )}
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/22 bg-[#140f0b]/80 px-2 py-1 text-[10.5px] text-[#e2d4bc]">
                  <Sparkles className="h-3 w-3 text-[#f0c97a]" />
                  <span className="text-[#c9a252]">유물</span>
                  <strong className="font-semibold text-[#f5ebd9]">
                    {selectedContinent.capstoneRelicTitle}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/22 bg-[#140f0b]/80 px-2 py-1 text-[10.5px] text-[#e2d4bc]">
                  <Award className="h-3 w-3 text-[#7ee3ca]" />
                  <span className="text-[#9ecbc1]">자격</span>
                  <strong className="font-semibold text-[#f5ebd9]">
                    {selectedContinent.stageCertTitle}
                  </strong>
                </span>
              </div>

              {curriculumOpen && selectedContinent.units.length > 0 && (
                <div className="portal-slg-scroll max-h-[144px] divide-y divide-[#d4a657]/15 overflow-y-auto rounded-lg border border-[#d4a657]/28 bg-[#0f0b08]/92 px-3 py-1">
                  {selectedContinent.units.map((unit) => (
                    <div key={unit.unitKey} className="py-1.5">
                      <div className="text-[11.5px] font-semibold text-[#f3e6cf]">
                        {unit.title}
                      </div>
                      {unit.summary && (
                        <div className="text-[10.5px] text-[#a9967a]">
                          {unit.summary}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Action Row: Quick Continent Pills + Travel-Verb Direct CTA */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/20 pt-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {continents.map((c) => {
                    const active = selectedId === c.realmKey;
                    return (
                      <button
                        key={`pill-${c.realmKey}`}
                        type="button"
                        onClick={() => onSelectNode(c.realmKey)}
                        className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          active
                            ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                            : "border-[#d4a657]/30 bg-white/[0.04] text-[#d6c6ae] hover:border-[#f0c97a]"
                        }`}
                      >
                        {c.landformIcon} {c.name}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  {canEnterSelected && selectedContinent.href ? (
                    selectedContinent.external ? (
                      <a
                        href={selectedContinent.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-qa="ui-planet-11-enter-continent"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-1.5 text-xs font-bold text-[#fffaf0] shadow-md transition hover:brightness-110"
                      >
                        <span>{selectedCtaLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Link
                        href={selectedContinent.href}
                        data-qa="ui-planet-11-enter-continent"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-1.5 text-xs font-bold text-[#fffaf0] shadow-md transition hover:brightness-110"
                      >
                        <span>{selectedCtaLabel}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )
                  ) : (
                    <>
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#8a7d6a]/40 bg-[#201a14] px-3 py-1.5 text-[11px] font-semibold text-[#b8a78f]">
                        <Lock className="h-3.5 w-3.5 text-[#c9a252]" />
                        <span>
                          {selectedContinent.status === "locked"
                            ? "관리자 접근 제한"
                            : "개방 준비 중"}
                        </span>
                      </span>
                      {openFallbackContinent &&
                        openFallbackContinent.realmKey !==
                          selectedContinent.realmKey && (
                          <button
                            type="button"
                            onClick={() =>
                              onSelectNode(openFallbackContinent.realmKey)
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d4a657]/45 bg-[#221912] px-3 py-1.5 text-[11px] font-semibold text-[#f0c97a] hover:border-[#f0c97a]"
                          >
                            <Compass className="h-3.5 w-3.5" />
                            <span>
                              운영 중: {openFallbackContinent.name}
                            </span>
                          </button>
                        )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Mobile Compact Trigger Chip (< lg) to open Bottom Drawer */}
      {selectedContinent && (
        <div className="lg:hidden absolute left-3 bottom-[78px] z-25">
          <button
            type="button"
            onClick={() => setMobileSheetOpen(true)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#f0c97a]/65 bg-[#15100c]/94 px-3.5 py-2 text-xs font-bold text-[#fff3d2] shadow-[0_10px_24px_rgba(0,0,0,0.65)] backdrop-blur-md"
          >
            <ScrollText className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>
              {selectedContinent.landformIcon} {selectedContinent.name} 브리핑
            </span>
          </button>
        </div>
      )}

      {/* Mobile Bottom Sheet Drawer (< lg) */}
      {mobileSheetOpen && selectedContinent && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedContinent.name} 상세 브리핑`}
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="portal-slg-scroll max-h-[78dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[#d4a657]/45 bg-[#16110d] p-4 shadow-[0_-16px_42px_rgba(0,0,0,0.7)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#d4a657]/20 pb-2.5">
              <div className="flex items-center gap-2.5">
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#d4a657]/45 bg-[#0f0b08]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={portraitSrc}
                    alt={portraitAlt}
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <div className="font-display text-sm font-bold text-[#f7eedc]">
                    {selectedContinent.landformIcon} {selectedContinent.name}
                  </div>
                  <div className="text-[11px] text-[#b8a58b]">
                    {selectedMentor?.name ?? planet.name} ·{" "}
                    {hasMentorPortrait
                      ? selectedMentor?.role
                      : "담당 멘토 · 마스코트 동행"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#d4a657]/35 bg-[#231b12] text-[#e6d6bc]"
                aria-label="브리핑 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedContinent.noticeBanner && (
              <div className="mb-3 flex items-start gap-2 rounded-xl border border-[#f0c97a]/45 bg-[#362814]/85 p-2.5 text-xs text-[#f7e7c4]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
                <span>{selectedContinent.noticeBanner}</span>
              </div>
            )}

            <p className="text-xs leading-relaxed text-[#e6dac3]">
              {selectedContinent.summary}
            </p>

            {selectedContinent.units.length > 0 && (
              <div className="mt-3 rounded-xl border border-[#d4a657]/25 bg-[#100c08]/90 p-2.5">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#f0c97a]">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>커리큘럼 거점 ({selectedContinent.units.length}개)</span>
                </div>
                <div className="divide-y divide-[#d4a657]/12">
                  {selectedContinent.units.map((u) => (
                    <div key={u.unitKey} className="py-1.5">
                      <div className="text-xs font-semibold text-[#f3e6cf]">
                        {u.title}
                      </div>
                      {u.summary && (
                        <div className="text-[11px] text-[#a9967a]">
                          {u.summary}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-[#d4a657]/20 bg-[#120d09] p-2">
                <div className="text-[10px] font-semibold text-[#c9a252]">
                  캡스톤 유물
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#f3e6cf]">
                  {selectedContinent.capstoneRelicTitle}
                </div>
              </div>
              <div className="rounded-lg border border-[#d4a657]/20 bg-[#120d09] p-2">
                <div className="text-[10px] font-semibold text-[#c9a252]">
                  단계 자격
                </div>
                <div className="mt-0.5 text-xs font-semibold text-[#f3e6cf]">
                  {selectedContinent.stageCertTitle}
                </div>
              </div>
            </div>

            <div className="mt-4">
              {canEnterSelected && selectedContinent.href ? (
                selectedContinent.external ? (
                  <a
                    href={selectedContinent.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-qa="ui-planet-11-enter-continent"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-3 text-sm font-bold text-[#fffaf0]"
                  >
                    <span>{selectedCtaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                ) : (
                  <Link
                    href={selectedContinent.href}
                    data-qa="ui-planet-11-enter-continent"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-3 text-sm font-bold text-[#fffaf0]"
                  >
                    <span>{selectedCtaLabel}</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                )
              ) : (
                <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#8a7d6a]/35 bg-[#201a14] px-4 py-3 text-xs font-semibold text-[#b8a78f]">
                  <Lock className="h-4 w-4 text-[#c9a252]" />
                  <span>
                    {selectedContinent.status === "locked"
                      ? "현재 관리자에 의해 접근이 제한된 구역입니다."
                      : "개방 준비 중인 대륙입니다."}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================
          ZONE 6-B: Bottom-Right Zoom Controls (z-30)
      ================================================================ */}
      <div
        className="absolute right-3.5 bottom-[78px] z-30 flex flex-col items-center gap-1 rounded-xl border border-[#d4a657]/45 bg-[#140f0b]/92 p-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md"
        role="group"
        aria-label="지도 확대 축소"
      >
        <button
          type="button"
          onClick={() => applyZoom(mapZoom + 0.25)}
          disabled={mapZoom >= 2.5}
          title="지도 확대 (+)"
          aria-label="지도 확대"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#d4a657]/25 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/20 disabled:opacity-40"
        >
          <ZoomIn className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={resetMapView}
          title="지도 배율 100% 초기화 (0)"
          aria-label="지도 배율 초기화"
          className="w-10 cursor-pointer rounded-md py-0.5 text-center font-mono text-[10px] font-bold text-[#f0c97a] hover:bg-white/[0.08]"
        >
          {Math.round(mapZoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => applyZoom(mapZoom - 0.25)}
          disabled={mapZoom <= 1}
          title="지도 축소 (-)"
          aria-label="지도 축소"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#d4a657]/25 bg-white/[0.05] text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/20 disabled:opacity-40"
        >
          <ZoomOut className="h-4 w-4" />
        </button>
        {mapZoom > 1 && (
          <button
            type="button"
            onClick={resetMapView}
            title="원래 화면으로 복귀"
            aria-label="원래 화면으로 복귀"
            className="inline-flex h-7 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#48a894]/40 bg-[#245b50]/35 text-[#7ee3ca] transition hover:border-[#7ee3ca]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* ================================================================
          ZONE 6-A: Bottom Strategy Action Dock (z-30)
      ================================================================ */}
      <nav
        className="pointer-events-none absolute left-0 right-0 bottom-0 z-30 flex items-end justify-center px-3 pb-2.5"
        aria-label="행성 전략 메뉴"
      >
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Left Circular Emblem: Shelter */}
          <Link
            href={shelterHref}
            title="이면 차원 쉘터 소환 (잠시 숨 고르기 · 3단계 힌트 · 나의 서재)"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#c99244] via-[#7c501d] to-[#3c240c] font-display text-xs sm:text-[13px] font-bold text-[#fff9eb] shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <Compass className="mb-0.5 h-4 w-4" />
            <span>쉘터</span>
          </Link>

          {/* Center Dock Bar */}
          <div className="flex max-w-[calc(100vw-156px)] items-center gap-1 overflow-x-auto rounded-xl border border-[#d4a657]/40 bg-[#120d0a]/94 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md">
            <button
              type="button"
              onClick={onOpenVoyage}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#7ee3ca]/45 bg-[#15322d]/85 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#d8fff5] transition hover:border-[#7ee3ca] hover:bg-[#1e463f]"
            >
              <Sailboat className="h-3.5 w-3.5 text-[#7ee3ca]" />
              <span>리카호 출항</span>
            </button>

            <Link
              href={guildHallHref}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f0c97a]/45 bg-[#9a6b2f]/25 px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#fff2cc] transition hover:border-[#f0c97a] hover:bg-[#9a6b2f]/40"
            >
              <ScrollText className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>길드 전당</span>
              {totalQuests > 0 && (
                <span className="hidden sm:inline rounded-full bg-[#d4a657]/25 px-1.5 py-0.5 font-mono text-[10px] text-[#f0c97a]">
                  {completedQuests}/{totalQuests}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={onSwitchToObservatory}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d4a657]/25 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22"
            >
              <Globe2 className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>구체 보기</span>
            </button>

            <Link
              href="/?view=atlas2d"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>지구 귀환</span>
            </Link>

            <Link
              href="/?view=starsea"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d4a657]/20 bg-white/[0.06] px-2.5 sm:px-3.5 py-2 text-xs sm:text-[13px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22"
            >
              <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>성해 지도</span>
            </Link>
          </div>

          {/* Right Circular Emblem: Selected Continent Direct Launch */}
          {canEnterSelected && selectedContinent?.href ? (
            selectedContinent.external ? (
              <a
                href={selectedContinent.href}
                target="_blank"
                rel="noopener noreferrer"
                title={selectedCtaLabel}
                className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-gradient-to-b from-[#429d8b] via-[#1e574c] to-[#10322b] font-display text-xs sm:text-[13px] font-bold text-[#fff9eb] shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110"
              >
                <Sparkles className="mb-0.5 h-4 w-4" />
                <span>출항</span>
              </a>
            ) : (
              <Link
                href={selectedContinent.href}
                title={selectedCtaLabel}
                className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-gradient-to-b from-[#429d8b] via-[#1e574c] to-[#10322b] font-display text-xs sm:text-[13px] font-bold text-[#fff9eb] shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 hover:brightness-110"
              >
                <Sparkles className="mb-0.5 h-4 w-4" />
                <span>출항</span>
              </Link>
            )
          ) : (
            <button
              type="button"
              disabled
              title={
                selectedContinent
                  ? `${selectedContinent.name} · 현재 입장할 수 없습니다`
                  : "대륙을 선택해 주세요"
              }
              className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] shrink-0 cursor-not-allowed flex-col items-center justify-center rounded-full border-2 border-[#8a7d6a]/50 bg-[#1e1812]/90 font-display text-[11px] font-bold text-[#a8987d] opacity-75 shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
            >
              {selectedContinent?.status === "locked" ? (
                <Lock className="mb-0.5 h-4 w-4" />
              ) : (
                <Info className="mb-0.5 h-4 w-4" />
              )}
              <span>대기</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
}

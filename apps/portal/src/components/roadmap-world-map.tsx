"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Anchor,
  ArrowUpRight,
  Award,
  BookOpen,
  Compass,
  Flame,
  Globe,
  Lock,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import {
  EXPLORER_REALMS,
  type RealmKey,
  type WorldRealmState,
} from "@/lib/explorer-world";
import {
  HUB_GEO,
  REALM_GEO_SPECS,
  WORLD_SEA_GEO_LABELS,
  buildGlobePolygonPath,
  buildGlobePolylinePath,
  buildGreatCirclePoints,
  buildRobinsonOutlinePath,
  buildRobinsonPolygonPath,
  buildRobinsonPolylinePath,
  normalizeLon,
  projectOrthographic,
  projectRobinson,
  sampleGreatCircleProgress,
  type GeoPoint,
} from "@/lib/globe-projection";

interface RoadmapWorldMapProps {
  realmStates: WorldRealmState[];
  activeRealmKey: RealmKey;
  studyLevelTitle: string;
  offlineCertCount: number;
  isFullscreen?: boolean;
  onFullscreenChange?: (next: boolean) => void;
  onSelectRealm: (realmKey: RealmKey) => void;
  onEnterRealmDetail: (realmKey: RealmKey) => void;
  onOpenStudy: () => void;
  onGrantLicense?: (realmKey: RealmKey) => void;
}

type ProjectionMode = "globe" | "flat";
type VoyageDestinationKind = "site" | "detail";

interface ActiveVoyageState {
  realmKey: RealmKey;
  kind: VoyageDestinationKind;
  targetUrl?: string;
  progress: number;
  routePts: GeoPoint[];
}

const GLOBE_CX = 500;
const GLOBE_CY = 256;
const GLOBE_R = 216;
const VOYAGE_DURATION_MS = 1750;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/** Handcrafted 2D antique exploration sailing vessel SVG for sea-chart voyages. */
function SailingShip2D({
  x,
  y,
  facing = 1,
  progress = 0,
  scale = 1,
}: {
  x: number;
  y: number;
  facing?: 1 | -1;
  progress?: number;
  scale?: number;
}) {
  const wavePhase = progress * Math.PI * 8;
  const rockDeg = Math.sin(wavePhase) * 5.2;
  const bobY = Math.sin(wavePhase * 1.35) * 2.1;
  const pennantWave = Math.sin(wavePhase * 2.1) * 1.8;
  const wakeScale = 0.78 + 0.25 * Math.abs(Math.sin(wavePhase));

  return (
    <g
      transform={`translate(${x.toFixed(1)}, ${(y + bobY).toFixed(1)}) scale(${scale})`}
      style={{ pointerEvents: "none" }}
    >
      {/* Trailing water wake ripples behind stern */}
      <g transform={`scale(${facing}, 1)`}>
        <path
          d={`M -16 6 Q -25 ${4.5 + pennantWave * 0.4} -35 7`}
          fill="none"
          stroke="#fdf6e6"
          strokeWidth="1.9"
          strokeLinecap="round"
          opacity={0.72 * wakeScale}
        />
        <path
          d={`M -14 9.5 Q -23 ${11 - pennantWave * 0.35} -31 9.5`}
          fill="none"
          stroke="#a8d8d0"
          strokeWidth="1.4"
          strokeLinecap="round"
          opacity={0.65 * wakeScale}
        />
        <ellipse
          cx="-4"
          cy="8.5"
          rx={15 * wakeScale}
          ry="3.6"
          fill="#eef8f6"
          opacity="0.34"
        />

        {/* Gently rocking 2D wooden caravel */}
        <g transform={`rotate(${rockDeg.toFixed(1)})`}>
          {/* Aft & main masts */}
          <line x1="-5" y1="2" x2="-5" y2="-17" stroke="#5c3a21" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="4.5" y1="2" x2="4.5" y2="-23" stroke="#5c3a21" strokeWidth="2.1" strokeLinecap="round" />

          {/* Bowsprit */}
          <line x1="13" y1="0.5" x2="21.5" y2="-4.5" stroke="#6c4628" strokeWidth="1.6" strokeLinecap="round" />

          {/* Aft sail (billowing forward) */}
          <path
            d="M -6 -15 Q 0 -10 -1.5 -3 L -9 -3 Q -7.5 -10 -6 -15 Z"
            fill="#f7ecd4"
            stroke="#9a6b2f"
            strokeWidth="0.95"
          />

          {/* Main billowing square sail */}
          <path
            d="M 4 -20.5 Q 14.5 -14 11.5 -3.5 L 0.5 -3.5 Q 4.2 -12 4 -20.5 Z"
            fill="#fdf7ea"
            stroke="#9a6b2f"
            strokeWidth="1.05"
          />
          {/* Sail brass compass emblem accent */}
          <path
            d="M 5.8 -13.5 L 7.4 -11.4 L 5.8 -9.3 L 4.2 -11.4 Z"
            fill="#b47d35"
            opacity="0.72"
          />

          {/* Jib foresail */}
          <path
            d="M 5.5 -18.5 Q 15 -11 19 -4 L 12.5 -3.5 Z"
            fill="#f5e6c8"
            stroke="#a67c3e"
            strokeWidth="0.85"
            opacity="0.95"
          />

          {/* Fluttering crimson pennant */}
          <path
            d={`M 4.5 -23 L ${(-4.5).toFixed(1)} ${(-24.8 + pennantWave).toFixed(1)} L -1.5 ${(-22.4 + pennantWave * 0.6).toFixed(1)} L ${(-5.2).toFixed(1)} ${(-20.2 + pennantWave).toFixed(1)} L 4.5 -20.5 Z`}
            fill="#992a22"
          />

          {/* Wooden walnut hull with brass trim */}
          <path
            d="M -14 -1.5 L -11 -4.5 L -5.5 -4.5 L -4 -1 L 12 -1 L 15.5 -3.2 L 13.2 5.2 Q 1 8.5 -11.5 5.2 Z"
            fill="#5e3a1f"
            stroke="#2f1c0e"
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Brass hull stripe */}
          <path
            d="M -11.5 1.8 Q 1 4.2 13.6 1.5"
            fill="none"
            stroke="#e4b362"
            strokeWidth="1.35"
            strokeLinecap="round"
          />
          {/* Golden bow lantern */}
          <circle cx="15.2" cy="-2.2" r="2.2" fill="#ffe18c" opacity="0.92" />
          <circle cx="15.2" cy="-2.2" r="4.4" fill="#f5c96b" opacity="0.28" />
        </g>

        {/* Sea foam crest hugging the waterline */}
        <path
          d="M -13 6.2 Q -6 8.2 0 6.5 Q 7 8.4 14.5 6"
          fill="none"
          stroke="#fdfaf3"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.85"
        />
      </g>
    </g>
  );
}

function formatCoordLabel(lon: number, lat: number): string {
  const nLon = normalizeLon(lon);
  const lonStr = `${Math.abs(Math.round(nLon))}°${nLon >= 0 ? "E" : "W"}`;
  const latStr = `${Math.abs(Math.round(lat))}°${lat >= 0 ? "N" : "S"}`;
  return `${lonStr} · ${latStr}`;
}

export function RoadmapWorldMap({
  realmStates,
  activeRealmKey,
  studyLevelTitle,
  offlineCertCount,
  isFullscreen: controlledFullscreen,
  onFullscreenChange,
  onSelectRealm,
  onEnterRealmDetail,
  onOpenStudy,
  onGrantLicense,
}: RoadmapWorldMapProps) {
  const [chartMode, setChartMode] = useState<"light" | "dark">("light");
  const [projectionMode, setProjectionMode] = useState<ProjectionMode>("globe");
  const [hoveredKey, setHoveredKey] = useState<RealmKey | null>(null);
  const [internalFullscreen, setInternalFullscreen] = useState(false);
  const [pendingVoyageKey, setPendingVoyageKey] = useState<RealmKey | null>(null);
  const [activeVoyage, setActiveVoyage] = useState<ActiveVoyageState | null>(null);

  const voyageRafRef = useRef<number | null>(null);
  const voyageFinishTimerRef = useRef<number | null>(null);

  // Live 3D spherical rotation angles (degrees)
  const [rotLon, setRotLon] = useState<number>(6);
  const [rotLat, setRotLat] = useState<number>(-6);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startLon: number;
    startLat: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, startLon: 0, startLat: 0, moved: false });

  const animTargetRef = useRef<{ lon: number; lat: number } | null>(null);
  const rotRef = useRef<{ lon: number; lat: number }>({ lon: 6, lat: -6 });
  rotRef.current = { lon: rotLon, lat: rotLat };

  const isFullscreen = controlledFullscreen ?? internalFullscreen;
  const setFullscreen = useCallback(
    (next: boolean) => {
      setInternalFullscreen(next);
      onFullscreenChange?.(next);
    },
    [onFullscreenChange]
  );

  // Smoothly spin the globe to focus a specific (lon, lat)
  const animateGlobeTo = useCallback((targetLon: number, targetLat: number) => {
    setAutoSpin(false);
    animTargetRef.current = { lon: targetLon, lat: Math.max(-68, Math.min(68, targetLat)) };
  }, []);

  // Animation loop for smooth camera focus & optional auto-spin
  useEffect(() => {
    if (projectionMode !== "globe") return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!dragRef.current.active) {
        const target = animTargetRef.current;
        if (target) {
          let dLon = target.lon - rotRef.current.lon;
          while (dLon > 180) dLon -= 360;
          while (dLon < -180) dLon += 360;
          const dLat = target.lat - rotRef.current.lat;

          if (Math.abs(dLon) < 0.25 && Math.abs(dLat) < 0.25) {
            setRotLon(normalizeLon(target.lon));
            setRotLat(target.lat);
            animTargetRef.current = null;
          } else {
            const ease = Math.min(1, dt * 7.5);
            setRotLon(normalizeLon(rotRef.current.lon + dLon * ease));
            setRotLat(rotRef.current.lat + dLat * ease);
          }
        } else if (autoSpin) {
          setRotLon((prev) => normalizeLon(prev + dt * 14));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [projectionMode, autoSpin]);

  const cancelVoyage = useCallback(() => {
    if (voyageRafRef.current !== null) {
      cancelAnimationFrame(voyageRafRef.current);
      voyageRafRef.current = null;
    }
    if (voyageFinishTimerRef.current !== null) {
      window.clearTimeout(voyageFinishTimerRef.current);
      voyageFinishTimerRef.current = null;
    }
    setActiveVoyage(null);
  }, []);

  const executeVoyageArrival = useCallback(
    (realmKey: RealmKey, kind: VoyageDestinationKind, targetUrl?: string) => {
      if (kind === "site" && targetUrl) {
        window.location.assign(targetUrl);
        return;
      }
      setActiveVoyage(null);
      setFullscreen(false);
      onEnterRealmDetail(realmKey);
    },
    [onEnterRealmDetail, setFullscreen]
  );

  const startVoyage = useCallback(
    (realmKey: RealmKey, kind: VoyageDestinationKind, targetUrl?: string) => {
      cancelVoyage();
      setPendingVoyageKey(null);
      setAutoSpin(false);
      onSelectRealm(realmKey);

      const spec = REALM_GEO_SPECS[realmKey];
      const routePts = buildGreatCirclePoints(HUB_GEO, spec.port, 36);
      setActiveVoyage({
        realmKey,
        kind,
        targetUrl,
        progress: 0,
        routePts,
      });

      const startedAt = performance.now();
      const step = (now: number) => {
        const rawT = Math.min(1, (now - startedAt) / VOYAGE_DURATION_MS);
        const easedT = easeInOutCubic(rawT);

        setActiveVoyage((prev) => (prev ? { ...prev, progress: easedT } : null));

        if (projectionMode === "globe") {
          const sampled = sampleGreatCircleProgress(routePts, easedT);
          animTargetRef.current = {
            lon: sampled.current.lon,
            lat: Math.max(-62, Math.min(62, sampled.current.lat * 0.82)),
          };
        }

        if (rawT < 1) {
          voyageRafRef.current = requestAnimationFrame(step);
        } else {
          voyageRafRef.current = null;
          voyageFinishTimerRef.current = window.setTimeout(() => {
            voyageFinishTimerRef.current = null;
            executeVoyageArrival(realmKey, kind, targetUrl);
          }, 220);
        }
      };

      voyageRafRef.current = requestAnimationFrame(step);
    },
    [cancelVoyage, executeVoyageArrival, onSelectRealm, projectionMode]
  );

  useEffect(() => {
    return () => {
      if (voyageRafRef.current !== null) cancelAnimationFrame(voyageRafRef.current);
      if (voyageFinishTimerRef.current !== null) window.clearTimeout(voyageFinishTimerRef.current);
    };
  }, []);

  // ESC handling for prompt, voyage, and fullscreen
  useEffect(() => {
    if (!isFullscreen && !pendingVoyageKey && !activeVoyage) return;
    const prevOverflow = isFullscreen ? document.body.style.overflow : null;
    if (isFullscreen) {
      document.body.style.overflow = "hidden";
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (pendingVoyageKey) {
        setPendingVoyageKey(null);
      } else if (activeVoyage) {
        cancelVoyage();
      } else if (isFullscreen) {
        setFullscreen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      if (prevOverflow !== null) {
        document.body.style.overflow = prevOverflow;
      }
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isFullscreen, pendingVoyageKey, activeVoyage, cancelVoyage, setFullscreen]);

  const selectedState =
    realmStates.find((s) => s.realm.key === activeRealmKey) ?? realmStates[0];
  const focusedKey = hoveredKey ?? selectedState.realm.key;
  const focusedRealm = EXPLORER_REALMS[focusedKey];

  // Precompute static geographic graticules, great-circle routes, brass ticks, and flat Robinson paths
  const staticGeo = useMemo(() => {
    // Graticule meridians (every 30 deg) & parallels (-60, -30, 0, 30, 60)
    const meridians: Array<{ lon: number; pts: GeoPoint[] }> = [];
    for (let lon = -150; lon <= 180; lon += 30) {
      const pts: GeoPoint[] = [];
      for (let lat = -86; lat <= 86; lat += 6) {
        pts.push({ lon, lat });
      }
      meridians.push({ lon, pts });
    }

    const parallels: Array<{ lat: number; pts: GeoPoint[] }> = [];
    for (const lat of [-66, -30, 0, 30, 66]) {
      const pts: GeoPoint[] = [];
      for (let lon = -180; lon <= 180; lon += 8) {
        pts.push({ lon, lat });
      }
      parallels.push({ lat, pts });
    }

    // Great-circle route polylines from Hub to each realm's port
    const routes = new Map<RealmKey, GeoPoint[]>();
    for (const key of Object.keys(REALM_GEO_SPECS) as RealmKey[]) {
      routes.set(key, buildGreatCirclePoints(HUB_GEO, REALM_GEO_SPECS[key].port, 18));
    }

    // Engraved brass ring 72 degree ticks
    const ticks: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const major = deg % 15 === 0;
      const rIn = major ? GLOBE_R + 5 : GLOBE_R + 9;
      const rOut = GLOBE_R + 16;
      ticks.push({
        x1: GLOBE_CX + Math.cos(rad) * rIn,
        y1: GLOBE_CY + Math.sin(rad) * rIn,
        x2: GLOBE_CX + Math.cos(rad) * rOut,
        y2: GLOBE_CY + Math.sin(rad) * rOut,
        major,
      });
    }

    // Precomputed Flat Robinson Paths
    const robinsonOutline = buildRobinsonOutlinePath();
    const robinsonRealms = new Map<
      RealmKey,
      {
        mainD: string;
        isletDs: string[];
        routeD: string;
        center: { x: number; y: number };
        port: { x: number; y: number };
      }
    >();
    for (const key of Object.keys(REALM_GEO_SPECS) as RealmKey[]) {
      const spec = REALM_GEO_SPECS[key];
      robinsonRealms.set(key, {
        mainD: buildRobinsonPolygonPath(spec.ring),
        isletDs: spec.islets.map((r) => buildRobinsonPolygonPath(r)),
        routeD: buildRobinsonPolylinePath(routes.get(key) ?? []),
        center: projectRobinson(spec.center.lon, spec.center.lat),
        port: projectRobinson(spec.port.lon, spec.port.lat),
      });
    }

    const robinsonMeridians = meridians
      .filter((m) => m.lon !== 180)
      .map((m) => ({ lon: m.lon, d: buildRobinsonPolylinePath(m.pts) }));
    const robinsonParallels = parallels.map((p) => ({
      lat: p.lat,
      d: buildRobinsonPolylinePath(p.pts),
    }));
    const robinsonHub = projectRobinson(HUB_GEO.lon, HUB_GEO.lat);

    return {
      meridians,
      parallels,
      routes,
      ticks,
      robinsonOutline,
      robinsonRealms,
      robinsonMeridians,
      robinsonParallels,
      robinsonHub,
    };
  }, []);

  const isRealmMapOpen = (st: WorldRealmState) =>
    st.visibility === "assigned" ||
    st.visibility === "completed" ||
    Boolean(st.realm.directSiteUrl);

  const assignedStates = realmStates.filter((s) => isRealmMapOpen(s));

  function handleSelectRealmWithSpin(realmKey: RealmKey) {
    onSelectRealm(realmKey);
    if (projectionMode === "globe") {
      const focus = REALM_GEO_SPECS[realmKey].focus;
      animateGlobeTo(focus.rotLon, focus.rotLat);
    }
  }

  function handleTerrainClick(st: WorldRealmState) {
    if (activeVoyage) return;
    handleSelectRealmWithSpin(st.realm.key);
    if (st.realm.directSiteUrl || st.bundle) {
      setPendingVoyageKey(st.realm.key);
    }
  }

  const pendingVoyageState = pendingVoyageKey
    ? realmStates.find((s) => s.realm.key === pendingVoyageKey) ?? null
    : null;

  const activeVoyageState = activeVoyage
    ? realmStates.find((s) => s.realm.key === activeVoyage.realmKey) ?? null
    : null;

  const activeVoyageSample = useMemo(() => {
    if (!activeVoyage) return null;
    return sampleGreatCircleProgress(activeVoyage.routePts, activeVoyage.progress);
  }, [activeVoyage]);

  // Pointer drag handlers for 360° globe spinning
  // IMPORTANT: Do NOT call setPointerCapture on pointerdown — capturing on the parent <svg>
  // retargets pointerup away from child continent <g> elements and suppresses their onClick!
  // Only capture once the pointer has genuinely moved past the drag threshold.
  function handleGlobePointerDown(e: React.PointerEvent<SVGSVGElement>) {
    if (projectionMode !== "globe" || e.button !== 0) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startLon: rotLon,
      startLat: rotLat,
      moved: false,
    };
  }

  function handleGlobePointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved) {
      if (Math.hypot(dx, dy) <= 6) return;
      dragRef.current.moved = true;
      animTargetRef.current = null;
      setAutoSpin(false);
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if pointer already released
      }
    }
    const sensitivity = isFullscreen ? 0.28 : 0.38;
    setRotLon(normalizeLon(dragRef.current.startLon - dx * sensitivity));
    setRotLat(Math.max(-68, Math.min(68, dragRef.current.startLat + dy * sensitivity)));
  }

  function handleGlobePointerUp(e: React.PointerEvent<SVGSVGElement>) {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function renderInteractiveStage(fullscreenStage: boolean) {
    const isGlobe = projectionMode === "globe";

    // Compute live projected orthographic paths for globe mode
    const hubProj = projectOrthographic(
      HUB_GEO.lon,
      HUB_GEO.lat,
      rotLon,
      rotLat,
      GLOBE_CX,
      GLOBE_CY,
      GLOBE_R
    );

    const globeRealms = isGlobe
      ? realmStates.map((st) => {
          const spec = REALM_GEO_SPECS[st.realm.key];
          const mainD = buildGlobePolygonPath(
            spec.ring,
            rotLon,
            rotLat,
            GLOBE_CX,
            GLOBE_CY,
            GLOBE_R
          );
          const isletDs = spec.islets
            .map((r) => buildGlobePolygonPath(r, rotLon, rotLat, GLOBE_CX, GLOBE_CY, GLOBE_R))
            .filter((d): d is string => d !== null);
          const routeD = buildGlobePolylinePath(
            staticGeo.routes.get(st.realm.key) ?? [],
            rotLon,
            rotLat,
            GLOBE_CX,
            GLOBE_CY,
            GLOBE_R
          );
          const centerProj = projectOrthographic(
            spec.center.lon,
            spec.center.lat,
            rotLon,
            rotLat,
            GLOBE_CX,
            GLOBE_CY,
            GLOBE_R
          );
          const portProj = projectOrthographic(
            spec.port.lon,
            spec.port.lat,
            rotLon,
            rotLat,
            GLOBE_CX,
            GLOBE_CY,
            GLOBE_R
          );
          return { st, mainD, isletDs, routeD, centerProj, portProj };
        })
      : [];

    const selectedFlat = staticGeo.robinsonRealms.get(selectedState.realm.key);
    const selectedGlobe = globeRealms.find((g) => g.st.realm.key === selectedState.realm.key);

    return (
      <div
        className={`${
          chartMode === "dark" ? "voyage-chart-dark" : "voyage-chart-light"
        } relative w-full bg-[#150e08] select-none ${
          fullscreenStage
            ? "h-full overflow-hidden flex items-center justify-center"
            : "overflow-x-auto"
        }`}
      >
        <div
          className={`relative ${
            fullscreenStage
              ? "w-full h-full flex items-center justify-center"
              : "w-full min-w-[680px] aspect-[16/9]"
          }`}
        >
          {/* Editorial Study Desk Photograph Backdrop */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/world-globe-study-day.jpg"
            alt="햇살이 비치는 탐험가의 서재 책상 배경"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 pointer-events-none ${
              chartMode === "light" ? "opacity-100" : "opacity-0"
            }`}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/world-globe-study-night.jpg"
            alt="촛불이 켜진 야간 탐험가의 서재 책상 배경"
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 pointer-events-none ${
              chartMode === "dark" ? "opacity-100" : "opacity-0"
            }`}
          />

          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                chartMode === "dark"
                  ? "radial-gradient(circle at 50% 45%, rgba(232,184,106,0.06) 0%, rgba(10,6,3,0.44) 100%)"
                  : "radial-gradient(circle at 50% 45%, transparent 38%, rgba(26,17,9,0.28) 100%)",
            }}
          />

          {/* Top-Left Live Bearing / Mode Placard (Normal Mode) */}
          {!fullscreenStage && (
            <>
              <div className="absolute left-3.5 top-3.5 z-20 pointer-events-none hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#d8a759]/55 bg-[#1a110a]/82 text-[#f5ead4] shadow-md">
                <span className="font-mono text-[10px] tracking-[0.18em] text-[#e8bf78] uppercase font-semibold">
                  {isGlobe ? formatCoordLabel(rotLon, rotLat) : "ROBINSON ATLAS"}
                </span>
                <span className="w-px h-3 bg-[#d8a759]/40" />
                <span className="text-[11px] font-medium">
                  {isGlobe ? "드래그로 360° 회전" : "전 세계 9대륙 펼침"}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="absolute right-3.5 top-3.5 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d8a759]/65 bg-[#1a110a]/86 hover:bg-[#2a1c10]/95 hover:border-[#f5d28e] text-[#f5ead4] text-[11px] font-semibold shadow-md transition cursor-pointer"
                aria-label="세계 탐험 지도 전체 화면으로 보기"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#e8bf78]" />
                <span>전체 화면</span>
              </button>
            </>
          )}

          {/* Globe Quick-Spin Presets (Bottom-Left in Normal Mode, Left-Center in Fullscreen) */}
          {isGlobe && (
            <div
              className={`absolute z-20 flex items-center gap-1 rounded-xl border border-[#d8a759]/55 bg-[#1a110a]/86 p-1 text-[11px] text-[#f5ead4] shadow-lg ${
                fullscreenStage ? "left-4 sm:left-6 top-16" : "left-3.5 bottom-3.5"
              }`}
            >
              <button
                type="button"
                onClick={() => animateGlobeTo(0, 56)}
                className="px-2 py-1 rounded-lg hover:bg-[#2f2014] transition cursor-pointer font-medium"
                title="북극 Git 보관소로 회전"
              >
                북극 Git
              </button>
              <button
                type="button"
                onClick={() => animateGlobeTo(6, -6)}
                className="px-2 py-1 rounded-lg hover:bg-[#2f2014] transition cursor-pointer font-medium"
                title="적도 아스트롤라베 환성으로 복귀"
              >
                아스트롤라베 환성
              </button>
              <button
                type="button"
                onClick={() => animateGlobeTo(0, -56)}
                className="px-2 py-1 rounded-lg hover:bg-[#2f2014] transition cursor-pointer font-medium"
                title="남극 Ping9 기지로 회전"
              >
                남극 Ping9 기지
              </button>
              <span className="w-px h-3.5 bg-[#d8a759]/35 mx-0.5" />
              <button
                type="button"
                onClick={() => {
                  animTargetRef.current = null;
                  setAutoSpin((s) => !s);
                }}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer font-semibold ${
                  autoSpin ? "bg-[#9a6b2f] text-[#fdfaf3]" : "hover:bg-[#2f2014]"
                }`}
                title={autoSpin ? "자동 회전 일시정지" : "지구본 천천히 자동 회전"}
              >
                {autoSpin ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span className="hidden sm:inline">{autoSpin ? "정지" : "자동회전"}</span>
              </button>
            </div>
          )}

          {/* MAIN INTERACTIVE SVG STAGE (Globe Mode OR Unfolded Flat Robinson Mode) */}
          <svg
            viewBox="0 0 1000 562"
            preserveAspectRatio="xMidYMid meet"
            onPointerDown={handleGlobePointerDown}
            onPointerMove={handleGlobePointerMove}
            onPointerUp={handleGlobePointerUp}
            onPointerCancel={handleGlobePointerUp}
            className={`relative z-10 block touch-none ${
              fullscreenStage ? "w-full h-full max-w-[1640px] max-h-full" : "w-full h-full"
            } ${isGlobe ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"}`}
            role="img"
            aria-label={
              isGlobe ? "360도 회전 가능한 황동 지구본 세계 탐험 지도" : "펼쳐진 17세기 평면 세계 탐험 지도"
            }
          >
            <defs>
              <radialGradient id="dualSeaGrad" cx="38%" cy="32%" r="72%">
                <stop offset="0%" style={{ stopColor: "var(--sea-shallow)" }} />
                <stop offset="58%" style={{ stopColor: "var(--sea-mid)" }} />
                <stop offset="100%" style={{ stopColor: "var(--sea-deep)" }} />
              </radialGradient>

              <linearGradient id="dualLandGrad" x1="14%" y1="10%" x2="86%" y2="90%">
                <stop offset="0%" style={{ stopColor: "var(--land-top)" }} />
                <stop offset="56%" style={{ stopColor: "var(--land-fill)" }} />
                <stop offset="100%" style={{ stopColor: "var(--land-mid)" }} />
              </linearGradient>

              <linearGradient id="dualIceGrad" x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" style={{ stopColor: "var(--ice-top)" }} />
                <stop offset="52%" style={{ stopColor: "var(--ice-fill)" }} />
                <stop offset="100%" style={{ stopColor: "var(--ice-mid)" }} />
              </linearGradient>

              <linearGradient id="dualBrassGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#f3d18d" />
                <stop offset="32%" stopColor="#c7903d" />
                <stop offset="68%" stopColor="#8c5f21" />
                <stop offset="100%" stopColor="#e2b462" />
              </linearGradient>

              <linearGradient id="dualWalnutGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#2c190c" />
                <stop offset="30%" stopColor="#5d381c" />
                <stop offset="52%" stopColor="#7a4c27" />
                <stop offset="78%" stopColor="#462813" />
                <stop offset="100%" stopColor="#241308" />
              </linearGradient>

              <radialGradient id="dualSphereShade" cx="37%" cy="30%" r="69%">
                <stop offset="0%" stopColor="#fff8e8" stopOpacity="0.18" />
                <stop offset="52%" stopColor="#000000" stopOpacity="0" />
                <stop offset="84%" stopColor="#140c06" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#0a0602" stopOpacity="0.58" />
              </radialGradient>

              <radialGradient id="dualSpecular" cx="32%" cy="24%" r="36%">
                <stop offset="0%" stopColor="#fffaf0" stopOpacity="0.34" />
                <stop offset="65%" stopColor="#fffaf0" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#fffaf0" stopOpacity="0" />
              </radialGradient>

              <radialGradient id="dualFogSoft">
                <stop offset="0%" stopColor="black" stopOpacity="1" />
                <stop offset="62%" stopColor="black" stopOpacity="0.94" />
                <stop offset="100%" stopColor="black" stopOpacity="0" />
              </radialGradient>

              <radialGradient id="dualFogGated">
                <stop offset="0%" stopColor="black" stopOpacity="0.46" />
                <stop offset="72%" stopColor="black" stopOpacity="0.24" />
                <stop offset="100%" stopColor="black" stopOpacity="0" />
              </radialGradient>

              <pattern id="dualWavePat" width="52" height="30" patternUnits="userSpaceOnUse">
                <path
                  d="M 6 15 Q 13 11, 20 15 T 34 15"
                  fill="none"
                  style={{ stroke: "var(--sea-grid)" }}
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </pattern>

              <filter id="dualDropShadow" x="-16%" y="-12%" width="132%" height="130%">
                <feDropShadow dx="0" dy="14" stdDeviation="14" floodColor="#0b0602" floodOpacity="0.52" />
              </filter>

              <filter id="dualLandShadow" x="-14%" y="-14%" width="128%" height="128%">
                <feDropShadow dx="0" dy="2" stdDeviation="2.4" floodColor="#181008" floodOpacity="0.22" />
              </filter>

              <clipPath id="dualSphereClip">
                <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} />
              </clipPath>

              <clipPath id="dualFlatClip">
                <path d={staticGeo.robinsonOutline} />
              </clipPath>

              <clipPath id="dualTravelerClip">
                <circle cx="0" cy="-21" r="15.5" />
              </clipPath>

              {/* Dynamic Fog-of-War Mask for Rotating Globe */}
              <mask id="dualGlobeFogMask">
                <rect x="0" y="0" width="1000" height="562" fill="white" />
                {hubProj.visible && (
                  <circle
                    cx={hubProj.x}
                    cy={hubProj.y}
                    r={74 * (0.65 + 0.35 * hubProj.z)}
                    fill="url(#dualFogSoft)"
                  />
                )}
                {globeRealms.map(({ st, centerProj }) => {
                  if (!centerProj.visible) return null;
                  const scale = 0.65 + 0.35 * centerProj.z;
                  if (isRealmMapOpen(st)) {
                    return (
                      <ellipse
                        key={`gfog-${st.realm.key}`}
                        cx={centerProj.x}
                        cy={centerProj.y}
                        rx={(st.realm.isIce ? 128 : 96) * scale}
                        ry={(st.realm.isIce ? 68 : 80) * scale}
                        fill="url(#dualFogSoft)"
                      />
                    );
                  }
                  if (st.visibility === "gated") {
                    return (
                      <ellipse
                        key={`gfog-${st.realm.key}`}
                        cx={centerProj.x}
                        cy={centerProj.y}
                        rx={88 * scale}
                        ry={74 * scale}
                        fill="url(#dualFogGated)"
                      />
                    );
                  }
                  return null;
                })}
              </mask>

              {/* Fog-of-War Mask for Unfolded Flat Robinson World Map */}
              <mask id="dualFlatFogMask">
                <rect x="0" y="0" width="1000" height="562" fill="white" />
                <circle
                  cx={staticGeo.robinsonHub.x}
                  cy={staticGeo.robinsonHub.y}
                  r="92"
                  fill="url(#dualFogSoft)"
                />
                {realmStates.map((st) => {
                  const flat = staticGeo.robinsonRealms.get(st.realm.key);
                  if (!flat) return null;
                  if (isRealmMapOpen(st)) {
                    return (
                      <ellipse
                        key={`ffog-${st.realm.key}`}
                        cx={flat.center.x}
                        cy={flat.center.y}
                        rx={st.realm.isIce ? 168 : 118}
                        ry={st.realm.isIce ? 76 : 94}
                        fill="url(#dualFogSoft)"
                      />
                    );
                  }
                  if (st.visibility === "gated") {
                    return (
                      <ellipse
                        key={`ffog-${st.realm.key}`}
                        cx={flat.center.x}
                        cy={flat.center.y}
                        rx={110}
                        ry={84}
                        fill="url(#dualFogGated)"
                      />
                    );
                  }
                  return null;
                })}
              </mask>
            </defs>

            {isGlobe ? (
              /* ==================== MODE 1: 360° ROTATABLE BRASS GLOBE ==================== */
              <>
                <ellipse cx="500" cy="534" rx="134" ry="15" fill="#090502" opacity="0.58" />
                <ellipse cx="500" cy="534" rx="88" ry="8" fill="#050201" opacity="0.54" />

                {/* Brass Cradle & Turned Walnut Pedestal */}
                <g>
                  <path
                    d="M 500 22 A 234 234 0 0 1 500 490"
                    fill="none"
                    stroke="url(#dualBrassGrad)"
                    strokeWidth="8.5"
                    strokeLinecap="round"
                    filter="url(#dualDropShadow)"
                  />
                  <rect x="495" y="12" width="10" height="28" rx="3" fill="url(#dualBrassGrad)" stroke="#4c3111" strokeWidth="0.9" />
                  <circle cx="500" cy="13" r="6" fill="url(#dualBrassGrad)" stroke="#4c3111" strokeWidth="0.9" />
                  <rect x="495" y="472" width="10" height="26" rx="3" fill="url(#dualBrassGrad)" stroke="#4c3111" strokeWidth="0.9" />
                  <rect x="486" y="492" width="28" height="8" rx="3" fill="url(#dualBrassGrad)" stroke="#4c3111" strokeWidth="0.9" />
                  <path d="M 488 500 L 480 516 L 520 516 L 512 500 Z" fill="url(#dualWalnutGrad)" stroke="#1c0f06" strokeWidth="1" />
                  <rect x="476" y="512" width="48" height="4.5" rx="2" fill="url(#dualBrassGrad)" />
                  <path
                    d="M 432 526 Q 444 516, 500 516 Q 556 516, 568 526 L 578 534 L 422 534 Z"
                    fill="url(#dualWalnutGrad)"
                    stroke="#180d05"
                    strokeWidth="1.2"
                  />
                  <ellipse cx="500" cy="534" rx="78" ry="5" fill="#2c190c" stroke="#c7903d" strokeWidth="0.9" opacity="0.9" />
                </g>

                {/* Engraved Brass Meridian Ring with 72 Ticks */}
                <g filter="url(#dualDropShadow)">
                  <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R + 17} fill="none" stroke="url(#dualBrassGrad)" strokeWidth="6.5" />
                  <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R + 4} fill="none" stroke="url(#dualBrassGrad)" strokeWidth="2.4" />
                  <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R + 10.5} fill="none" stroke="#2a1a0d" strokeWidth="10" opacity="0.86" />
                  {staticGeo.ticks.map((t, idx) => (
                    <line
                      key={`tick-${idx}`}
                      x1={t.x1}
                      y1={t.y1}
                      x2={t.x2}
                      y2={t.y2}
                      stroke={t.major ? "#f3d18d" : "#b88943"}
                      strokeWidth={t.major ? 1.3 : 0.7}
                      opacity={t.major ? 0.92 : 0.65}
                    />
                  ))}
                  <g fontSize="9.5" fontFamily="monospace" fontWeight="700" fill="#f7e3b7" textAnchor="middle">
                    <circle cx={GLOBE_CX} cy={GLOBE_CY - GLOBE_R - 10.5} r="9" fill="#2b190c" stroke="#e5b86e" strokeWidth="1" />
                    <text x={GLOBE_CX} y={GLOBE_CY - GLOBE_R - 7.3}>N</text>
                    <circle cx={GLOBE_CX} cy={GLOBE_CY + GLOBE_R + 10.5} r="9" fill="#2b190c" stroke="#e5b86e" strokeWidth="1" />
                    <text x={GLOBE_CX} y={GLOBE_CY + GLOBE_R + 13.7}>S</text>
                    <circle cx={GLOBE_CX - GLOBE_R - 10.5} cy={GLOBE_CY} r="9" fill="#2b190c" stroke="#e5b86e" strokeWidth="1" />
                    <text x={GLOBE_CX - GLOBE_R - 10.5} y={GLOBE_CY + 3.2}>W</text>
                    <circle cx={GLOBE_CX + GLOBE_R + 10.5} cy={GLOBE_CY} r="9" fill="#2b190c" stroke="#e5b86e" strokeWidth="1" />
                    <text x={GLOBE_CX + GLOBE_R + 10.5} y={GLOBE_CY + 3.2}>E</text>
                  </g>
                </g>

                {/* SPHERICAL GLOBE INTERIOR */}
                <g clipPath="url(#dualSphereClip)">
                  <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} fill="url(#dualSeaGrad)" />
                  <circle cx={GLOBE_CX} cy={GLOBE_CY} r={GLOBE_R} fill="url(#dualWavePat)" opacity="0.78" />

                  {/* Live Dynamically Rotated Great-Circle Graticule */}
                  <g fill="none">
                    {staticGeo.meridians.map((m) => {
                      const d = buildGlobePolylinePath(
                        m.pts,
                        rotLon,
                        rotLat,
                        GLOBE_CX,
                        GLOBE_CY,
                        GLOBE_R
                      );
                      if (!d) return null;
                      const isPrime = m.lon === 0;
                      return (
                        <path
                          key={`dm-${m.lon}`}
                          d={d}
                          style={{ stroke: isPrime ? "var(--tropic-line)" : "var(--sea-grid)" }}
                          strokeWidth={isPrime ? 1.15 : 0.8}
                          strokeDasharray={isPrime ? "4 4" : undefined}
                        />
                      );
                    })}
                    {staticGeo.parallels.map((p) => {
                      const d = buildGlobePolylinePath(
                        p.pts,
                        rotLon,
                        rotLat,
                        GLOBE_CX,
                        GLOBE_CY,
                        GLOBE_R
                      );
                      if (!d) return null;
                      const isPolar = Math.abs(p.lat) === 66;
                      return (
                        <path
                          key={`dp-${p.lat}`}
                          d={d}
                          style={{
                            stroke: isPolar ? "var(--ice-stroke)" : "var(--tropic-line)",
                          }}
                          strokeWidth={p.lat === 0 ? 1.1 : 0.8}
                          strokeDasharray={p.lat === 0 ? undefined : "4 4"}
                          opacity={isPolar ? 0.58 : 0.88}
                        />
                      );
                    })}
                  </g>

                  {/* Realms Clipped Smoothly to Front Hemisphere */}
                  <g>
                    {globeRealms.map(({ st, mainD, isletDs }) => {
                      if (!mainD) return null;
                      const isOpen = isRealmMapOpen(st);
                      const isSelected = st.realm.key === selectedState.realm.key;
                      const fillUrl = st.realm.isIce ? "url(#dualIceGrad)" : "url(#dualLandGrad)";
                      const strokeCol = st.realm.isIce ? "var(--ice-stroke)" : "var(--land-stroke)";
                      const rippleCol = st.realm.isIce ? "var(--ice-ripple)" : "var(--coast-ripple)";

                      return (
                        <g
                          key={`g-realm-${st.realm.key}`}
                          className="world-realm-group"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (dragRef.current.moved) return;
                            handleTerrainClick(st);
                          }}
                          onMouseEnter={() => setHoveredKey(st.realm.key)}
                          onMouseLeave={() => setHoveredKey(null)}
                        >
                          <path
                            d={mainD}
                            fill="none"
                            style={{ stroke: rippleCol }}
                            strokeWidth={st.realm.key === "network" ? (isOpen ? 14 : 6) : isOpen ? 10 : 5}
                            opacity={st.realm.key === "network" ? (isOpen ? 0.52 : 0.22) : isOpen ? 0.34 : 0.16}
                          />
                          {isletDs.map((d, idx) => (
                            <path
                              key={`gi-${st.realm.key}-${idx}`}
                              d={d}
                              fill={fillUrl}
                              style={{ stroke: strokeCol }}
                              strokeWidth="1"
                            />
                          ))}
                          <path
                            d={mainD}
                            fill={fillUrl}
                            style={{ stroke: isSelected ? "var(--brass-bright)" : strokeCol }}
                            strokeWidth={isSelected ? 2.4 : 1.5}
                            filter="url(#dualLandShadow)"
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* Fog-of-War Veil on Globe */}
                  <rect
                    x="0"
                    y="0"
                    width="1000"
                    height="562"
                    mask="url(#dualGlobeFogMask)"
                    style={{ fill: "var(--shadow-veil)", pointerEvents: "none" }}
                  />

                  {/* Binaria Ocean & 5 Guild Seas Watermark Labels on Globe */}
                  <g style={{ pointerEvents: "none" }}>
                    {WORLD_SEA_GEO_LABELS.map((sea) => {
                      const p = projectOrthographic(
                        sea.lon,
                        sea.lat,
                        rotLon,
                        rotLat,
                        GLOBE_CX,
                        GLOBE_CY,
                        GLOBE_R
                      );
                      if (!p.visible || p.z < 0.2) return null;
                      return (
                        <g
                          key={`gsea-${sea.id}`}
                          transform={`translate(${p.x}, ${p.y})`}
                          opacity={Math.min(0.68, 0.22 + p.z * 0.48)}
                        >
                          <text
                            textAnchor="middle"
                            y={0}
                            fontSize={sea.primary ? "11" : "9"}
                            fontWeight="700"
                            letterSpacing={sea.primary ? "1.5" : "0.8"}
                            style={{
                              fill: sea.primary ? "var(--brass-bright)" : "var(--ink-muted)",
                              textShadow: "0 1px 2px rgba(0,0,0,0.45)",
                            }}
                          >
                            {sea.label}
                          </text>
                          <text
                            textAnchor="middle"
                            y={10.5}
                            fontSize="7"
                            fontWeight="600"
                            style={{ fill: "var(--ink-muted)", opacity: 0.78 }}
                          >
                            {sea.sub}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Great-Circle Routes on Globe */}
                  <g style={{ pointerEvents: "none" }}>
                    {globeRealms.map(({ st, routeD }) => {
                      const isOpen = isRealmMapOpen(st);
                      if (!routeD || (!isOpen && st.visibility === "shrouded")) return null;
                      const isDone = st.visibility === "completed";
                      const isGated = !isOpen && st.visibility === "gated";
                      return (
                        <path
                          key={`groute-${st.realm.key}`}
                          d={routeD}
                          fill="none"
                          style={{
                            stroke: isDone
                              ? "var(--route-done)"
                              : isGated
                                ? "var(--route-todo)"
                                : "var(--route-active)",
                          }}
                          strokeWidth={isDone ? 2.6 : 2.1}
                          strokeDasharray={isDone ? undefined : isGated ? "4 6" : "6 5"}
                          className={
                            isOpen && !isDone ? "voyage-route-animated" : undefined
                          }
                          opacity={isGated ? 0.56 : 0.94}
                        />
                      );
                    })}
                  </g>

                  {/* Continent Labels on Visible Hemisphere */}
                  <g>
                    {globeRealms.map(({ st, centerProj }) => {
                      if (!centerProj.visible || centerProj.z < 0.12) return null;
                      const isOpen = isRealmMapOpen(st);
                      const isGated = !isOpen && st.visibility === "gated";
                      const isSelected = st.realm.key === selectedState.realm.key;
                      const isAntarctica = st.realm.key === "network";
                      const fade = Math.min(1, (centerProj.z - 0.1) * 3.5);
                      const badgeW = isAntarctica ? 136 : st.realm.isIce ? 122 : 108;
                      const badgeH = isAntarctica ? 34 : 30;

                      if (!isOpen && st.visibility === "shrouded") {
                        return (
                          <g
                            key={`gb-${st.realm.key}`}
                            transform={`translate(${centerProj.x.toFixed(1)}, ${centerProj.y.toFixed(1)})`}
                            opacity={fade * 0.65}
                            className="cursor-pointer"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (dragRef.current.moved) return;
                              handleSelectRealmWithSpin(st.realm.key);
                            }}
                          >
                            <rect
                              x="-42"
                              y="-10"
                              width="84"
                              height="20"
                              rx="5"
                              style={{ fill: "var(--badge-bg)", stroke: "var(--frame-border)" }}
                              strokeWidth="1"
                              fillOpacity="0.86"
                            />
                            <text
                              x="0"
                              y="3.5"
                              textAnchor="middle"
                              fontSize="9.8"
                              fontWeight="600"
                              style={{ fill: "var(--ink-muted)" }}
                            >
                              미개척 · {st.realm.subject.split(" ")[0]}
                            </text>
                          </g>
                        );
                      }

                      return (
                        <g
                          key={`gb-${st.realm.key}`}
                          transform={`translate(${centerProj.x.toFixed(1)}, ${centerProj.y.toFixed(1)})`}
                          opacity={fade}
                          className="cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (dragRef.current.moved) return;
                            handleTerrainClick(st);
                          }}
                        >
                          <rect
                            x={-badgeW / 2}
                            y={-badgeH / 2}
                            width={badgeW}
                            height={badgeH}
                            rx={isAntarctica ? "8.5" : "7"}
                            style={{
                              fill: "var(--badge-bg)",
                              stroke: isSelected
                                ? "var(--brass-bright)"
                                : st.visibility === "completed"
                                  ? "var(--chart-patina)"
                                  : st.realm.isIce
                                    ? "var(--ice-stroke)"
                                    : "var(--frame-border)",
                            }}
                            strokeWidth={isSelected ? 2.1 : isAntarctica ? 1.8 : 1.2}
                            fillOpacity="0.98"
                          />
                          <text
                            x="0"
                            y={isAntarctica ? "-2.5" : "-2"}
                            textAnchor="middle"
                            fontSize={isAntarctica ? "11.2" : "10.2"}
                            fontWeight="700"
                            className="font-display"
                            style={{ fill: "var(--ink-main)" }}
                          >
                            {st.realm.name}
                          </text>
                          <text
                            x="0"
                            y={isAntarctica ? "11.5" : "10.5"}
                            textAnchor="middle"
                            fontSize={isAntarctica ? "9.5" : "9.2"}
                            fontWeight="600"
                            style={{
                              fill:
                                st.visibility === "completed"
                                  ? "var(--chart-patina)"
                                  : isGated
                                    ? "var(--ink-muted)"
                                    : "var(--brass)",
                            }}
                          >
                            {st.bundle
                              ? `${st.realm.subject.split(" ")[0]} · ${st.progressPercent}%`
                              : st.realm.directSiteUrl
                                ? `${st.realm.subject.split(" ")[0]} · 바로 이동`
                                : isOpen
                                  ? `${st.realm.subject.split(" ")[0]} · ${st.progressPercent}%`
                                  : "관문 대기 · 자격 인증"}
                          </text>
                          {st.hasOfflineCert && (
                            <g transform={`translate(${badgeW / 2 - 3}, -13)`}>
                              <circle
                                cx="0"
                                cy="0"
                                r="9.5"
                                style={{ fill: "var(--wax-crimson)", stroke: "var(--brass-bright)" }}
                                strokeWidth="1.6"
                              />
                              <text x="0" y="3.2" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fdfaf3">
                                印
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>

                  {/* Central Hub on Globe (탐험가의 서재) */}
                  {hubProj.visible && hubProj.z > 0.12 && (
                    <g
                      transform={`translate(${hubProj.x.toFixed(1)}, ${hubProj.y.toFixed(1)})`}
                      opacity={Math.min(1, (hubProj.z - 0.1) * 3.5)}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (dragRef.current.moved) return;
                        setFullscreen(false);
                        onOpenStudy();
                      }}
                    >
                      <circle
                        cx="0"
                        cy="0"
                        r="16"
                        style={{ fill: "var(--badge-bg)", stroke: "var(--brass)" }}
                        strokeWidth="2"
                        filter="url(#dualLandShadow)"
                      />
                      <g
                        className="world-hub-needle"
                        style={{ transform: `rotate(${focusedRealm.needleDeg}deg)` }}
                      >
                        <polygon points="0,-11 3.2,0 0,2 -3.2,0" style={{ fill: "var(--brass-bright)" }} />
                        <polygon points="0,11 3.2,0 0,-2 -3.2,0" style={{ fill: "var(--chart-patina)" }} />
                      </g>
                      <rect
                        x="-49"
                        y="20"
                        width="98"
                        height="19"
                        rx="5"
                        style={{ fill: "var(--badge-bg)", stroke: "var(--brass)" }}
                        strokeWidth="1.3"
                      />
                      <text
                        x="0"
                        y="33"
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="700"
                        className="font-display"
                        style={{ fill: "var(--ink-main)" }}
                      >
                        아스트롤라베 환성
                      </text>
                    </g>
                  )}

                  {/* Explorer Pin on Globe */}
                  {!activeVoyage &&
                    selectedGlobe &&
                    selectedGlobe.portProj.visible &&
                    selectedGlobe.portProj.z > 0.15 &&
                    (selectedState.visibility === "assigned" ||
                      selectedState.visibility === "completed") && (
                      <g
                        transform={`translate(${selectedGlobe.portProj.x.toFixed(1)}, ${(selectedGlobe.portProj.y - 6).toFixed(1)}) scale(0.84)`}
                        style={{ pointerEvents: "none" }}
                        filter="url(#dualLandShadow)"
                      >
                        <g className="voyage-ship-bob">
                          <path
                            d="M -7 -5 L 0 5 L 7 -5 Z"
                            style={{ fill: "var(--brass-bright)", stroke: "var(--ink-main)" }}
                            strokeWidth="1"
                          />
                          <circle
                            cx="0"
                            cy="-21"
                            r="17.5"
                            style={{ fill: "var(--badge-bg)", stroke: "var(--brass-bright)" }}
                            strokeWidth="2.4"
                          />
                          <image
                            href="/images/compaz-traveler-emblem.jpg"
                            x="-17"
                            y="-38"
                            width="34"
                            height="34"
                            preserveAspectRatio="xMidYMid slice"
                            clipPath="url(#dualTravelerClip)"
                          />
                        </g>
                      </g>
                    )}

                  {/* Active 2D Sailing Ship Voyage Animation on Globe */}
                  {activeVoyage && activeVoyageSample && (() => {
                    const shipProj = projectOrthographic(
                      activeVoyageSample.current.lon,
                      activeVoyageSample.current.lat,
                      rotLon,
                      rotLat,
                      GLOBE_CX,
                      GLOBE_CY,
                      GLOBE_R
                    );
                    const prevProj = projectOrthographic(
                      activeVoyageSample.previous.lon,
                      activeVoyageSample.previous.lat,
                      rotLon,
                      rotLat,
                      GLOBE_CX,
                      GLOBE_CY,
                      GLOBE_R
                    );
                    const destSpec = REALM_GEO_SPECS[activeVoyage.realmKey];
                    const destPort = projectOrthographic(
                      destSpec.port.lon,
                      destSpec.port.lat,
                      rotLon,
                      rotLat,
                      GLOBE_CX,
                      GLOBE_CY,
                      GLOBE_R
                    );
                    const wakePath = buildGlobePolylinePath(
                      activeVoyageSample.traveled,
                      rotLon,
                      rotLat,
                      GLOBE_CX,
                      GLOBE_CY,
                      GLOBE_R
                    );
                    const facing: 1 | -1 = shipProj.x - prevProj.x < -0.15 ? -1 : 1;
                    const pulseR = 8 + Math.sin(activeVoyage.progress * Math.PI * 6) * 4;

                    return (
                      <g style={{ pointerEvents: "none" }}>
                        {wakePath && (
                          <path
                            d={wakePath}
                            fill="none"
                            stroke="#f2c464"
                            strokeWidth="3.4"
                            strokeLinecap="round"
                            opacity="0.92"
                          />
                        )}
                        {destPort.visible && (
                          <g transform={`translate(${destPort.x.toFixed(1)}, ${destPort.y.toFixed(1)})`}>
                            <circle
                              cx="0"
                              cy="0"
                              r={pulseR}
                              fill="none"
                              stroke="#f2c464"
                              strokeWidth="2.2"
                              opacity="0.85"
                            />
                            <circle cx="0" cy="0" r="4" fill="#d9a44f" stroke="#fdfaf3" strokeWidth="1.2" />
                          </g>
                        )}
                        {shipProj.visible && (
                          <g filter="url(#dualLandShadow)">
                            <SailingShip2D
                              x={shipProj.x}
                              y={shipProj.y - 4}
                              facing={facing}
                              progress={activeVoyage.progress}
                              scale={1.08}
                            />
                          </g>
                        )}
                      </g>
                    );
                  })()}

                  {/* True Spherical Limb Shading & Varnish Specular Sheen */}
                  <circle
                    cx={GLOBE_CX}
                    cy={GLOBE_CY}
                    r={GLOBE_R}
                    fill="url(#dualSphereShade)"
                    style={{ pointerEvents: "none" }}
                  />
                  <circle
                    cx={GLOBE_CX}
                    cy={GLOBE_CY}
                    r={GLOBE_R}
                    fill="url(#dualSpecular)"
                    style={{ pointerEvents: "none" }}
                  />
                  <circle
                    cx={GLOBE_CX}
                    cy={GLOBE_CY}
                    r={GLOBE_R - 0.8}
                    fill="none"
                    stroke="#e5b86e"
                    strokeWidth="1.2"
                    opacity="0.45"
                    style={{ pointerEvents: "none" }}
                  />
                </g>
              </>
            ) : (
              /* ==================== MODE 2: UNFOLDED FLAT ROBINSON WORLD MAP ==================== */
              <>
                {/* Antique Parchment Map Sheet Unrolled on Study Desk */}
                <g filter="url(#dualDropShadow)">
                  <rect
                    x="22"
                    y="22"
                    width="956"
                    height="518"
                    rx="14"
                    style={{ fill: "var(--frame-bg)", stroke: "url(#dualBrassGrad)" }}
                    strokeWidth="2.4"
                  />
                  <rect
                    x="30"
                    y="30"
                    width="940"
                    height="502"
                    rx="10"
                    fill="none"
                    style={{ stroke: "var(--frame-border)" }}
                    strokeWidth="1"
                    strokeDasharray="4 4"
                    opacity="0.7"
                  />
                </g>

                {/* Unfolded Robinson Elliptical World Map */}
                <g clipPath="url(#dualFlatClip)">
                  <rect x="30" y="30" width="940" height="502" fill="url(#dualSeaGrad)" />
                  <rect x="30" y="30" width="940" height="502" fill="url(#dualWavePat)" opacity="0.82" />

                  {/* Graticule */}
                  <g fill="none">
                    {staticGeo.robinsonMeridians.map((m) => (
                      <path
                        key={`fm-${m.lon}`}
                        d={m.d}
                        style={{ stroke: m.lon === 0 ? "var(--tropic-line)" : "var(--sea-grid)" }}
                        strokeWidth={m.lon === 0 ? 1.15 : 0.8}
                        strokeDasharray={m.lon === 0 ? "4 4" : undefined}
                      />
                    ))}
                    {staticGeo.robinsonParallels.map((p) => (
                      <path
                        key={`fp-${p.lat}`}
                        d={p.d}
                        style={{
                          stroke: Math.abs(p.lat) === 66 ? "var(--ice-stroke)" : "var(--tropic-line)",
                        }}
                        strokeWidth={p.lat === 0 ? 1.1 : 0.8}
                        strokeDasharray={p.lat === 0 ? undefined : "4 4"}
                        opacity={Math.abs(p.lat) === 66 ? 0.58 : 0.88}
                      />
                    ))}
                  </g>

                  {/* All Continents Unfolded Together */}
                  <g>
                    {realmStates.map((st) => {
                      const flat = staticGeo.robinsonRealms.get(st.realm.key);
                      if (!flat) return null;
                      const isOpen = isRealmMapOpen(st);
                      const isSelected = st.realm.key === selectedState.realm.key;
                      const fillUrl = st.realm.isIce ? "url(#dualIceGrad)" : "url(#dualLandGrad)";
                      const strokeCol = st.realm.isIce ? "var(--ice-stroke)" : "var(--land-stroke)";
                      const rippleCol = st.realm.isIce ? "var(--ice-ripple)" : "var(--coast-ripple)";

                      return (
                        <g
                          key={`f-realm-${st.realm.key}`}
                          className="world-realm-group"
                          onClick={() => handleTerrainClick(st)}
                          onMouseEnter={() => setHoveredKey(st.realm.key)}
                          onMouseLeave={() => setHoveredKey(null)}
                        >
                          <path
                            d={flat.mainD}
                            fill="none"
                            style={{ stroke: rippleCol }}
                            strokeWidth={isOpen ? 12 : 6}
                            opacity={isOpen ? 0.34 : 0.16}
                          />
                          {flat.isletDs.map((d, idx) => (
                            <path
                              key={`fi-${st.realm.key}-${idx}`}
                              d={d}
                              fill={fillUrl}
                              style={{ stroke: strokeCol }}
                              strokeWidth="1.1"
                            />
                          ))}
                          <path
                            d={flat.mainD}
                            fill={fillUrl}
                            style={{ stroke: isSelected ? "var(--brass-bright)" : strokeCol }}
                            strokeWidth={isSelected ? 2.5 : 1.6}
                            filter="url(#dualLandShadow)"
                          />
                        </g>
                      );
                    })}
                  </g>

                  {/* Fog-of-War Veil */}
                  <rect
                    x="0"
                    y="0"
                    width="1000"
                    height="562"
                    mask="url(#dualFlatFogMask)"
                    style={{ fill: "var(--shadow-veil)", pointerEvents: "none" }}
                  />

                  {/* Binaria Ocean & 5 Guild Seas Watermark Labels on Flat Map */}
                  <g style={{ pointerEvents: "none" }}>
                    {WORLD_SEA_GEO_LABELS.map((sea) => {
                      const p = projectRobinson(sea.lon, sea.lat);
                      return (
                        <g
                          key={`fsea-${sea.id}`}
                          transform={`translate(${p.x}, ${p.y})`}
                          opacity={0.62}
                        >
                          <text
                            textAnchor="middle"
                            y={0}
                            fontSize={sea.primary ? "11.5" : "9.5"}
                            fontWeight="700"
                            letterSpacing={sea.primary ? "1.6" : "0.9"}
                            style={{
                              fill: sea.primary ? "var(--brass-bright)" : "var(--ink-muted)",
                              textShadow: "0 1px 2px rgba(0,0,0,0.45)",
                            }}
                          >
                            {sea.label}
                          </text>
                          <text
                            textAnchor="middle"
                            y={11}
                            fontSize="7.2"
                            fontWeight="600"
                            style={{ fill: "var(--ink-muted)", opacity: 0.78 }}
                          >
                            {sea.sub}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  {/* Great-Circle Routes */}
                  <g style={{ pointerEvents: "none" }}>
                    {realmStates.map((st) => {
                      const flat = staticGeo.robinsonRealms.get(st.realm.key);
                      const isOpen = isRealmMapOpen(st);
                      if (!flat || (!isOpen && st.visibility === "shrouded")) return null;
                      const isDone = st.visibility === "completed";
                      const isGated = !isOpen && st.visibility === "gated";
                      return (
                        <path
                          key={`froute-${st.realm.key}`}
                          d={flat.routeD}
                          fill="none"
                          style={{
                            stroke: isDone
                              ? "var(--route-done)"
                              : isGated
                                ? "var(--route-todo)"
                                : "var(--route-active)",
                          }}
                          strokeWidth={isDone ? 2.8 : 2.2}
                          strokeDasharray={isDone ? undefined : isGated ? "4 6" : "6 5"}
                          className={
                            isOpen && !isDone ? "voyage-route-animated" : undefined
                          }
                          opacity={isGated ? 0.56 : 0.94}
                        />
                      );
                    })}
                  </g>

                  {/* All Continent Badges */}
                  <g>
                    {realmStates.map((st) => {
                      const flat = staticGeo.robinsonRealms.get(st.realm.key);
                      if (!flat) return null;
                      const isOpen = isRealmMapOpen(st);
                      const isGated = !isOpen && st.visibility === "gated";
                      const isSelected = st.realm.key === selectedState.realm.key;
                      const badgeW = st.realm.isIce ? 128 : 116;

                      if (!isOpen && st.visibility === "shrouded") {
                        return (
                          <g
                            key={`fb-${st.realm.key}`}
                            transform={`translate(${flat.center.x.toFixed(1)}, ${flat.center.y.toFixed(1)})`}
                            opacity="0.65"
                            className="cursor-pointer"
                            onClick={() => onSelectRealm(st.realm.key)}
                          >
                            <rect
                              x="-44"
                              y="-10"
                              width="88"
                              height="20"
                              rx="5"
                              style={{ fill: "var(--badge-bg)", stroke: "var(--frame-border)" }}
                              strokeWidth="1"
                              fillOpacity="0.86"
                            />
                            <text
                              x="0"
                              y="3.5"
                              textAnchor="middle"
                              fontSize="10"
                              fontWeight="600"
                              style={{ fill: "var(--ink-muted)" }}
                            >
                              미개척 · {st.realm.subject.split(" ")[0]}
                            </text>
                          </g>
                        );
                      }

                      return (
                        <g
                          key={`fb-${st.realm.key}`}
                          transform={`translate(${flat.center.x.toFixed(1)}, ${flat.center.y.toFixed(1)})`}
                          className="cursor-pointer"
                          onClick={() => handleTerrainClick(st)}
                        >
                          <rect
                            x={-badgeW / 2}
                            y="-16"
                            width={badgeW}
                            height="32"
                            rx="7"
                            style={{
                              fill: "var(--badge-bg)",
                              stroke: isSelected
                                ? "var(--brass-bright)"
                                : st.visibility === "completed"
                                  ? "var(--chart-patina)"
                                  : st.realm.isIce
                                    ? "var(--ice-stroke)"
                                    : "var(--frame-border)",
                            }}
                            strokeWidth={isSelected ? 2 : 1.3}
                            fillOpacity="0.96"
                          />
                          <text
                            x="0"
                            y="-2"
                            textAnchor="middle"
                            fontSize="10.8"
                            fontWeight="700"
                            className="font-display"
                            style={{ fill: "var(--ink-main)" }}
                          >
                            {st.realm.name}
                          </text>
                          <text
                            x="0"
                            y="11"
                            textAnchor="middle"
                            fontSize="9.6"
                            fontWeight="600"
                            style={{
                              fill:
                                st.visibility === "completed"
                                  ? "var(--chart-patina)"
                                  : isGated
                                    ? "var(--ink-muted)"
                                    : "var(--brass)",
                            }}
                          >
                            {st.bundle
                              ? `${st.realm.subject.split(" ")[0]} · ${st.progressPercent}%`
                              : st.realm.directSiteUrl
                                ? `${st.realm.subject.split(" ")[0]} · 바로 이동`
                                : isOpen
                                  ? `${st.realm.subject.split(" ")[0]} · ${st.progressPercent}%`
                                  : "관문 대기 · 자격 인증"}
                          </text>
                          {st.hasOfflineCert && (
                            <g transform={`translate(${badgeW / 2 - 3}, -14)`}>
                              <circle
                                cx="0"
                                cy="0"
                                r="10"
                                style={{ fill: "var(--wax-crimson)", stroke: "var(--brass-bright)" }}
                                strokeWidth="1.6"
                              />
                              <text x="0" y="3.4" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#fdfaf3">
                                印
                              </text>
                            </g>
                          )}
                        </g>
                      );
                    })}
                  </g>

                  {/* Central Hub on Unfolded Flat Map */}
                  <g
                    transform={`translate(${staticGeo.robinsonHub.x.toFixed(1)}, ${staticGeo.robinsonHub.y.toFixed(1)})`}
                    className="cursor-pointer"
                    onClick={() => {
                      setFullscreen(false);
                      onOpenStudy();
                    }}
                  >
                    <circle
                      cx="0"
                      cy="0"
                      r="17"
                      style={{ fill: "var(--badge-bg)", stroke: "var(--brass)" }}
                      strokeWidth="2.1"
                      filter="url(#dualLandShadow)"
                    />
                    <g
                      className="world-hub-needle"
                      style={{ transform: `rotate(${focusedRealm.needleDeg}deg)` }}
                    >
                      <polygon points="0,-12 3.4,0 0,2 -3.4,0" style={{ fill: "var(--brass-bright)" }} />
                      <polygon points="0,12 3.4,0 0,-2 -3.4,0" style={{ fill: "var(--chart-patina)" }} />
                    </g>
                    <rect
                      x="-51"
                      y="21"
                      width="102"
                      height="20"
                      rx="5"
                      style={{ fill: "var(--badge-bg)", stroke: "var(--brass)" }}
                      strokeWidth="1.4"
                    />
                    <text
                      x="0"
                      y="34.5"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      className="font-display"
                      style={{ fill: "var(--ink-main)" }}
                    >
                      아스트롤라베 환성
                    </text>
                  </g>

                  {/* Explorer Pin on Flat Map */}
                  {!activeVoyage &&
                    selectedFlat &&
                    (selectedState.visibility === "assigned" ||
                      selectedState.visibility === "completed") && (
                      <g
                        style={{
                          transform: `translate(${selectedFlat.port.x}px, ${selectedFlat.port.y - 6}px)`,
                          transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
                          pointerEvents: "none",
                        }}
                        filter="url(#dualLandShadow)"
                      >
                        <g className="voyage-ship-bob" transform="scale(0.84)">
                          <path
                            d="M -7 -5 L 0 5 L 7 -5 Z"
                            style={{ fill: "var(--brass-bright)", stroke: "var(--ink-main)" }}
                            strokeWidth="1"
                          />
                          <circle
                            cx="0"
                            cy="-21"
                            r="17.5"
                            style={{ fill: "var(--badge-bg)", stroke: "var(--brass-bright)" }}
                            strokeWidth="2.4"
                          />
                          <image
                            href="/images/compaz-traveler-emblem.jpg"
                            x="-17"
                            y="-38"
                            width="34"
                            height="34"
                            preserveAspectRatio="xMidYMid slice"
                            clipPath="url(#dualTravelerClip)"
                          />
                        </g>
                      </g>
                    )}

                  {/* Active 2D Sailing Ship Voyage Animation on Flat Map */}
                  {activeVoyage && activeVoyageSample && (() => {
                    const shipPos = projectRobinson(
                      activeVoyageSample.current.lon,
                      activeVoyageSample.current.lat
                    );
                    const prevPos = projectRobinson(
                      activeVoyageSample.previous.lon,
                      activeVoyageSample.previous.lat
                    );
                    const destFlat = staticGeo.robinsonRealms.get(activeVoyage.realmKey);
                    const wakePath = buildRobinsonPolylinePath(activeVoyageSample.traveled);
                    const facing: 1 | -1 = shipPos.x - prevPos.x < -0.15 ? -1 : 1;
                    const pulseR = 9 + Math.sin(activeVoyage.progress * Math.PI * 6) * 4.5;

                    return (
                      <g style={{ pointerEvents: "none" }}>
                        <path
                          d={wakePath}
                          fill="none"
                          stroke="#f2c464"
                          strokeWidth="3.6"
                          strokeLinecap="round"
                          opacity="0.92"
                        />
                        {destFlat && (
                          <g
                            transform={`translate(${destFlat.port.x.toFixed(1)}, ${destFlat.port.y.toFixed(1)})`}
                          >
                            <circle
                              cx="0"
                              cy="0"
                              r={pulseR}
                              fill="none"
                              stroke="#f2c464"
                              strokeWidth="2.2"
                              opacity="0.85"
                            />
                            <circle cx="0" cy="0" r="4.2" fill="#d9a44f" stroke="#fdfaf3" strokeWidth="1.2" />
                          </g>
                        )}
                        <g filter="url(#dualLandShadow)">
                          <SailingShip2D
                            x={shipPos.x}
                            y={shipPos.y - 4}
                            facing={facing}
                            progress={activeVoyage.progress}
                            scale={1.12}
                          />
                        </g>
                      </g>
                    );
                  })()}
                </g>

                {/* Crisp Robinson Oval Border */}
                <path
                  d={staticGeo.robinsonOutline}
                  fill="none"
                  style={{ stroke: "var(--frame-border)", pointerEvents: "none" }}
                  strokeWidth="2.2"
                />
                <text
                  x="500"
                  y="534"
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="monospace"
                  letterSpacing="2.4"
                  style={{ fill: "var(--ink-muted)" }}
                >
                  COMPAZPLAY · MY HORIZON · UNFOLDED WORLD ATLAS
                </text>
              </>
            )}
          </svg>

          {/* Confirmation Dialog ("이동하시겠습니까?") */}
          {pendingVoyageState && !activeVoyage && (
            <div
              className="absolute inset-0 z-40 flex items-center justify-center bg-[#140d07]/45 backdrop-blur-[2px] p-4"
              onClick={() => setPendingVoyageKey(null)}
            >
              <div
                className="w-full max-w-sm rounded-3xl border border-[#c9913f] bg-[#fbf5e7] text-[#2b1e12] shadow-2xl p-5 space-y-4"
                role="dialog"
                aria-modal="true"
                aria-label={`${pendingVoyageState.realm.name} 이동 확인`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-2xl border border-[#d6b67c] bg-[#f3e7ce] flex items-center justify-center shrink-0">
                      <svg viewBox="-36 -28 64 42" className="w-10 h-7" aria-hidden="true">
                        <SailingShip2D x={0} y={0} facing={1} progress={0.18} scale={0.95} />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-[#8b622c] truncate">
                        {pendingVoyageState.realm.ringLabel}
                      </div>
                      <h3 className="font-display text-lg font-bold leading-tight truncate">
                        {pendingVoyageState.realm.name}
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingVoyageKey(null)}
                    className="p-1.5 rounded-xl border border-[#dfd0b4] text-[#6d5538] hover:text-[#2b1e12] hover:border-[#b47d35] transition cursor-pointer"
                    aria-label="닫기"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-2xl border border-[#e3d4b7] bg-[#f5ecda] px-3.5 py-3 space-y-1">
                  <p className="text-sm font-semibold text-[#2b1e12]">
                    {pendingVoyageState.realm.name}(으)로 이동하시겠습니까?
                  </p>
                  <p className="text-xs text-[#695237] leading-relaxed">
                    {pendingVoyageState.realm.directSiteUrl
                      ? `${pendingVoyageState.realm.directSiteUrl.replace(/^https?:\/\//, "")} · 현재 계정 그대로 항해하여 접속합니다.`
                      : `${pendingVoyageState.realm.subject} 대륙 탐사 지도로 출항합니다.`}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  {pendingVoyageState.realm.directSiteUrl ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          startVoyage(
                            pendingVoyageState.realm.key,
                            "site",
                            pendingVoyageState.realm.directSiteUrl
                          )
                        }
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9a6b2f] hover:bg-[#825824] text-[#fdfaf3] text-xs font-bold shadow-xs transition cursor-pointer"
                      >
                        <Anchor className="w-3.5 h-3.5" />
                        <span>출항하여 이동하기</span>
                      </button>
                      {pendingVoyageState.bundle && (
                        <button
                          type="button"
                          onClick={() => startVoyage(pendingVoyageState.realm.key, "detail")}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#c9913f] bg-[#fbf5e7] hover:bg-[#f2e5ca] text-[#7a501d] text-xs font-semibold transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>대륙 탐사 지도로 항해</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => startVoyage(pendingVoyageState.realm.key, "detail")}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#9a6b2f] hover:bg-[#825824] text-[#fdfaf3] text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      <Anchor className="w-3.5 h-3.5" />
                      <span>출항하여 탐사 지도 열기</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setPendingVoyageKey(null)}
                    className="w-full py-2 rounded-xl border border-[#ded0b6] bg-transparent hover:bg-[#f1e6cf] text-[#6b543a] text-xs font-medium transition cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active 2D Voyage Progress HUD */}
          {activeVoyage && activeVoyageState && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-4 z-40 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-[#d8a759]/80 bg-[#1c130b]/92 text-[#f7ecd7] px-4 py-3 shadow-2xl space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <Anchor className="w-3.5 h-3.5 text-[#f0c778] shrink-0" />
                  <span className="font-display font-bold truncate">
                    {activeVoyageState.realm.name}(으)로 항해 중...
                  </span>
                </div>
                <span className="font-mono text-[11px] text-[#f0c778] tabular-nums shrink-0">
                  {Math.round(activeVoyage.progress * 100)}%
                </span>
              </div>

              <div className="relative h-2 rounded-full bg-[#362415] overflow-hidden">
                <div
                  className="h-full rounded-full transition-[width] duration-75"
                  style={{
                    width: `${Math.round(activeVoyage.progress * 100)}%`,
                    background: "linear-gradient(90deg, #b47d35 0%, #f2c464 100%)",
                  }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[#cbb89d]">
                <span className="truncate">
                  탐험가의 서재 → {activeVoyageState.realm.name}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const { realmKey, kind, targetUrl } = activeVoyage;
                      cancelVoyage();
                      executeVoyageArrival(realmKey, kind, targetUrl);
                    }}
                    className="px-2 py-0.5 rounded-md bg-[#9a6b2f] hover:bg-[#b47d35] text-[#fdfaf3] font-semibold transition cursor-pointer"
                  >
                    바로 이동
                  </button>
                  <button
                    type="button"
                    onClick={cancelVoyage}
                    className="px-2 py-0.5 rounded-md border border-[#d8a759]/40 hover:border-[#f0c778] text-[#e5d3b5] transition cursor-pointer"
                  >
                    취소
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Dual Mode — Rotatable Brass Globe OR Unfolded Flat World Map */}
        <section className="lg:col-span-8 xl:col-span-9 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-sm">
          <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span className="font-display font-bold text-sm">
                나의 지평선 · {projectionMode === "globe" ? "회전 황동 지구본" : "펼침 세계 전도"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Dual Mode Toggle: 지구본 회전 vs 지도 펴서 보기 */}
              <div
                className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] p-0.5 text-[11px]"
                role="group"
                aria-label="지구본 회전 / 지도 펴서 보기 전환"
              >
                <button
                  type="button"
                  onClick={() => setProjectionMode("globe")}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    projectionMode === "globe"
                      ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>지구본 회전</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoSpin(false);
                    setProjectionMode("flat");
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition cursor-pointer ${
                    projectionMode === "flat"
                      ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>지도 펴서 보기</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setChartMode((m) => (m === "light" ? "dark" : "light"))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-medium transition cursor-pointer"
              >
                {chartMode === "light" ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>햇살 서재</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>촛불 서재</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFullscreen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-semibold transition cursor-pointer"
                title="전체 화면으로 확대"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span className="hidden sm:inline">전체 화면</span>
              </button>
            </div>
          </div>

          {!isFullscreen && renderInteractiveStage(false)}
        </section>

        {/* Right: Continent Info & Explorer Commission Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
          <div className="pb-3 border-b border-[var(--border)] space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1 font-mono text-[var(--fg-muted)]">
                {selectedState.realm.isIce ? (
                  <Snowflake className="w-3.5 h-3.5 text-[var(--patina)]" />
                ) : (
                  <Compass className="w-3.5 h-3.5 text-[var(--primary)]" />
                )}
                {selectedState.realm.ringLabel}
              </span>
              {selectedState.hasOfflineCert && (
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold text-[#fdfaf3]"
                  style={{ backgroundColor: "var(--wax)" }}
                >
                  <Award className="w-3 h-3" />
                  공인
                </span>
              )}
            </div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              {selectedState.realm.name}
            </h2>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
              {selectedState.bundle?.roadmap.description ??
                `${selectedState.realm.subject} 과정을 탐사하는 ${selectedState.realm.direction}입니다.`}
            </p>
          </div>

          {selectedState.bundle ? (
            <div className="space-y-3">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--fg-muted)]">대륙 탐사 진척도</span>
                  <span className="font-bold tabular-nums text-[var(--primary)]">
                    {selectedState.progressPercent}% ({selectedState.completedSteps}/
                    {selectedState.totalSteps})
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${selectedState.progressPercent}%`,
                      backgroundColor:
                        selectedState.progressPercent === 100
                          ? "var(--patina)"
                          : "var(--primary)",
                    }}
                  />
                </div>
                <div className="text-[11px] text-[var(--fg-muted)]">
                  캡스톤 유물:{" "}
                  <strong className="text-[var(--fg)]">
                    {selectedState.realm.capstoneRelicTitle}
                  </strong>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onEnterRealmDetail(selectedState.realm.key)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>대륙 탐사 지도 열기</span>
              </button>
            </div>
          ) : selectedState.realm.directSiteUrl ? (
            <div
              className="rounded-2xl border border-[var(--border-strong)] p-3.5 text-xs space-y-2"
              style={{ backgroundColor: "var(--patina-soft)" }}
            >
              <div className="font-semibold text-[var(--patina)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>실습 대륙 오픈</span>
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                현재 로그인한 compazplay 계정 그대로 바로 이동해 실습할 수 있습니다.
              </p>
            </div>
          ) : selectedState.visibility === "gated" ? (
            <div
              className="rounded-2xl border border-[var(--border-strong)] p-3.5 text-xs space-y-2.5"
              style={{ backgroundColor: "var(--brass-soft)" }}
            >
              <div className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>심화 대륙 진입 관문</span>
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                {selectedState.realm.prereqText}을(를) 완료하면 열립니다. 경력·이직자라면 탐험 자격
                인증으로 바로 열 수 있습니다.
              </p>
              {onGrantLicense && (
                <button
                  type="button"
                  onClick={() => onGrantLicense(selectedState.realm.key)}
                  className="w-full py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer"
                >
                  탐험 자격 인증 체험 (직행)
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-xs space-y-1.5">
              <div className="font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
                <span>지평선 너머 미개척 대륙</span>
              </div>
              <p className="text-[var(--fg-muted)] leading-relaxed">
                현재 배정되지 않은 권역은 그림자 안개(Fog of War)로 가려져 있습니다. 강사가 해당
                과정 로드맵을 배정하면 즉시 지평선이 열립니다.
              </p>
            </div>
          )}

          {selectedState.realm.directSiteUrl && (
            <a
              href={selectedState.realm.directSiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[var(--primary)] bg-[var(--bg)] hover:bg-[var(--primary)] hover:text-[var(--primary-fg)] text-[var(--primary)] text-xs font-semibold transition"
            >
              <span>{selectedState.realm.directSiteLabel ?? "교육 사이트 바로 이동"}</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </a>
          )}

          <button
            type="button"
            onClick={onOpenStudy}
            className="w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] p-3.5 text-left transition cursor-pointer space-y-1"
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[var(--primary)]" />
                탐험가의 아카이브 · 인증서
              </span>
              {offlineCertCount > 0 && (
                <span className="text-[11px] font-mono text-[var(--patina)]">
                  공인 {offlineCertCount}건
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--fg-muted)]">
              {studyLevelTitle} · 캡스톤 유물과 오프라인 밀랍 봉인 확인
            </p>
          </button>

          <div className="pt-2 border-t border-[var(--border)] space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-[var(--fg-muted)]">
              <span>열린 탐험 대륙 ({assignedStates.length})</span>
              {projectionMode === "globe" && (
                <button
                  type="button"
                  onClick={() => animateGlobeTo(6, -6)}
                  className="inline-flex items-center gap-1 text-[11px] font-normal text-[var(--primary)] hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  정면 복귀
                </button>
              )}
            </div>
            <div className="space-y-1.5">
              {assignedStates.map((st) => {
                const isCurrent = st.realm.key === selectedState.realm.key;
                return (
                  <button
                    key={st.realm.key}
                    type="button"
                    onClick={() => handleSelectRealmWithSpin(st.realm.key)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left text-xs border transition cursor-pointer ${
                      isCurrent
                        ? "border-[var(--primary)] bg-[var(--bg)] font-semibold"
                        : "border-transparent hover:bg-[var(--bg)]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate">{st.realm.name}</div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate">
                        {st.realm.subject}
                      </div>
                    </div>
                    <span
                      className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold tabular-nums"
                      style={{
                        backgroundColor:
                          st.progressPercent === 100 || (!st.bundle && st.realm.directSiteUrl)
                            ? "var(--patina-soft)"
                            : "var(--brass-soft)",
                        color:
                          st.progressPercent === 100 || (!st.bundle && st.realm.directSiteUrl)
                            ? "var(--patina)"
                            : "var(--primary)",
                      }}
                    >
                      {st.bundle ? `${st.progressPercent}%` : "입장"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>

      {/* FULLSCREEN IMMERSIVE VIEW (Supports BOTH Rotatable Globe & Unfolded Flat Map!) */}
      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 bg-[#120b06] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="세계 탐험 지도 전체 화면"
        >
          {/* Floating Top Bar */}
          <div className="absolute top-0 inset-x-0 z-30 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-b from-[#120b06]/88 via-[#120b06]/50 to-transparent">
            <div className="flex items-center gap-2.5 text-[#f7ecd7]">
              <Compass className="w-5 h-5 text-[#e8bf78]" />
              <span className="font-display text-base sm:text-lg font-bold tracking-tight">
                나의 지평선 · {projectionMode === "globe" ? "회전 황동 지구본" : "펼침 세계 전도"}
              </span>
              {projectionMode === "globe" && (
                <span className="hidden md:inline font-mono text-[11px] tracking-[0.15em] text-[#e5be76]">
                  {formatCoordLabel(rotLon, rotLat)}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Dual Mode Switcher inside Fullscreen */}
              <div className="inline-flex items-center rounded-xl border border-[#d8a759]/55 bg-[#1b120b]/88 p-0.5 text-xs text-[#f5ead4]">
                <button
                  type="button"
                  onClick={() => setProjectionMode("globe")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    projectionMode === "globe"
                      ? "bg-[#9a6b2f] text-[#fdfaf3]"
                      : "text-[#d9c7aa] hover:text-white"
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>지구본 회전</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoSpin(false);
                    setProjectionMode("flat");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                    projectionMode === "flat"
                      ? "bg-[#9a6b2f] text-[#fdfaf3]"
                      : "text-[#d9c7aa] hover:text-white"
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>지도 펴서 보기</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setFullscreen(false);
                  onOpenStudy();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d8a759]/55 bg-[#1b120b]/84 hover:border-[#f5d28e] text-[#f5ead4] text-xs font-semibold transition cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#e8bf78]" />
                <span className="hidden sm:inline">탐험가의 아카이브</span>
              </button>

              <button
                type="button"
                onClick={() => setChartMode((m) => (m === "light" ? "dark" : "light"))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#d8a759]/55 bg-[#1b120b]/84 hover:border-[#f5d28e] text-[#f5ead4] text-xs font-medium transition cursor-pointer"
              >
                {chartMode === "light" ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-[#e8bf78]" />
                    <span className="hidden sm:inline">햇살 서재</span>
                  </>
                ) : (
                  <>
                    <Flame className="w-3.5 h-3.5 text-[#e8bf78]" />
                    <span className="hidden sm:inline">촛불 서재</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-[#f0c778]/75 bg-[#2a1b10]/92 hover:bg-[#3a2515] text-[#fdf6e6] text-xs font-semibold transition cursor-pointer"
                aria-label="전체 화면 닫기"
              >
                <Minimize2 className="w-3.5 h-3.5 text-[#f0c778]" />
                <span>축소 (ESC)</span>
              </button>
            </div>
          </div>

          <div className="flex-1 relative w-full h-full overflow-hidden">
            {renderInteractiveStage(true)}
          </div>

          {/* Floating Bottom-Left Continent Quick Selector (Spins Globe on Click!) */}
          <div className="absolute left-4 sm:left-6 bottom-5 z-30 hidden md:flex flex-wrap items-center gap-1.5 max-w-[56vw]">
            {realmStates.map((st) => {
              const isCurrent = st.realm.key === selectedState.realm.key;
              const isShrouded = !isRealmMapOpen(st) && st.visibility === "shrouded";
              return (
                <button
                  key={`fs-pill-${st.realm.key}`}
                  type="button"
                  onClick={() => handleSelectRealmWithSpin(st.realm.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer shadow-md ${
                    isCurrent
                      ? "border-[#f3cc84] bg-[#9a6b2f] text-[#fdfaf3]"
                      : isShrouded
                        ? "border-[#d8a759]/25 bg-[#1a110a]/68 text-[#a89578] hover:border-[#d8a759]/55"
                        : "border-[#d8a759]/50 bg-[#1a110a]/86 text-[#f2e5cb] hover:border-[#f0c778]"
                  }`}
                >
                  {st.realm.name}
                  {st.bundle
                    ? ` · ${st.progressPercent}%`
                    : st.realm.directSiteUrl
                      ? " · 입장"
                      : ""}
                </button>
              );
            })}
          </div>

          {/* Floating Bottom-Right Selected Continent HUD */}
          <div className="absolute right-4 sm:right-6 bottom-5 z-30 w-[calc(100%-2rem)] sm:w-[320px] rounded-2xl border border-[#d8a759]/60 bg-[#1a110a]/90 p-4 text-[#f7ecd7] shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-mono tracking-wider text-[#e5be76]">
                  {selectedState.realm.ringLabel}
                </div>
                <div className="font-display text-base font-bold truncate mt-0.5">
                  {selectedState.realm.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                className="p-1 rounded-lg border border-[#d8a759]/35 text-[#d9bc86] hover:text-white cursor-pointer sm:hidden"
                aria-label="전체 화면 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {selectedState.bundle ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#d9c7aa]">
                  <span>대륙 탐사 진척도</span>
                  <span className="font-bold text-[#f2cb80] tabular-nums">
                    {selectedState.progressPercent}% ({selectedState.completedSteps}/
                    {selectedState.totalSteps})
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#332215] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${selectedState.progressPercent}%`,
                      backgroundColor:
                        selectedState.progressPercent === 100 ? "#57a998" : "#d9a44f",
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFullscreen(false);
                    onEnterRealmDetail(selectedState.realm.key);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#b47d35] hover:bg-[#c88d40] text-[#fdfaf3] text-xs font-semibold transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>대륙 탐사 지도 열기</span>
                </button>
              </div>
            ) : selectedState.realm.directSiteUrl ? (
              <p className="text-xs text-[#e5be76] leading-relaxed">
                실습 대륙이 열려 있습니다. 아래 버튼으로 바로 이동해 학습을 시작하세요.
              </p>
            ) : selectedState.visibility === "gated" ? (
              <div className="space-y-2 text-xs text-[#d9c7aa]">
                <p className="leading-relaxed">{selectedState.realm.prereqText}</p>
                {onGrantLicense && (
                  <button
                    type="button"
                    onClick={() => onGrantLicense(selectedState.realm.key)}
                    className="w-full py-2 rounded-xl border border-[#d8a759]/65 bg-[#2a1c11] hover:bg-[#3a2617] text-[#fdfaf3] font-semibold cursor-pointer transition"
                  >
                    탐험 자격 인증 체험 (직행)
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#cbb89d] leading-relaxed">
                지평선 너머 미개척 대륙입니다. 강사가 과정을 배정하면 열립니다.
              </p>
            )}

            {selectedState.realm.directSiteUrl && (
              <a
                href={selectedState.realm.directSiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e5be76]/70 bg-[#2a1c11] hover:bg-[#3a2617] text-[#fdf6e6] text-xs font-semibold transition"
              >
                <span>{selectedState.realm.directSiteLabel ?? "교육 사이트 바로 이동"}</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Globe2, Maximize2, Minimize2, Pause, Play } from "lucide-react";
import {
  REALM_REGION_BY_KEY,
  type RealmKey,
  type RealmRegionId,
  type WorldRealmState,
} from "@/lib/explorer-world";
import {
  HUB_GEO,
  REALM_GEO_SPECS,
  buildGlobePolygonPath,
  buildGlobePolylinePath,
  buildGreatCirclePoints,
  normalizeLon,
  projectOrthographic,
  type GeoPoint,
} from "@/lib/globe-projection";

interface PortalLeftGlobeProps {
  realmStates: WorldRealmState[];
  selectedRealmKey: RealmKey;
  selectedRegion?: RealmRegionId;
  earthOnly?: boolean;
  onSelectRealm: (realmKey: RealmKey) => void;
  onOpenFullGlobe: () => void;
  onOpenShelter?: () => void;
  onOpenLanglia?: () => void;
  onOpenStarSea?: () => void;
}

const MINI_EARTH_ONLY_KEYS = new Set<RealmKey>(["git", "network"]);
const MINI_WARP_COAST_GEO: GeoPoint = { lon: 17, lat: -8 };

const CX = 108;
const CY = 128;
const R = 64;

const MINI_SHELTER_X = 34;
const MINI_SHELTER_Y = 28;
const MINI_LANGLIA_X = 180;
const MINI_LANGLIA_Y = 30;
const MINI_LANGLIA_R = 12;

const MINI_REGION_PALETTE: Record<
  Exclude<RealmRegionId, "all">,
  { base: string; active: string; stroke: string }
> = {
  secura: { base: "#2f5f73", active: "#4fa8c9", stroke: "#7bd3f6" },
  hexaris: { base: "#6c522c", active: "#b7833d", stroke: "#e6b86a" },
  asciia: { base: "#2a5772", active: "#4594be", stroke: "#8ad7f5" },
  boolia: { base: "#5e4a29", active: "#a67f3c", stroke: "#f0c97a" },
  logica: { base: "#265d53", active: "#3b9180", stroke: "#7ee3ca" },
  langlia: { base: "#4f3a5c", active: "#78588d", stroke: "#d9b3ff" },
};

function formatCoord(lon: number, lat: number): string {
  const nLon = normalizeLon(lon);
  const lonStr = `${Math.abs(Math.round(nLon))}°${nLon >= 0 ? "E" : "W"}`;
  const latStr = `${Math.abs(Math.round(lat))}°${lat >= 0 ? "N" : "S"}`;
  return `${lonStr} ${latStr}`;
}

export function PortalLeftGlobe({
  realmStates,
  selectedRealmKey,
  selectedRegion = "all",
  earthOnly = false,
  onSelectRealm,
  onOpenFullGlobe,
  onOpenShelter,
  onOpenLanglia,
  onOpenStarSea,
}: PortalLeftGlobeProps) {
  const initialFocus =
    earthOnly && !MINI_EARTH_ONLY_KEYS.has(selectedRealmKey)
      ? { rotLon: 0, rotLat: 6 }
      : REALM_REGION_BY_KEY[selectedRealmKey] === "langlia"
        ? { rotLon: 0, rotLat: 6 }
        : (REALM_GEO_SPECS[selectedRealmKey]?.focus ?? { rotLon: 8, rotLat: -8 });
  const [rotLon, setRotLon] = useState<number>(initialFocus.rotLon);
  const [rotLat, setRotLat] = useState<number>(initialFocus.rotLat);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [minimized, setMinimized] = useState<boolean>(false);
  const [hoveredCelestial, setHoveredCelestial] = useState<null | "shelter" | "langlia" | "starsea">(null);

  const earthRealmStates = useMemo(
    () =>
      earthOnly
        ? realmStates.filter((st) => MINI_EARTH_ONLY_KEYS.has(st.realm.key))
        : realmStates.filter((st) => REALM_REGION_BY_KEY[st.realm.key] !== "langlia"),
    [earthOnly, realmStates]
  );

  const isLangliaActive =
    selectedRegion === "langlia" ||
    selectedRealmKey === "ml" ||
    selectedRealmKey === "agent";

  const rotRef = useRef({ lon: initialFocus.rotLon, lat: initialFocus.rotLat });
  rotRef.current = { lon: rotLon, lat: rotLat };

  const animTargetRef = useRef<{ lon: number; lat: number } | null>(null);
  const lastSelectedRef = useRef<RealmKey>(selectedRealmKey);

  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startLon: number;
    startLat: number;
    moved: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startLon: 0,
    startLat: 0,
    moved: false,
  });

  // Smoothly pan globe whenever the user selects a different realm
  useEffect(() => {
    if (lastSelectedRef.current === selectedRealmKey) return;
    lastSelectedRef.current = selectedRealmKey;
    if (REALM_REGION_BY_KEY[selectedRealmKey] === "langlia") {
      animTargetRef.current = { lon: 0, lat: 6 };
      return;
    }
    const spec = REALM_GEO_SPECS[selectedRealmKey];
    if (spec) {
      animTargetRef.current = { lon: spec.focus.rotLon, lat: spec.focus.rotLat };
    }
  }, [selectedRealmKey]);

  // Unified animation loop: smooth target pan OR gentle auto-spin
  useEffect(() => {
    if (minimized) return;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (!dragRef.current.active) {
        const target = animTargetRef.current;
        if (target) {
          const cur = rotRef.current;
          const dLon = normalizeLon(target.lon - cur.lon);
          const dLat = target.lat - cur.lat;
          if (Math.abs(dLon) < 0.35 && Math.abs(dLat) < 0.35) {
            setRotLon(normalizeLon(target.lon));
            setRotLat(target.lat);
            animTargetRef.current = null;
          } else {
            const ease = Math.min(1, dt * 6.5);
            setRotLon(normalizeLon(cur.lon + dLon * ease));
            setRotLat(cur.lat + dLat * ease);
          }
        } else if (autoSpin) {
          setRotLon((prev) => normalizeLon(prev + dt * 9.5));
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoSpin, minimized]);

  // Precompute static graticules, great-circle routes, and brass ring ticks
  const staticGeo = useMemo(() => {
    const meridians: GeoPoint[][] = [];
    for (let lon = -150; lon <= 180; lon += 30) {
      const pts: GeoPoint[] = [];
      for (let lat = -84; lat <= 84; lat += 8) {
        pts.push({ lon, lat });
      }
      meridians.push(pts);
    }

    const parallels: GeoPoint[][] = [];
    for (const lat of [-60, -30, 0, 30, 60]) {
      const pts: GeoPoint[] = [];
      for (let lon = -180; lon <= 180; lon += 10) {
        pts.push({ lon, lat });
      }
      parallels.push(pts);
    }

    const routes = new Map<RealmKey, GeoPoint[]>();
    for (const key of Object.keys(REALM_GEO_SPECS) as RealmKey[]) {
      routes.set(key, buildGreatCirclePoints(HUB_GEO, REALM_GEO_SPECS[key].port, 16));
    }

    const ticks: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let deg = 0; deg < 360; deg += 10) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const major = deg % 30 === 0;
      const rIn = major ? R + 3.5 : R + 5.5;
      const rOut = R + 9.5;
      ticks.push({
        x1: CX + Math.cos(rad) * rIn,
        y1: CY + Math.sin(rad) * rIn,
        x2: CX + Math.cos(rad) * rOut,
        y2: CY + Math.sin(rad) * rOut,
        major,
      });
    }

    return { meridians, parallels, routes, ticks };
  }, []);

  const handlePointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-globe-interactive='true']")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startLon: rotRef.current.lon,
      startLat: rotRef.current.lat,
      moved: false,
    };
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (!dragRef.current.moved) {
      if (Math.hypot(dx, dy) <= 5) return;
      dragRef.current.moved = true;
      animTargetRef.current = null;
      setAutoSpin(false);
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
    }
    setRotLon(normalizeLon(dragRef.current.startLon - dx * 0.65));
    setRotLat(Math.max(-68, Math.min(68, dragRef.current.startLat + dy * 0.65)));
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const selectedState =
    realmStates.find((s) => s.realm.key === selectedRealmKey) ?? realmStates[0];

  if (minimized) {
    return (
      <aside
        className="absolute top-[62px] left-3.5 z-20"
        aria-label="3D 지구본 열기"
      >
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/55 bg-[#16110d]/92 px-3 py-2 text-xs font-bold text-[#f0c97a] shadow-[0_10px_24px_rgba(0,0,0,0.6)] backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#221912] cursor-pointer"
        >
          <Globe2 className="h-4 w-4 text-[#7ee3ca]" />
          <span>3D 지구본</span>
        </button>
      </aside>
    );
  }

  const hubProj = projectOrthographic(HUB_GEO.lon, HUB_GEO.lat, rotLon, rotLat, CX, CY, R);
  const warpCoastProj = projectOrthographic(
    MINI_WARP_COAST_GEO.lon,
    MINI_WARP_COAST_GEO.lat,
    rotLon,
    rotLat,
    CX,
    CY,
    R
  );

  const projectedRealms = earthRealmStates.map((st) => {
    const spec = REALM_GEO_SPECS[st.realm.key];
    const mainD = buildGlobePolygonPath(spec.ring, rotLon, rotLat, CX, CY, R);
    const isletDs = spec.islets
      .map((ring) => buildGlobePolygonPath(ring, rotLon, rotLat, CX, CY, R))
      .filter((d): d is string => d !== null);
    const routeD = buildGlobePolylinePath(
      staticGeo.routes.get(st.realm.key) ?? [],
      rotLon,
      rotLat,
      CX,
      CY,
      R
    );
    const centerProj = projectOrthographic(spec.center.lon, spec.center.lat, rotLon, rotLat, CX, CY, R);
    return { st, mainD, isletDs, routeD, centerProj };
  });

  return (
    <aside
      className="absolute top-[62px] left-3.5 z-20 w-[176px] sm:w-[206px] overflow-hidden rounded-xl border border-[#d4a657]/45 bg-[#16110d]/90 shadow-[0_14px_34px_rgba(0,0,0,0.65)] backdrop-blur-md select-none"
      aria-label="좌측 3D 항해 지구본"
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[#d4a657]/30 bg-[#0e0a07]/70 px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Globe2 className="h-3.5 w-3.5 text-[#f0c97a] shrink-0" />
          <span className="text-[11.5px] font-bold text-[#f0c97a] truncate">항해 지구본</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => {
              animTargetRef.current = null;
              setAutoSpin((v) => !v);
            }}
            title={autoSpin ? "자동 회전 일시정지" : "자동 회전 켜기"}
            aria-label={autoSpin ? "자동 회전 일시정지" : "자동 회전 켜기"}
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            {autoSpin ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
          </button>
          <button
            type="button"
            onClick={onOpenFullGlobe}
            title="3D 지구본 크게 보기"
            aria-label="3D 지구본 크게 보기"
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            <Maximize2 className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="지구본 접기"
            aria-label="지구본 접기"
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            <Minimize2 className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Orthographic Globe Canvas */}
      <div className="relative flex items-center justify-center px-2 pt-1.5 pb-1">
        <svg
          viewBox="0 0 216 218"
          className={`h-[156px] w-[156px] sm:h-[178px] sm:w-[178px] touch-none ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label="드래그해 회전할 수 있는 compazplay 3D 항해 지구본"
        >
          <defs>
            <radialGradient id="mini-globe-ocean" cx="36%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#26545e" />
              <stop offset="48%" stopColor="#14323b" />
              <stop offset="86%" stopColor="#0b1e25" />
              <stop offset="100%" stopColor="#061217" />
            </radialGradient>
            <radialGradient id="mini-globe-sheen" cx="30%" cy="24%" r="54%">
              <stop offset="0%" stopColor="#fff3d6" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#f0c97a" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="mini-globe-rim-shade" cx="50%" cy="50%" r="50%">
              <stop offset="72%" stopColor="#000000" stopOpacity="0" />
              <stop offset="100%" stopColor="#050b0e" stopOpacity="0.58" />
            </radialGradient>
            <clipPath id="mini-globe-clip">
              <circle cx={CX} cy={CY} r={R} />
            </clipPath>
            <radialGradient id="mini-shelter-moon" cx="34%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fff8e3" />
              <stop offset="60%" stopColor="#ebd39c" />
              <stop offset="100%" stopColor="#b8873c" />
            </radialGradient>
            <radialGradient id="mini-langlia-ocean" cx="36%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#78588d" />
              <stop offset="52%" stopColor="#4f3a5c" />
              <stop offset="100%" stopColor="#22162b" />
            </radialGradient>
            <clipPath id="mini-langlia-clip">
              <circle cx={0} cy={0} r={MINI_LANGLIA_R} />
            </clipPath>
          </defs>

          {/* Outer Antique Brass Astrolabe Ring */}
          <circle
            cx={CX}
            cy={CY}
            r={R + 11.5}
            fill="none"
            stroke="#d4a657"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <circle
            cx={CX}
            cy={CY}
            r={R + 2.5}
            fill="none"
            stroke="#f0c97a"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          {staticGeo.ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke="#d4a657"
              strokeOpacity={t.major ? 0.72 : 0.34}
              strokeWidth={t.major ? 1.2 : 0.75}
            />
          ))}

          {/* Ocean Sphere */}
          <circle cx={CX} cy={CY} r={R} fill="url(#mini-globe-ocean)" />

          <g clipPath="url(#mini-globe-clip)">
            {/* Lat/Lon Graticules */}
            {staticGeo.meridians.map((pts, i) => {
              const d = buildGlobePolylinePath(pts, rotLon, rotLat, CX, CY, R);
              if (!d) return null;
              return (
                <path
                  key={`m-${i}`}
                  d={d}
                  fill="none"
                  stroke="#d4a657"
                  strokeOpacity="0.16"
                  strokeWidth="0.7"
                />
              );
            })}
            {staticGeo.parallels.map((pts, i) => {
              const d = buildGlobePolylinePath(pts, rotLon, rotLat, CX, CY, R);
              if (!d) return null;
              return (
                <path
                  key={`p-${i}`}
                  d={d}
                  fill="none"
                  stroke="#d4a657"
                  strokeOpacity={i === 2 ? 0.28 : 0.14}
                  strokeWidth={i === 2 ? 0.9 : 0.65}
                  strokeDasharray={i === 2 ? "2.5 2.5" : undefined}
                />
              );
            })}

            {/* Continents & Islets */}
            {projectedRealms.map(({ st, mainD, isletDs }) => {
              const isOpen = Boolean(st.realm.directSiteUrl);
              const isSelected = st.realm.key === selectedRealmKey;
              const regionId = REALM_REGION_BY_KEY[st.realm.key];
              const palette = MINI_REGION_PALETTE[regionId];
              const fill = st.realm.isIce
                ? isSelected
                  ? "#d6eef8"
                  : "#9dc5d8"
                : isSelected
                  ? "#d8ad5e"
                  : isOpen
                    ? palette.active
                    : palette.base;
              const stroke = isSelected
                ? "#fff1c6"
                : isOpen
                  ? "#8ee8d2"
                  : palette.stroke;

              return (
                <g
                  key={`land-${st.realm.key}`}
                  className="cursor-pointer"
                  onClick={() => {
                    if (dragRef.current.moved) return;
                    onSelectRealm(st.realm.key);
                  }}
                >
                  <title>{`${st.realm.name} (${st.realm.subject})`}</title>
                  {mainD && (
                    <path
                      d={mainD}
                      fill={fill}
                      fillOpacity={isSelected ? 0.94 : isOpen ? 0.82 : 0.62}
                      stroke={stroke}
                      strokeWidth={isSelected ? 1.35 : 0.85}
                    />
                  )}
                  {isletDs.map((d, idx) => (
                    <path
                      key={idx}
                      d={d}
                      fill={fill}
                      fillOpacity={isSelected ? 0.9 : 0.72}
                      stroke={stroke}
                      strokeWidth="0.65"
                    />
                  ))}
                </g>
              );
            })}

            {/* Great-Circle Nautical Routes */}
            {projectedRealms.map(({ st, routeD }) => {
              if (!routeD) return null;
              const isOpen = Boolean(st.realm.directSiteUrl);
              const isSelected = st.realm.key === selectedRealmKey;
              return (
                <path
                  key={`route-${st.realm.key}`}
                  d={routeD}
                  fill="none"
                  stroke={isSelected ? "#ffe7a3" : isOpen ? "#7ee3ca" : "#d4a657"}
                  strokeOpacity={isSelected ? 0.92 : isOpen ? 0.62 : 0.25}
                  strokeWidth={isSelected ? 1.35 : 0.85}
                  strokeDasharray={isSelected ? undefined : "2.5 2.5"}
                  style={{ pointerEvents: "none" }}
                />
              );
            })}

            {/* Central Astrolabe Ring Compass Beacon */}
            {hubProj.visible && (
              <g>
                <title>아스트롤라베 환성 · 비나리아 대양</title>
                <circle
                  cx={hubProj.x}
                  cy={hubProj.y}
                  r="4.5"
                  fill="#f0c97a"
                  fillOpacity="0.28"
                />
                <circle
                  cx={hubProj.x}
                  cy={hubProj.y}
                  r="2.4"
                  fill="#fff1c6"
                  stroke="#7c501d"
                  strokeWidth="0.9"
                />
              </g>
            )}

            {/* Offshore Ancient Stone Warp Gate Beacon (Earth-Only mode) */}
            {earthOnly && warpCoastProj.visible && (
              <g>
                <title>앞바다 석조 워프게이트 · 성간 항로 출항</title>
                <circle
                  cx={warpCoastProj.x}
                  cy={warpCoastProj.y}
                  r="3.2"
                  fill="rgba(18, 13, 9, 0.9)"
                  stroke="#9a896c"
                  strokeWidth="1.2"
                />
                <circle cx={warpCoastProj.x} cy={warpCoastProj.y} r="1.2" fill="#f0c97a" />
              </g>
            )}

            {/* Realm Markers */}
            {projectedRealms.map(({ st, centerProj }) => {
              if (!centerProj.visible) return null;
              const isOpen = Boolean(st.realm.directSiteUrl);
              const isSelected = st.realm.key === selectedRealmKey;
              return (
                <g
                  key={`pin-${st.realm.key}`}
                  className="cursor-pointer"
                  onClick={() => {
                    if (dragRef.current.moved) return;
                    onSelectRealm(st.realm.key);
                  }}
                >
                  <title>{`${st.realm.name} · ${st.realm.subject}`}</title>
                  {isSelected && (
                    <circle
                      cx={centerProj.x}
                      cy={centerProj.y}
                      r="6.2"
                      fill="#f0c97a"
                      fillOpacity="0.32"
                    />
                  )}
                  <circle
                    cx={centerProj.x}
                    cy={centerProj.y}
                    r={isSelected ? 3.5 : isOpen ? 2.7 : 2.1}
                    fill={isSelected ? "#fff4cf" : isOpen ? "#7ee3ca" : "#e2c389"}
                    stroke="#140f0b"
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}

            {/* Spherical Lighting & Rim Shading */}
            <circle cx={CX} cy={CY} r={R} fill="url(#mini-globe-sheen)" style={{ pointerEvents: "none" }} />
            <circle cx={CX} cy={CY} r={R} fill="url(#mini-globe-rim-shade)" style={{ pointerEvents: "none" }} />
          </g>

          {/* Subtle celestial orbit & warp route hints in upper celestial margin */}
          <path
            d={`M 10 54 Q 44 18 84 40`}
            fill="none"
            stroke="rgba(201,162,82,0.34)"
            strokeWidth="0.9"
            strokeDasharray="2.5 3"
            style={{ pointerEvents: "none" }}
          />
          <path
            d={`M ${CX + 38} ${CY - 58} Q 154 42 ${MINI_LANGLIA_X - 11} ${MINI_LANGLIA_Y + 8}`}
            fill="none"
            stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
            strokeOpacity={isLangliaActive || hoveredCelestial === "langlia" ? 0.92 : 0.6}
            strokeWidth={isLangliaActive ? 1.25 : 0.95}
            strokeDasharray="3 2.5"
            style={{ pointerEvents: "none" }}
          />

          {/* Compact Upper-Left: 성좌의 틈 (컴파즈 쉘터 초승달 위성) */}
          <g
            data-globe-interactive="true"
            role="button"
            tabIndex={0}
            aria-label="성좌의 틈 · 컴파즈 쉘터 이동"
            transform={`translate(${MINI_SHELTER_X}, ${MINI_SHELTER_Y})`}
            className="cursor-pointer outline-none"
            onMouseEnter={() => setHoveredCelestial("shelter")}
            onMouseLeave={() => setHoveredCelestial((prev) => (prev === "shelter" ? null : prev))}
            onClick={() => {
              if (onOpenShelter) onOpenShelter();
              else window.location.assign("/shelter");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (onOpenShelter) onOpenShelter();
                else window.location.assign("/shelter");
              }
            }}
          >
            <title>성좌의 틈 · 컴파즈 쉘터 (클릭하여 /shelter 이동)</title>
            <circle
              r={13}
              fill="rgba(240,201,122,0.14)"
              stroke={hoveredCelestial === "shelter" ? "#fff0be" : "#c9a252"}
              strokeOpacity={hoveredCelestial === "shelter" ? 0.95 : 0.65}
              strokeWidth="0.9"
              strokeDasharray="2 2"
            />
            <circle
              r={8}
              fill="url(#mini-shelter-moon)"
              stroke={hoveredCelestial === "shelter" ? "#fff4d2" : "#b8873c"}
              strokeWidth="1"
            />
            <path
              d="M 2 -7.2 A 7.2 7.2 0 0 1 2 7.2 A 5.2 7.2 0 0 0 2 -7.2 Z"
              fill="rgba(46,31,18,0.34)"
            />
            <circle cx={-2.2} cy={-1.8} r={1.3} fill="rgba(154,107,47,0.3)" />
            <g transform="translate(0, 20)">
              <rect
                x={-26}
                y={-6.5}
                width={52}
                height={13}
                rx={4}
                fill="rgba(16,11,8,0.92)"
                stroke={hoveredCelestial === "shelter" ? "#f0c97a" : "#c9a252"}
                strokeWidth="0.8"
              />
              <text textAnchor="middle" y={2.5} fill="#fff4d2" fontSize="7.5" fontWeight="700">
                성좌의 틈
              </text>
            </g>
          </g>

          {/* Compact Upper-Right: 성해 워프게이트 (Earth-Only) OR 랑글리아 행성 (Full 16-Continent) */}
          {earthOnly ? (
            <g
              data-globe-interactive="true"
              role="button"
              tabIndex={0}
              aria-label="성해 워프게이트 · 컴파즈 성해 지도 열기"
              transform={`translate(${MINI_LANGLIA_X}, ${MINI_LANGLIA_Y})`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoveredCelestial("starsea")}
              onMouseLeave={() => setHoveredCelestial((prev) => (prev === "starsea" ? null : prev))}
              onClick={() => {
                if (onOpenStarSea) onOpenStarSea();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (onOpenStarSea) onOpenStarSea();
                }
              }}
            >
              <title>성해 워프게이트 · 클릭하여 컴파즈 성해 지도로 이동</title>
              <circle
                r={13}
                fill="rgba(16, 22, 26, 0.9)"
                stroke="#9a896c"
                strokeWidth="2.8"
              />
              <circle
                r={13}
                fill="none"
                stroke={hoveredCelestial === "starsea" ? "#fff3cc" : "#f0c97a"}
                strokeWidth="0.9"
                strokeDasharray="2.5 2.5"
              />
              <circle r={5} fill="rgba(126, 227, 202, 0.24)" stroke="#7ee3ca" strokeWidth="0.8" />
              <circle r={1.8} fill="#fff4d2" />
              <g transform="translate(0, 23)">
                <rect
                  x={-28}
                  y={-6.5}
                  width={56}
                  height={13}
                  rx={4}
                  fill="rgba(16,12,9,0.94)"
                  stroke={hoveredCelestial === "starsea" ? "#f0c97a" : "#c9a252"}
                  strokeWidth="0.8"
                />
                <text textAnchor="middle" y={2.5} fill="#fff4d2" fontSize="7.5" fontWeight="700">
                  성해 관문
                </text>
              </g>
            </g>
          ) : (
          <g
            data-globe-interactive="true"
            role="button"
            tabIndex={0}
            aria-label="랑글리아 행성 · AI 길드 이동"
            transform={`translate(${MINI_LANGLIA_X}, ${MINI_LANGLIA_Y})`}
            className="cursor-pointer outline-none"
            onMouseEnter={() => setHoveredCelestial("langlia")}
            onMouseLeave={() => setHoveredCelestial((prev) => (prev === "langlia" ? null : prev))}
            onClick={() => {
              if (onOpenLanglia) onOpenLanglia();
              else window.location.assign("/langlia");
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (onOpenLanglia) onOpenLanglia();
                else window.location.assign("/langlia");
              }
            }}
          >
            <title>랑글리아 행성 · AI 길드 (클릭하여 /langlia 이동)</title>
            {(isLangliaActive || hoveredCelestial === "langlia") && (
              <circle
                r={20}
                fill="rgba(240,201,122,0.18)"
                stroke="#f0c97a"
                strokeOpacity={0.75}
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
            )}
            {/* Back brass armillary ring */}
            <path
              d="M -21 0 A 21 6.5 0 0 1 21 0"
              transform="rotate(-20)"
              fill="none"
              stroke="#b8873c"
              strokeOpacity={0.6}
              strokeWidth="1"
            />
            {/* Warm plum planet sphere */}
            <circle
              r={MINI_LANGLIA_R}
              fill="url(#mini-langlia-ocean)"
              stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
              strokeWidth={isLangliaActive || hoveredCelestial === "langlia" ? 1.35 : 1}
            />
            <g clipPath="url(#mini-langlia-clip)">
              <path
                d="M -9 -5 L -3 -9 L 3 -5 L -1 0 L -7 -1 Z"
                fill="#78588d"
                stroke="#d9b3ff"
                strokeWidth="0.6"
              />
              <path
                d="M 1 2 L 8 1 L 10 7 L 4 10 L -1 6 Z"
                fill="#6c4e82"
                stroke="#d9b3ff"
                strokeWidth="0.6"
              />
            </g>
            {/* Front brass armillary ring */}
            <path
              d="M -21 0 A 21 6.5 0 0 0 21 0"
              transform="rotate(-20)"
              fill="none"
              stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
              strokeOpacity={0.9}
              strokeWidth="1.1"
            />
            <g transform="translate(0, 23)">
              <rect
                x={-24}
                y={-6.5}
                width={48}
                height={13}
                rx={4}
                fill="rgba(24,16,30,0.94)"
                stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
                strokeWidth="0.8"
              />
              <text textAnchor="middle" y={2.5} fill="#fff4d2" fontSize="7.5" fontWeight="700">
                랑글리아
              </text>
            </g>
          </g>
          )}
        </svg>
      </div>

      {/* Footer Info & Quick Expand */}
      <div className="flex items-center justify-between gap-2 border-t border-[#d4a657]/25 bg-[#0e0a07]/65 px-2.5 py-1.5 text-[10.5px]">
        <div className="min-w-0">
          <div className="flex items-center gap-1 font-bold text-[#f5efe3] truncate">
            <Compass className="h-3 w-3 text-[#7ee3ca] shrink-0" />
            <span className="truncate">{selectedState.realm.name}</span>
          </div>
          <div className="font-mono text-[9.5px] text-[#b8a58b]">
            {formatCoord(rotLon, rotLat)} · 드래그 회전
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenFullGlobe}
          className="shrink-0 rounded-md border border-[#d4a657]/40 bg-[#d4a657]/15 px-2 py-1 text-[10px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
        >
          확대
        </button>
      </div>
    </aside>
  );
}

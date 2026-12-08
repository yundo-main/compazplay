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
  onSelectRealm: (realmKey: RealmKey) => void;
  onOpenFullGlobe: () => void;
}

const CX = 110;
const CY = 110;
const R = 86;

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
  onSelectRealm,
  onOpenFullGlobe,
}: PortalLeftGlobeProps) {
  const initialFocus = REALM_GEO_SPECS[selectedRealmKey]?.focus ?? { rotLon: 8, rotLat: -8 };
  const [rotLon, setRotLon] = useState<number>(initialFocus.rotLon);
  const [rotLat, setRotLat] = useState<number>(initialFocus.rotLat);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [minimized, setMinimized] = useState<boolean>(false);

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

  const projectedRealms = realmStates.map((st) => {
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
      className="absolute top-[62px] left-3.5 z-20 w-[196px] sm:w-[232px] overflow-hidden rounded-xl border border-[#d4a657]/45 bg-[#16110d]/90 shadow-[0_14px_34px_rgba(0,0,0,0.65)] backdrop-blur-md select-none"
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
          viewBox="0 0 220 220"
          className={`h-[164px] w-[164px] sm:h-[188px] sm:w-[188px] touch-none ${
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

          {/* Orbiting Shelter Moon Satellite (성좌의 틈) on Mini Globe */}
          <g transform={`translate(${CX + R + 2}, ${CY - R + 4})`} style={{ pointerEvents: "none" }}>
            <circle r={10} fill="rgba(255,243,204,0.18)" stroke="rgba(240,201,122,0.7)" strokeWidth="0.9" strokeDasharray="2 2" />
            <circle r={5.8} fill="#fff3cc" stroke="#9a6b2f" strokeWidth="1" />
            <circle cx={-1.5} cy={-1.2} r={1.1} fill="rgba(154,107,47,0.3)" />
          </g>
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

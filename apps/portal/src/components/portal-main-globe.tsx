"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Compass, Map as MapIcon, Pause, Play, RotateCcw } from "lucide-react";
import {
  REALM_REGIONS,
  REALM_REGION_BY_KEY,
  type RealmKey,
  type RealmRegionId,
  type WorldRealmState,
} from "@/lib/explorer-world";
import {
  HUB_GEO,
  REALM_GEO_SPECS,
  WORLD_SEA_GEO_LABELS,
  buildGlobePolygonPath,
  buildGlobePolylinePath,
  buildGreatCirclePoints,
  normalizeLon,
  projectOrthographic,
  type GeoPoint,
} from "@/lib/globe-projection";

interface PortalMainGlobeProps {
  realmStates: WorldRealmState[];
  selectedRealmKey: RealmKey;
  selectedRegion: RealmRegionId;
  shortLabels: Record<RealmKey, string>;
  earthOnly?: boolean;
  onSelectRealm: (realmKey: RealmKey) => void;
  onOpenAstrolabe: () => void;
  onOpenShelter?: () => void;
  onOpenLanglia?: () => void;
  onOpenStarSea?: () => void;
  onOpenVoyage?: () => void;
  onSwitchTo2D: (realmKey?: RealmKey) => void;
}

const EARTH_ONLY_REALM_KEYS = new Set<RealmKey>(["git", "network"]);
const EARTH_WARP_COAST_GEO: GeoPoint = { lon: 17, lat: -8 };

const VIEW_W = 960;
const VIEW_H = 600;
const CX = 480;
const CY = 320;
const BASE_R = 172;

// Separate celestial bodies outside Earth's astrolabe ring
const SHELTER_X = 184;
const SHELTER_Y = 132;
const SHELTER_R = 20;

const LANGLIA_X = 782;
const LANGLIA_Y = 148;
const LANGLIA_R = 46;

const REGION_FILL_MAP: Record<Exclude<RealmRegionId, "all">, { base: string; active: string; stroke: string }> = {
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
  return `${lonStr} · ${latStr}`;
}

export function PortalMainGlobe({
  realmStates,
  selectedRealmKey,
  selectedRegion,
  shortLabels,
  earthOnly = false,
  onSelectRealm,
  onOpenAstrolabe,
  onOpenShelter,
  onOpenLanglia,
  onOpenStarSea,
  onOpenVoyage,
  onSwitchTo2D,
}: PortalMainGlobeProps) {
  const initialFocus =
    earthOnly && !EARTH_ONLY_REALM_KEYS.has(selectedRealmKey)
      ? { rotLon: 0, rotLat: 6 }
      : REALM_REGION_BY_KEY[selectedRealmKey] === "langlia"
        ? { rotLon: 0, rotLat: 6 }
        : (REALM_GEO_SPECS[selectedRealmKey]?.focus ?? { rotLon: 0, rotLat: 8 });
  const [rotLon, setRotLon] = useState<number>(initialFocus.rotLon);
  const [rotLat, setRotLat] = useState<number>(initialFocus.rotLat);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [autoSpin, setAutoSpin] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [hoveredCelestial, setHoveredCelestial] = useState<null | "shelter" | "langlia" | "starsea">(null);

  const earthRealmStates = useMemo(
    () =>
      earthOnly
        ? realmStates.filter((st) => EARTH_ONLY_REALM_KEYS.has(st.realm.key))
        : realmStates.filter((st) => REALM_REGION_BY_KEY[st.realm.key] !== "langlia"),
    [earthOnly, realmStates]
  );

  const visibleSeaLabels = useMemo(
    () => (earthOnly ? WORLD_SEA_GEO_LABELS.filter((s) => s.primary) : WORLD_SEA_GEO_LABELS),
    [earthOnly]
  );

  const isLangliaActive =
    selectedRegion === "langlia" ||
    selectedRealmKey === "ml" ||
    selectedRealmKey === "agent";

  const rotRef = useRef({ lon: initialFocus.rotLon, lat: initialFocus.rotLat });
  rotRef.current = { lon: rotLon, lat: rotLat };

  const animTargetRef = useRef<{ lon: number; lat: number } | null>(null);
  const lastSelectedRealmRef = useRef<RealmKey>(selectedRealmKey);
  const lastSelectedRegionRef = useRef<RealmRegionId>(selectedRegion);

  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startLon: 0,
    startLat: 0,
    moved: false,
  });

  // Pan camera when selected realm changes
  useEffect(() => {
    if (lastSelectedRealmRef.current === selectedRealmKey) return;
    lastSelectedRealmRef.current = selectedRealmKey;
    if (REALM_REGION_BY_KEY[selectedRealmKey] === "langlia") {
      animTargetRef.current = { lon: 0, lat: 6 };
      return;
    }
    const spec = REALM_GEO_SPECS[selectedRealmKey];
    if (spec) {
      animTargetRef.current = { lon: spec.focus.rotLon, lat: spec.focus.rotLat };
    }
  }, [selectedRealmKey]);

  // Pan camera when region filter changes
  useEffect(() => {
    if (lastSelectedRegionRef.current === selectedRegion) return;
    lastSelectedRegionRef.current = selectedRegion;
    if (selectedRegion === "langlia") {
      animTargetRef.current = { lon: 0, lat: 6 };
      return;
    }
    const regionMeta = REALM_REGIONS.find((r) => r.id === selectedRegion);
    if (regionMeta) {
      animTargetRef.current = {
        lon: regionMeta.globeFocus.rotLon,
        lat: regionMeta.globeFocus.rotLat,
      };
    }
  }, [selectedRegion]);

  // Smooth animation loop (pan to target OR gentle idle rotation)
  useEffect(() => {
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
            const ease = Math.min(1, dt * 6.2);
            setRotLon(normalizeLon(cur.lon + dLon * ease));
            setRotLat(cur.lat + dLat * ease);
          }
        } else if (autoSpin) {
          setRotLon((prev) => normalizeLon(prev + dt * 5.2));
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [autoSpin]);

  // Precompute static graticules, great-circle routes, and astrolabe ticks
  const staticGeo = useMemo(() => {
    const meridians: GeoPoint[][] = [];
    for (let lon = -150; lon <= 180; lon += 30) {
      const pts: GeoPoint[] = [];
      for (let lat = -84; lat <= 84; lat += 6) {
        pts.push({ lon, lat });
      }
      meridians.push(pts);
    }

    const parallels: GeoPoint[][] = [];
    for (const lat of [-60, -30, 0, 30, 60]) {
      const pts: GeoPoint[] = [];
      for (let lon = -180; lon <= 180; lon += 8) {
        pts.push({ lon, lat });
      }
      parallels.push(pts);
    }

    const routes = new Map<RealmKey, GeoPoint[]>();
    for (const key of Object.keys(REALM_GEO_SPECS) as RealmKey[]) {
      routes.set(key, buildGreatCirclePoints(HUB_GEO, REALM_GEO_SPECS[key].port, 18));
    }

    const ticks: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = ((deg - 90) * Math.PI) / 180;
      const major = deg % 30 === 0;
      const rIn = major ? BASE_R + 7 : BASE_R + 11;
      const rOut = BASE_R + 18;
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

  const radius = BASE_R * zoomScale;

  const handlePointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest("[data-globe-interactive='true']")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    animTargetRef.current = null;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startLon: rotRef.current.lon,
      startLat: rotRef.current.lat,
      moved: false,
    };
    setIsDragging(true);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) {
      dragRef.current.moved = true;
    }
    const nextLon = normalizeLon(dragRef.current.startLon - dx * 0.36);
    const nextLat = Math.max(-78, Math.min(78, dragRef.current.startLat + dy * 0.32));
    setRotLon(nextLon);
    setRotLat(nextLat);
  }, []);

  const handlePointerUp = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture was already released
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    setZoomScale((prev) => Math.max(0.84, Math.min(1.22, Number((prev + delta).toFixed(2)))));
  }, []);

  const hubProj = projectOrthographic(HUB_GEO.lon, HUB_GEO.lat, rotLon, rotLat, CX, CY, radius);
  const warpCoastProj = projectOrthographic(
    EARTH_WARP_COAST_GEO.lon,
    EARTH_WARP_COAST_GEO.lat,
    rotLon,
    rotLat,
    CX,
    CY,
    radius
  );

  // Ancient Stone Warp Gate route anchor from Earth (Astrolabe Ring or rim toward Langlia)
  const warpAngle = Math.atan2(LANGLIA_Y - CY, LANGLIA_X - CX);
  const warpStartX =
    hubProj.visible && hubProj.z > 0.05
      ? hubProj.x
      : CX + Math.cos(warpAngle) * (radius + 6);
  const warpStartY =
    hubProj.visible && hubProj.z > 0.05
      ? hubProj.y
      : CY + Math.sin(warpAngle) * (radius + 6);
  const warpEndX = LANGLIA_X - Math.cos(warpAngle) * (LANGLIA_R + 10);
  const warpEndY = LANGLIA_Y - Math.sin(warpAngle) * (LANGLIA_R + 10);
  const warpCtrlX = (warpStartX + warpEndX) / 2 - 22;
  const warpCtrlY = (warpStartY + warpEndY) / 2 - 46;
  const warpRouteD = `M ${warpStartX.toFixed(1)} ${warpStartY.toFixed(1)} Q ${warpCtrlX.toFixed(1)} ${warpCtrlY.toFixed(1)} ${warpEndX.toFixed(1)} ${warpEndY.toFixed(1)}`;
  const evalWarpPt = (t: number) => {
    const u = 1 - t;
    return {
      x: u * u * warpStartX + 2 * u * t * warpCtrlX + t * t * warpEndX,
      y: u * u * warpStartY + 2 * u * t * warpCtrlY + t * t * warpEndY,
    };
  };
  const warpMidPt = evalWarpPt(0.54);
  const warpWaypoints = [0.28, 0.54, 0.78].map(evalWarpPt);

  return (
    <div
      onWheel={handleWheel}
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        background:
          "radial-gradient(circle at 50% 44%, #1f2a33 0%, #11161c 46%, #090b0f 100%)",
      }}
    >
      {/* Subtle antique parchment/celestial ring glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(rgba(240,201,122,0.14) 1px, transparent 1px)",
          backgroundSize: "38px 38px",
          opacity: 0.25,
        }}
      />

      {/* Interactive Lightweight SVG 3D Globe */}
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className={`h-full w-full touch-none ${isDragging ? "cursor-grabbing" : "cursor-grab"}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        role="img"
        aria-label="컴파즈 세계 3D 인터랙티브 지구본 (드래그하여 회전)"
      >
        <defs>
          <radialGradient id="mainGlobeOcean" cx="38%" cy="32%" r="70%">
            <stop offset="0%" stopColor="#264b63" />
            <stop offset="52%" stopColor="#162e40" />
            <stop offset="86%" stopColor="#0d1c29" />
            <stop offset="100%" stopColor="#08111a" />
          </radialGradient>
          <radialGradient id="mainGlobeRim" cx="50%" cy="50%" r="50%">
            <stop offset="82%" stopColor="rgba(240,201,122,0)" />
            <stop offset="96%" stopColor="rgba(126,227,202,0.14)" />
            <stop offset="100%" stopColor="rgba(240,201,122,0.42)" />
          </radialGradient>
          <filter id="mainGlobeShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="18" stdDeviation="24" floodColor="#000000" floodOpacity="0.72" />
          </filter>
          <clipPath id="mainGlobeClip">
            <circle cx={CX} cy={CY} r={radius} />
          </clipPath>
          <radialGradient id="shelterMoonFill" cx="34%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fff9e8" />
            <stop offset="56%" stopColor="#ecd49e" />
            <stop offset="100%" stopColor="#b8873c" />
          </radialGradient>
          <radialGradient id="shelterHaloGrad" cx="50%" cy="50%" r="50%">
            <stop offset="28%" stopColor="rgba(240,201,122,0.34)" />
            <stop offset="72%" stopColor="rgba(201,162,82,0.12)" />
            <stop offset="100%" stopColor="rgba(201,162,82,0)" />
          </radialGradient>
          <radialGradient id="langliaOceanGrad" cx="36%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#78588d" />
            <stop offset="48%" stopColor="#4f3a5c" />
            <stop offset="86%" stopColor="#31223b" />
            <stop offset="100%" stopColor="#1c1223" />
          </radialGradient>
          <radialGradient id="langliaRimGrad" cx="50%" cy="50%" r="50%">
            <stop offset="76%" stopColor="rgba(217,179,255,0)" />
            <stop offset="93%" stopColor="rgba(217,179,255,0.2)" />
            <stop offset="100%" stopColor="rgba(201,162,82,0.44)" />
          </radialGradient>
          <radialGradient id="langliaBrassHalo" cx="50%" cy="50%" r="50%">
            <stop offset="32%" stopColor="rgba(240,201,122,0.42)" />
            <stop offset="68%" stopColor="rgba(184,135,60,0.18)" />
            <stop offset="100%" stopColor="rgba(184,135,60,0)" />
          </radialGradient>
          <radialGradient id="langliaIdleAura" cx="50%" cy="50%" r="50%">
            <stop offset="36%" stopColor="rgba(120,88,141,0.34)" />
            <stop offset="74%" stopColor="rgba(79,58,92,0.12)" />
            <stop offset="100%" stopColor="rgba(79,58,92,0)" />
          </radialGradient>
          <clipPath id="langliaPlanetClip">
            <circle cx={0} cy={0} r={LANGLIA_R} />
          </clipPath>
        </defs>

        {/* Outer Brass Astrolabe Ring */}
        <g opacity="0.75">
          <circle
            cx={CX}
            cy={CY}
            r={radius + 20}
            fill="none"
            stroke="rgba(212,166,87,0.28)"
            strokeWidth="1.2"
          />
          <circle
            cx={CX}
            cy={CY}
            r={radius + 6}
            fill="none"
            stroke="rgba(212,166,87,0.45)"
            strokeWidth="1.5"
          />
          {zoomScale === 1 &&
            staticGeo.ticks.map((t, i) => (
              <line
                key={i}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.major ? "rgba(240,201,122,0.65)" : "rgba(212,166,87,0.28)"}
                strokeWidth={t.major ? 1.4 : 0.8}
              />
            ))}
        </g>

        {/* Ocean Sphere */}
        <circle
          cx={CX}
          cy={CY}
          r={radius}
          fill="url(#mainGlobeOcean)"
          stroke="rgba(240,201,122,0.62)"
          strokeWidth="2"
          filter="url(#mainGlobeShadow)"
        />

        {/* Clipped Globe Interior */}
        <g clipPath="url(#mainGlobeClip)">
          {/* Graticules */}
          <g stroke="rgba(212,166,87,0.13)" strokeWidth="0.9" fill="none">
            {staticGeo.meridians.map((pts, i) => {
              const d = buildGlobePolylinePath(pts, rotLon, rotLat, CX, CY, radius);
              return d ? <path key={`m-${i}`} d={d} /> : null;
            })}
            {staticGeo.parallels.map((pts, i) => {
              const d = buildGlobePolylinePath(pts, rotLon, rotLat, CX, CY, radius);
              return d ? (
                <path
                  key={`p-${i}`}
                  d={d}
                  stroke={i === 2 ? "rgba(240,201,122,0.26)" : undefined}
                  strokeDasharray={i === 2 ? "4 4" : undefined}
                />
              ) : null;
            })}
          </g>

          {/* Great-Circle Trade Routes from Astrolabe Ring (14 Earth Continents) */}
          <g fill="none">
            {earthRealmStates.map((st) => {
              const pts = staticGeo.routes.get(st.realm.key);
              if (!pts) return null;
              const regionId = REALM_REGION_BY_KEY[st.realm.key];
              const inRegion = selectedRegion === "all" || selectedRegion === regionId;
              const isSelected = st.realm.key === selectedRealmKey;
              const isOpen = Boolean(st.realm.directSiteUrl);
              const d = buildGlobePolylinePath(pts, rotLon, rotLat, CX, CY, radius);
              if (!d) return null;
              return (
                <path
                  key={`route-${st.realm.key}`}
                  d={d}
                  stroke={
                    isSelected
                      ? "#f0c97a"
                      : isOpen
                        ? "rgba(126,227,202,0.58)"
                        : "rgba(212,166,87,0.28)"
                  }
                  strokeWidth={isSelected ? 2.2 : isOpen ? 1.4 : 1}
                  strokeDasharray={isSelected ? "none" : "4 4"}
                  opacity={inRegion ? 1 : 0.16}
                />
              );
            })}
          </g>

          {/* Binaria Ocean (& 5 Guild Seas in full 16-continent mode) Watermark Labels on Sphere */}
          <g pointerEvents="none">
            {visibleSeaLabels.map((sea) => {
              const p = projectOrthographic(
                sea.lon,
                sea.lat,
                rotLon,
                rotLat,
                CX,
                CY,
                radius
              );
              if (!p.visible || p.z < 0.18) return null;
              return (
                <g
                  key={`sea-${sea.id}`}
                  transform={`translate(${p.x}, ${p.y})`}
                  opacity={Math.min(0.72, 0.25 + p.z * 0.52)}
                >
                  <text
                    textAnchor="middle"
                    y={0}
                    fill={sea.primary ? "#f0c97a" : "#9bd4e6"}
                    fontSize={sea.primary ? "11.5" : "9.5"}
                    fontWeight="700"
                    letterSpacing={sea.primary ? "1.6" : "0.9"}
                    style={{ textShadow: "0 1px 4px rgba(4,10,14,0.9)" }}
                  >
                    {sea.label}
                  </text>
                  <text
                    textAnchor="middle"
                    y={11}
                    fill="rgba(216, 200, 170, 0.72)"
                    fontSize="7.5"
                    fontWeight="600"
                    letterSpacing="0.8"
                  >
                    {sea.sub}
                  </text>
                </g>
              );
            })}
          </g>

          {/* 14 Earth Fractal Continents (Langlia ML/Agent rendered on separate planet) */}
          {earthRealmStates.map((st) => {
            const spec = REALM_GEO_SPECS[st.realm.key];
            if (!spec) return null;
            const pathD = buildGlobePolygonPath(spec.ring, rotLon, rotLat, CX, CY, radius);
            if (!pathD) return null;
            const regionId = REALM_REGION_BY_KEY[st.realm.key];
            const palette = REGION_FILL_MAP[regionId];
            const inRegion = selectedRegion === "all" || selectedRegion === regionId;
            const isSelected = st.realm.key === selectedRealmKey;
            const isOpen = Boolean(st.realm.directSiteUrl);
            const fill = st.realm.isIce
              ? isSelected
                ? "#d6eef8"
                : "#9dc5d8"
              : isSelected
                ? palette.active
                : isOpen
                  ? palette.active
                  : palette.base;

            return (
              <g
                key={`land-${st.realm.key}`}
                data-globe-interactive="true"
                onClick={() => {
                  if (dragRef.current.moved) return;
                  onSelectRealm(st.realm.key);
                }}
                onDoubleClick={() => onSwitchTo2D(st.realm.key)}
                className="cursor-pointer transition-opacity"
                opacity={inRegion ? 1 : 0.22}
              >
                <path
                  d={pathD}
                  fill={fill}
                  fillOpacity={isSelected ? 0.94 : isOpen ? 0.84 : 0.68}
                  stroke={isSelected ? "#fff3cc" : palette.stroke}
                  strokeWidth={isSelected ? 2.2 : 1.15}
                />
                {spec.islets.map((islet, idx) => {
                  const isletD = buildGlobePolygonPath(islet, rotLon, rotLat, CX, CY, radius);
                  return isletD ? (
                    <path
                      key={idx}
                      d={isletD}
                      fill={fill}
                      fillOpacity={0.72}
                      stroke={palette.stroke}
                      strokeWidth={0.8}
                    />
                  ) : null;
                })}
              </g>
            );
          })}

          {/* Central Astrolabe Ring Departure Hub Marker on Sphere */}
          {hubProj.visible && hubProj.z > 0.05 && (
            <g
              data-globe-interactive="true"
              onClick={() => {
                if (dragRef.current.moved) return;
                onOpenAstrolabe();
              }}
              className="cursor-pointer"
            >
              <circle
                cx={hubProj.x}
                cy={hubProj.y}
                r={13}
                fill="rgba(212,166,87,0.2)"
                stroke="#f0c97a"
                strokeWidth="1.6"
              />
              <circle cx={hubProj.x} cy={hubProj.y} r={4.5} fill="#fff3cc" />
              <g transform={`translate(${hubProj.x}, ${hubProj.y - 20})`}>
                <rect
                  x={-62}
                  y={-11}
                  width={124}
                  height={20}
                  rx={6}
                  fill="rgba(18,13,9,0.92)"
                  stroke="rgba(240,201,122,0.85)"
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  y={3}
                  fill="#f0c97a"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  아스트롤라베 환성
                </text>
              </g>
            </g>
          )}

          {/* Offshore Ancient Stone Warp Gate Marker on Earth Sphere (Earth-Only mode) */}
          {earthOnly && warpCoastProj.visible && warpCoastProj.z > 0.08 && (
            <g
              data-globe-interactive="true"
              role="button"
              tabIndex={0}
              aria-label="앞바다 석조 워프게이트 · 성해 지도 및 리카호 출항"
              onClick={() => {
                if (dragRef.current.moved) return;
                if (onOpenVoyage) onOpenVoyage();
                else if (onOpenStarSea) onOpenStarSea();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (onOpenVoyage) onOpenVoyage();
                  else if (onOpenStarSea) onOpenStarSea();
                }
              }}
              className="cursor-pointer outline-none"
            >
              <title>환성 앞바다 고대 석조 워프게이트 (클릭하여 리카호 출항)</title>
              <circle
                cx={warpCoastProj.x}
                cy={warpCoastProj.y}
                r={9.5}
                fill="rgba(20, 15, 11, 0.88)"
                stroke="#9a896c"
                strokeWidth="3"
              />
              <circle
                cx={warpCoastProj.x}
                cy={warpCoastProj.y}
                r={9.5}
                fill="none"
                stroke="#f0c97a"
                strokeWidth="1.1"
                strokeDasharray="2.5 2.5"
              />
              <circle cx={warpCoastProj.x} cy={warpCoastProj.y} r={3} fill="#fff3cc" />
              <g transform={`translate(${warpCoastProj.x + 14}, ${warpCoastProj.y + 18})`}>
                <rect
                  x={-44}
                  y={-9}
                  width={88}
                  height={17}
                  rx={5}
                  fill="rgba(18, 13, 9, 0.92)"
                  stroke="rgba(240, 201, 122, 0.72)"
                  strokeWidth="0.9"
                />
                <text textAnchor="middle" y={3} fill="#f0c97a" fontSize="8.5" fontWeight="700">
                  석조 워프게이트
                </text>
              </g>
            </g>
          )}

          {/* Front-Hemisphere Realm Pins & Labels */}
          {earthRealmStates.map((st) => {
            const spec = REALM_GEO_SPECS[st.realm.key];
            if (!spec) return null;
            const p = projectOrthographic(
              spec.center.lon,
              spec.center.lat,
              rotLon,
              rotLat,
              CX,
              CY,
              radius
            );
            if (!p.visible || p.z < 0.14) return null;
            const regionId = REALM_REGION_BY_KEY[st.realm.key];
            const inRegion = selectedRegion === "all" || selectedRegion === regionId;
            const isSelected = st.realm.key === selectedRealmKey;
            const isOpen = Boolean(st.realm.directSiteUrl);
            const label = shortLabels[st.realm.key] ?? st.realm.name;
            const badgeW = Math.max(76, label.length * 9 + 24);

            return (
              <g
                key={`pin-${st.realm.key}`}
                data-globe-interactive="true"
                onClick={() => {
                  if (dragRef.current.moved) return;
                  onSelectRealm(st.realm.key);
                }}
                onDoubleClick={() => onSwitchTo2D(st.realm.key)}
                className="cursor-pointer"
                opacity={inRegion ? Math.min(1, 0.45 + p.z * 0.7) : 0.18}
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isSelected ? 7 : isOpen ? 5.5 : 4.2}
                  fill={isSelected ? "#f0c97a" : isOpen ? "#7ee3ca" : "#d4a657"}
                  stroke="#120d09"
                  strokeWidth="1.6"
                />
                <g transform={`translate(${p.x}, ${p.y + 18})`}>
                  <rect
                    x={-badgeW / 2}
                    y={-10}
                    width={badgeW}
                    height={19}
                    rx={5}
                    fill={isSelected ? "rgba(38,25,13,0.96)" : "rgba(15,11,8,0.88)"}
                    stroke={
                      isSelected
                        ? "#f0c97a"
                        : isOpen
                          ? "rgba(126,227,202,0.75)"
                          : "rgba(212,166,87,0.42)"
                    }
                    strokeWidth={isSelected ? 1.3 : 0.9}
                  />
                  <text
                    textAnchor="middle"
                    y={3}
                    fill={isSelected ? "#fff4d2" : isOpen ? "#d8fff4" : "#e5d5bc"}
                    fontSize="10"
                    fontWeight={isSelected ? "700" : "600"}
                  >
                    {label}
                  </text>
                </g>
              </g>
            );
          })}

          {/* Rim Atmospheric Highlight */}
          <circle cx={CX} cy={CY} r={radius} fill="url(#mainGlobeRim)" pointerEvents="none" />
        </g>

        {/* =====================================================================
            OUTER CELESTIAL SPACE (Always visible outside Earth clip):
            1) Upper-Left: 성좌의 틈 (컴파즈 쉘터 · 이면 차원 위성)
            2) Upper-Right: 랑글리아 행성 (AI 길드 · 별도 행성) + 고대 석조 워프게이트 항로
           ===================================================================== */}

        {/* 1) Celestial Orbit Arc for 성좌의 틈 (Upper-Left) */}
        <g pointerEvents="none">
          <path
            d="M 56 236 Q 174 86 368 78"
            fill="none"
            stroke="rgba(201, 162, 82, 0.36)"
            strokeWidth="1.25"
            strokeDasharray="4 6"
          />
          <circle cx={102} cy={184} r={1.6} fill="#f0c97a" opacity={0.7} />
          <circle cx={136} cy={154} r={1.3} fill="#fff3cc" opacity={0.55} />
          <circle cx={252} cy={100} r={1.7} fill="#f0c97a" opacity={0.78} />
          <circle cx={318} cy={84} r={1.4} fill="#fff3cc" opacity={0.62} />
        </g>

        {/* 1b) 성좌의 틈 (컴파즈 쉘터 · 이면 차원 위성) */}
        <g
          data-globe-interactive="true"
          role="button"
          tabIndex={0}
          aria-label="성좌의 틈 · 컴파즈 쉘터 (이면 차원 위성) 이동"
          onMouseEnter={() => setHoveredCelestial("shelter")}
          onMouseLeave={() => setHoveredCelestial((prev) => (prev === "shelter" ? null : prev))}
          onClick={() => {
            if (dragRef.current.moved) return;
            if (onOpenShelter) {
              onOpenShelter();
            } else {
              window.location.assign("/shelter");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (onOpenShelter) onOpenShelter();
              else window.location.assign("/shelter");
            }
          }}
          transform={`translate(${SHELTER_X}, ${SHELTER_Y})`}
          className="cursor-pointer outline-none"
        >
          <title>성좌의 틈 · 컴파즈 쉘터 (이면 차원 위성 — 클릭하여 /shelter 이동)</title>

          {/* Soft antique brass halo */}
          <circle
            r={hoveredCelestial === "shelter" ? 48 : 40}
            fill="url(#shelterHaloGrad)"
            opacity={hoveredCelestial === "shelter" ? 1 : 0.72}
          />

          {/* Outer Brass Armillary Ring (황동 혼천의 링) */}
          <circle
            r={33}
            fill="none"
            stroke={hoveredCelestial === "shelter" ? "#f0c97a" : "#c9a252"}
            strokeOpacity={hoveredCelestial === "shelter" ? 0.92 : 0.62}
            strokeWidth={hoveredCelestial === "shelter" ? 1.45 : 1.1}
            strokeDasharray="3 4"
          />
          <ellipse
            cx={0}
            cy={0}
            rx={41}
            ry={13}
            transform="rotate(-22)"
            fill="none"
            stroke={hoveredCelestial === "shelter" ? "#f0c97a" : "#b8873c"}
            strokeOpacity={hoveredCelestial === "shelter" ? 0.9 : 0.65}
            strokeWidth={1.25}
          />

          {/* Crescent Moon / Satellite Sphere */}
          <circle
            r={SHELTER_R}
            fill="url(#shelterMoonFill)"
            stroke={hoveredCelestial === "shelter" ? "#fff3cc" : "#c9a252"}
            strokeWidth={hoveredCelestial === "shelter" ? 2 : 1.5}
          />
          {/* Subtle crescent shadow & craters */}
          <path
            d="M 5 -20 A 20 20 0 0 1 5 20 A 15 20 0 0 0 5 -20 Z"
            fill="rgba(46, 31, 18, 0.34)"
          />
          <circle cx={-6} cy={-5} r={3.4} fill="rgba(154, 107, 47, 0.28)" />
          <circle cx={2} cy={7} r={2.3} fill="rgba(154, 107, 47, 0.24)" />
          <circle cx={-9} cy={6} r={1.8} fill="rgba(154, 107, 47, 0.22)" />
          {/* 4-point celestial starlight glint */}
          <path
            d="M -16 -18 L -14.5 -14.5 L -11 -13 L -14.5 -11.5 L -16 -8 L -17.5 -11.5 L -21 -13 L -17.5 -14.5 Z"
            fill="#fff4d2"
            opacity={0.9}
          />

          {/* Hover Tooltip Pill above satellite */}
          {hoveredCelestial === "shelter" && (
            <g transform="translate(0, -48)" pointerEvents="none">
              <rect
                x={-68}
                y={-11}
                width={136}
                height={20}
                rx={6}
                fill="rgba(16, 11, 8, 0.95)"
                stroke="#f0c97a"
                strokeWidth="1"
              />
              <text textAnchor="middle" y={3} fill="#fff4d2" fontSize="9.5" fontWeight="600">
                클릭하여 쉘터(/shelter) 진입
              </text>
            </g>
          )}

          {/* Crisp Antique Brass Nameplate */}
          <g transform="translate(0, 48)">
            <rect
              x={-76}
              y={-15}
              width={152}
              height={34}
              rx={8}
              fill="rgba(16, 11, 8, 0.94)"
              stroke={hoveredCelestial === "shelter" ? "#fff0be" : "#c9a252"}
              strokeWidth={hoveredCelestial === "shelter" ? 1.5 : 1.15}
            />
            <text
              textAnchor="middle"
              y={-1}
              fill="#fff4d2"
              fontSize="11"
              fontWeight="700"
            >
              성좌의 틈 · 쉘터
            </text>
            <text
              textAnchor="middle"
              y={12}
              fill="#c9a252"
              fontSize="9"
              fontWeight="600"
            >
              이면 차원 위성
            </text>
          </g>
        </g>

        {/* 2) Ancient Stone Warp Gate Dotted Route */}
        <g pointerEvents="none">
          <path
            d={warpRouteD}
            fill="none"
            stroke={
              (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                ? "rgba(240, 201, 122, 0.34)"
                : "rgba(201, 162, 82, 0.22)"
            }
            strokeWidth={
              (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                ? 5
                : 3
            }
          />
          <path
            d={warpRouteD}
            fill="none"
            stroke={
              (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                ? "#f0c97a"
                : "#c9a252"
            }
            strokeOpacity={
              (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                ? 0.96
                : 0.72
            }
            strokeWidth={
              (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                ? 2
                : 1.45
            }
            strokeDasharray="6 5"
          />
          {warpWaypoints.map((pt, idx) => (
            <g key={`warp-wp-${idx}`} transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}>
              <polygon
                points="0,-3.5 3.5,0 0,3.5 -3.5,0"
                fill={
                  (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                    ? "#fff3cc"
                    : earthOnly
                      ? "#7ee3ca"
                      : "#d9b3ff"
                }
                stroke="#b8873c"
                strokeWidth="0.7"
              />
            </g>
          ))}
          {/* Subtle ancient stone gate badge along route */}
          <g transform={`translate(${warpMidPt.x.toFixed(1)}, ${(warpMidPt.y - 14).toFixed(1)})`}>
            <rect
              x={-52}
              y={-9}
              width={104}
              height={17}
              rx={5}
              fill="rgba(18, 14, 11, 0.9)"
              stroke={
                (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                  ? "#f0c97a"
                  : "rgba(201, 162, 82, 0.55)"
              }
              strokeWidth="0.9"
            />
            <text
              textAnchor="middle"
              y={2.8}
              fill={
                (earthOnly ? hoveredCelestial === "starsea" : isLangliaActive || hoveredCelestial === "langlia")
                  ? "#fff3cc"
                  : earthOnly
                    ? "#f0c97a"
                    : "#d9b3ff"
              }
              fontSize="8.5"
              fontWeight="600"
            >
              {earthOnly ? "프로토콜라 성간 항로" : "고대 석조 워프게이트"}
            </text>
          </g>
        </g>

        {/* 2b) Upper-Right Celestial Object: 성해 워프게이트 (Earth-Only) OR 랑글리아 행성 (Full 16-Continent) */}
        {earthOnly ? (
          <g
            data-globe-interactive="true"
            role="button"
            tabIndex={0}
            aria-label="성해 워프게이트 · 컴파즈 성해 지도 또는 리카호 출항"
            onMouseEnter={() => setHoveredCelestial("starsea")}
            onMouseLeave={() => setHoveredCelestial((prev) => (prev === "starsea" ? null : prev))}
            onClick={() => {
              if (dragRef.current.moved) return;
              if (onOpenStarSea) onOpenStarSea();
              else if (onOpenVoyage) onOpenVoyage();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (onOpenStarSea) onOpenStarSea();
                else if (onOpenVoyage) onOpenVoyage();
              }
            }}
            transform={`translate(${LANGLIA_X}, ${LANGLIA_Y})`}
            className="cursor-pointer outline-none"
          >
            <title>성해 워프게이트 · 클릭하여 컴파즈 성해 지도(6대 길드 행성)로 이동</title>

            <circle
              r={hoveredCelestial === "starsea" ? 72 : 62}
              fill="url(#shelterHaloGrad)"
              opacity={hoveredCelestial === "starsea" ? 1 : 0.72}
            />
            {/* Ancient Stone & Brass Warp Gate Concentric Rings */}
            <circle
              r={42}
              fill="rgba(16, 22, 26, 0.9)"
              stroke="#9a896c"
              strokeWidth="7"
            />
            <circle
              r={42}
              fill="none"
              stroke={hoveredCelestial === "starsea" ? "#fff3cc" : "#f0c97a"}
              strokeWidth="1.6"
              strokeDasharray="6 5"
            />
            <circle
              r={31}
              fill="none"
              stroke="#7ee3ca"
              strokeOpacity={hoveredCelestial === "starsea" ? 0.95 : 0.62}
              strokeWidth="1.2"
              strokeDasharray="3 4"
            />
            {/* 6 Guild Planet Mini-Dots inside the Star Sea Gate */}
            {[
              { x: -16, y: 12, c: "#7bd3f6" },
              { x: -18, y: -6, c: "#e6b86a" },
              { x: -6, y: -18, c: "#8ad7f5" },
              { x: 10, y: -16, c: "#f0c97a" },
              { x: 18, y: -2, c: "#7ee3ca" },
              { x: 13, y: 14, c: "#d9b3ff" },
            ].map((dot, idx) => (
              <circle key={idx} cx={dot.x} cy={dot.y} r={3} fill={dot.c} stroke="#0d161b" strokeWidth="0.7" />
            ))}
            <circle r={5.5} fill="rgba(240,201,122,0.28)" stroke="#f0c97a" strokeWidth="1.2" />
            <circle r={2.2} fill="#fff4d2" />

            {hoveredCelestial === "starsea" && (
              <g transform="translate(0, -64)" pointerEvents="none">
                <rect
                  x={-84}
                  y={-11}
                  width={168}
                  height={20}
                  rx={6}
                  fill="rgba(16, 12, 9, 0.95)"
                  stroke="#f0c97a"
                  strokeWidth="1"
                />
                <text textAnchor="middle" y={3} fill="#fff4d2" fontSize="9.5" fontWeight="600">
                  클릭하여 컴파즈 성해 지도 열기
                </text>
              </g>
            )}

            {/* Nameplate */}
            <g transform="translate(0, 68)">
              <rect
                x={-86}
                y={-15}
                width={172}
                height={34}
                rx={8}
                fill="rgba(16, 13, 10, 0.95)"
                stroke={hoveredCelestial === "starsea" ? "#fff0be" : "#c9a252"}
                strokeWidth={hoveredCelestial === "starsea" ? 1.6 : 1.2}
              />
              <text textAnchor="middle" y={-1} fill="#fff4d2" fontSize="11" fontWeight="700">
                성해 워프게이트
              </text>
              <text textAnchor="middle" y={12} fill="#7ee3ca" fontSize="9" fontWeight="600">
                6대 길드 행성 · 리카호 출항
              </text>
            </g>
          </g>
        ) : (
        <g
          data-globe-interactive="true"
          role="button"
          tabIndex={0}
          aria-label="랑글리아 행성 · AI 길드 (워프게이트 진입)"
          onMouseEnter={() => setHoveredCelestial("langlia")}
          onMouseLeave={() => setHoveredCelestial((prev) => (prev === "langlia" ? null : prev))}
          onClick={() => {
            if (dragRef.current.moved) return;
            if (onOpenLanglia) {
              onOpenLanglia();
            } else {
              onSelectRealm("ml");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (onOpenLanglia) onOpenLanglia();
              else onSelectRealm("ml");
            }
          }}
          transform={`translate(${LANGLIA_X}, ${LANGLIA_Y})`}
          className="cursor-pointer outline-none"
        >
          <title>랑글리아 행성 · AI 길드 (그라디엔트 고원 ML · 오라클 그래프 성채 Agent — 클릭하여 /langlia 이동)</title>

          {/* Highlight Brass Halo when ml/agent/langlia selected or hovered */}
          <circle
            r={isLangliaActive || hoveredCelestial === "langlia" ? 86 : 74}
            fill={isLangliaActive || hoveredCelestial === "langlia" ? "url(#langliaBrassHalo)" : "url(#langliaIdleAura)"}
          />
          {(isLangliaActive || hoveredCelestial === "langlia") && (
            <circle
              r={68}
              fill="none"
              stroke="#f0c97a"
              strokeOpacity={0.78}
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
          )}

          {/* Back Half of Ancient Brass Armillary Orbit Ring */}
          <g transform="rotate(-20)">
            <path
              d="M -74 0 A 74 22 0 0 1 74 0"
              fill="none"
              stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#b8873c"}
              strokeOpacity={0.55}
              strokeWidth="1.6"
            />
            <path
              d="M -66 0 A 66 18 0 0 1 66 0"
              fill="none"
              stroke="#d9b3ff"
              strokeOpacity={0.32}
              strokeWidth="0.9"
              strokeDasharray="3 4"
            />
          </g>

          {/* Langlia Planet Sphere (Warm Plum Astronomical Ocean) */}
          <circle
            r={LANGLIA_R}
            fill="url(#langliaOceanGrad)"
            stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
            strokeWidth={isLangliaActive || hoveredCelestial === "langlia" ? 2.2 : 1.6}
          />

          {/* Clipped Interior: Graticules + 2 AI Guild Continents */}
          <g clipPath="url(#langliaPlanetClip)">
            {/* Subtle celestial meridians & parallels */}
            <ellipse cx={0} cy={0} rx={24} ry={LANGLIA_R} fill="none" stroke="rgba(217,179,255,0.16)" strokeWidth="0.8" />
            <ellipse cx={0} cy={0} rx={LANGLIA_R} ry={20} fill="none" stroke="rgba(201,162,82,0.18)" strokeWidth="0.8" strokeDasharray="3 3" />
            <line x1={-LANGLIA_R} y1={0} x2={LANGLIA_R} y2={0} stroke="rgba(217,179,255,0.14)" strokeWidth="0.8" />

            {/* Continent 1: 그라디엔트 고원 (ML) — Upper-Left Highland Silhouette */}
            <g>
              <path
                d="M -36 -18 L -22 -30 L -4 -26 L 6 -15 L -2 -3 L -18 -1 L -33 -6 Z"
                fill={selectedRealmKey === "ml" ? "#a47bc0" : "#78588d"}
                fillOpacity={0.92}
                stroke={selectedRealmKey === "ml" ? "#fff3cc" : "#d9b3ff"}
                strokeWidth={selectedRealmKey === "ml" ? 1.5 : 1}
              />
              {/* Contour ridge lines */}
              <path
                d="M -25 -17 L -14 -21 L -5 -14"
                fill="none"
                stroke="rgba(240, 201, 122, 0.55)"
                strokeWidth="0.8"
              />
              <circle
                cx={-15}
                cy={-14}
                r={selectedRealmKey === "ml" ? 3.5 : 2.6}
                fill={selectedRealmKey === "ml" ? "#fff3cc" : "#f0c97a"}
                stroke="#1c1223"
                strokeWidth="0.9"
              />
              <text
                x={-15}
                y={-2}
                textAnchor="middle"
                fill="#fff4d2"
                fontSize="7.5"
                fontWeight="700"
                style={{ textShadow: "0 1px 3px rgba(14,8,18,0.95)" }}
              >
                그라디엔트 ML
              </text>
            </g>

            {/* Continent 2: 오라클 그래프 성채 (Agent) — Lower-Right Citadel Silhouette */}
            <g>
              <path
                d="M 4 6 L 20 1 L 36 10 L 34 25 L 18 33 L 3 26 L -2 15 Z"
                fill={selectedRealmKey === "agent" ? "#9d73ba" : "#6c4e82"}
                fillOpacity={0.92}
                stroke={selectedRealmKey === "agent" ? "#fff3cc" : "#d9b3ff"}
                strokeWidth={selectedRealmKey === "agent" ? 1.5 : 1}
              />
              {/* Tiny graph node-edge motif */}
              <path
                d="M 11 16 L 19 11 L 26 18 L 17 23 Z"
                fill="none"
                stroke="rgba(240, 201, 122, 0.58)"
                strokeWidth="0.8"
              />
              <circle
                cx={18}
                cy={16}
                r={selectedRealmKey === "agent" ? 3.5 : 2.6}
                fill={selectedRealmKey === "agent" ? "#fff3cc" : "#f0c97a"}
                stroke="#1c1223"
                strokeWidth="0.9"
              />
              <text
                x={16}
                y={29}
                textAnchor="middle"
                fill="#fff4d2"
                fontSize="7.5"
                fontWeight="700"
                style={{ textShadow: "0 1px 3px rgba(14,8,18,0.95)" }}
              >
                오라클 Agent
              </text>
            </g>

            {/* Planetary rim atmospheric highlight */}
            <circle r={LANGLIA_R} fill="url(#langliaRimGrad)" pointerEvents="none" />
          </g>

          {/* Front Half of Ancient Brass Armillary Orbit Ring */}
          <g transform="rotate(-20)" pointerEvents="none">
            <path
              d="M -74 0 A 74 22 0 0 0 74 0"
              fill="none"
              stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
              strokeOpacity={0.9}
              strokeWidth={isLangliaActive || hoveredCelestial === "langlia" ? 2.1 : 1.65}
            />
            <circle cx={-62} cy={12} r={2.2} fill="#f0c97a" />
            <circle cx={58} cy={13.5} r={2.4} fill="#d9b3ff" stroke="#b8873c" strokeWidth="0.7" />
          </g>

          {/* Hover Tooltip Pill above Langlia */}
          {hoveredCelestial === "langlia" && (
            <g transform="translate(0, -76)" pointerEvents="none">
              <rect
                x={-84}
                y={-11}
                width={168}
                height={20}
                rx={6}
                fill="rgba(22, 15, 26, 0.95)"
                stroke="#f0c97a"
                strokeWidth="1"
              />
              <text textAnchor="middle" y={3} fill="#fff4d2" fontSize="9.5" fontWeight="600">
                클릭하여 랑글리아(/langlia) 워프
              </text>
            </g>
          )}

          {/* Crisp Antique Plum & Brass Nameplate */}
          <g transform="translate(0, 76)">
            <rect
              x={-86}
              y={-15}
              width={172}
              height={34}
              rx={8}
              fill="rgba(24, 16, 30, 0.95)"
              stroke={isLangliaActive || hoveredCelestial === "langlia" ? "#f0c97a" : "#c9a252"}
              strokeWidth={isLangliaActive || hoveredCelestial === "langlia" ? 1.6 : 1.2}
            />
            <text
              textAnchor="middle"
              y={-1}
              fill="#fff4d2"
              fontSize="11"
              fontWeight="700"
            >
              랑글리아 행성 · AI 길드
            </text>
            <text
              textAnchor="middle"
              y={12}
              fill="#d9b3ff"
              fontSize="9"
              fontWeight="600"
            >
              워프게이트 진입
            </text>
          </g>
        </g>
        )}
      </svg>

      {/* Left-side Compact Globe Controls */}
      <div className="absolute left-3.5 top-28 z-20 flex flex-col gap-1.5 rounded-xl border border-[#d4a657]/35 bg-[#120d0a]/88 p-2 backdrop-blur-md shadow-xl">
        <div className="flex items-center gap-1.5 px-1 pb-1 border-b border-[#d4a657]/20 text-[10.5px] font-mono text-[#d8c5a8]">
          <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
          <span>{formatCoord(rotLon, rotLat)}</span>
        </div>

        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/25 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-[#f0e5d2] hover:border-[#f0c97a] cursor-pointer"
        >
          {autoSpin ? <Pause className="h-3.5 w-3.5 text-[#f0c97a]" /> : <Play className="h-3.5 w-3.5 text-[#7ee3ca]" />}
          <span>{autoSpin ? "자전 멈춤" : "자전 켜기"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            animTargetRef.current = { lon: 0, lat: 6 };
            setZoomScale(1);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/25 bg-white/[0.04] px-2.5 py-1.5 text-[11px] font-semibold text-[#f0e5d2] hover:border-[#f0c97a] cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#d4a657]" />
          <span>환성 중심으로</span>
        </button>

        <button
          type="button"
          onClick={() => onSwitchTo2D(selectedRealmKey)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/45 bg-[#204c43]/60 px-2.5 py-1.5 text-[11px] font-bold text-[#dffef6] hover:border-[#7ee3ca] cursor-pointer"
        >
          <MapIcon className="h-3.5 w-3.5 text-[#7ee3ca]" />
          <span>2D 고지도 확대</span>
        </button>
      </div>
    </div>
  );
}

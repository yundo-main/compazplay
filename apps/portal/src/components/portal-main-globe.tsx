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
  onSelectRealm: (realmKey: RealmKey) => void;
  onOpenAstrolabe: () => void;
  onOpenShelter?: () => void;
  onSwitchTo2D: (realmKey?: RealmKey) => void;
}

const VIEW_W = 920;
const VIEW_H = 680;
const CX = 460;
const CY = 322;
const BASE_R = 236;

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
  onSelectRealm,
  onOpenAstrolabe,
  onOpenShelter,
  onSwitchTo2D,
}: PortalMainGlobeProps) {
  const initialFocus = REALM_GEO_SPECS[selectedRealmKey]?.focus ?? { rotLon: 0, rotLat: 8 };
  const [rotLon, setRotLon] = useState<number>(initialFocus.rotLon);
  const [rotLat, setRotLat] = useState<number>(initialFocus.rotLat);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [autoSpin, setAutoSpin] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<boolean>(false);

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
    const spec = REALM_GEO_SPECS[selectedRealmKey];
    if (spec) {
      animTargetRef.current = { lon: spec.focus.rotLon, lat: spec.focus.rotLat };
    }
  }, [selectedRealmKey]);

  // Pan camera when region filter changes
  useEffect(() => {
    if (lastSelectedRegionRef.current === selectedRegion) return;
    lastSelectedRegionRef.current = selectedRegion;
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
    setZoomScale((prev) => Math.max(0.84, Math.min(1.26, Number((prev + delta).toFixed(2)))));
  }, []);

  const hubProj = projectOrthographic(HUB_GEO.lon, HUB_GEO.lat, rotLon, rotLat, CX, CY, radius);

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

          {/* Great-Circle Trade Routes from CompaZ Shelter */}
          <g fill="none">
            {realmStates.map((st) => {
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

          {/* Binaria Ocean & 5 Guild Seas Watermark Labels on Sphere */}
          <g pointerEvents="none">
            {WORLD_SEA_GEO_LABELS.map((sea) => {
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

          {/* 16 Fractal Continents */}
          {realmStates.map((st) => {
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

          {/* Front-Hemisphere Realm Pins & Labels */}
          {realmStates.map((st) => {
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

          {/* Orbiting Shelter Moon Satellite: 성좌의 틈 (Astral Fold) */}
          <ellipse
            cx={CX}
            cy={CY}
            rx={Math.min(radius + 44, 340)}
            ry={Math.min(radius * 0.68, 225)}
            transform={`rotate(-18 ${CX} ${CY})`}
            fill="none"
            stroke="rgba(255, 243, 204, 0.34)"
            strokeWidth="1.2"
            strokeDasharray="4 6"
            pointerEvents="none"
          />
          <g
            data-globe-interactive="true"
            onClick={() => {
              if (dragRef.current.moved) return;
              onOpenShelter?.();
            }}
            transform={`translate(${CX + Math.min(radius + 34, 310) * 0.82}, ${CY - Math.min(radius + 34, 310) * 0.64})`}
            className="cursor-pointer"
          >
            <circle r={26} fill="rgba(255,243,204,0.16)" stroke="rgba(240,201,122,0.75)" strokeWidth="1.2" strokeDasharray="3 3" />
            <circle r={15} fill="#fff3cc" stroke="#b9873d" strokeWidth="1.6" />
            <path d="M 4 -12 A 13 13 0 0 1 4 12 A 10 10 0 0 0 4 -12 Z" fill="rgba(154,107,47,0.22)" />
            <circle cx={-4} cy={-4} r={2.6} fill="rgba(154,107,47,0.3)" />
            <circle cx={3} cy={4} r={1.8} fill="rgba(154,107,47,0.25)" />
            <g transform="translate(0, 32)">
              <rect
                x={-68}
                y={-10}
                width={136}
                height={20}
                rx={7}
                fill="rgba(16,11,8,0.95)"
                stroke="#f0c97a"
                strokeWidth="1.2"
              />
              <text textAnchor="middle" y={3.5} fill="#fff5d6" fontSize="10.5" fontWeight="700">
                성좌의 틈 · 쉘터 위성
              </text>
            </g>
          </g>
        </g>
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
          <span>{autoSpin ? "자전 멈춤" : "자동 자전"}</span>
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

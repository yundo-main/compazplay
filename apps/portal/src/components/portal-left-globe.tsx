"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type KeyboardEvent } from "react";
import {
  Compass,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Orbit,
  Sailboat,
} from "lucide-react";
import {
  REALM_REGION_BY_KEY,
  type RealmKey,
  type RealmRegionId,
  type WorldRealmState,
} from "@/lib/explorer-world";
import {
  STAR_SEA_PLANETS,
  type StarSeaPlanetKey,
  type StarSeaPlanetMeta,
} from "@/components/star-sea-map";

export interface PortalLeftGlobeProps {
  realmStates: WorldRealmState[];
  selectedRealmKey: RealmKey;
  selectedRegion?: RealmRegionId;
  earthOnly?: boolean;
  onSelectRealm: (realmKey: RealmKey) => void;
  onOpenFullGlobe: () => void;
  onOpenShelter?: () => void;
  onOpenLanglia?: () => void;
  onOpenStarSea?: () => void;
  onOpenVoyage?: (planetKey?: string) => void;
}

type CelestialTargetKey = "earth" | "shelter" | StarSeaPlanetKey;

const CX = 110;
const CY = 110;
const BEZEL_OUTER_R = 101;
const BEZEL_INNER_R = 90;
const CANVAS_R = 88.5;
const EARTH_R = 19;
const PLANET_ORBIT_R = 64;

/** Angular layout synced with star-sea-map.tsx spatial orientation */
const PLANET_ORBIT_ANGLES: Record<StarSeaPlanetKey, number> = {
  asciia: -116,
  boolia: -56,
  logica: 2,
  langlia: 54,
  secura: 128,
  hexaris: 184,
};

/** Shelter crescent moon on upper-left inner orbit (matching star-sea-map.tsx) */
const SHELTER_ANGLE_DEG = -142;
const SHELTER_ORBIT_R = 40;
const SHELTER_X = CX + Math.cos((SHELTER_ANGLE_DEG * Math.PI) / 180) * SHELTER_ORBIT_R;
const SHELTER_Y = CY + Math.sin((SHELTER_ANGLE_DEG * Math.PI) / 180) * SHELTER_ORBIT_R;

const STAR_DUST: ReadonlyArray<{ x: number; y: number; r: number; o: number }> = [
  { x: 64, y: 42, r: 0.9, o: 0.7 },
  { x: 146, y: 38, r: 0.8, o: 0.6 },
  { x: 176, y: 78, r: 1.0, o: 0.72 },
  { x: 42, y: 84, r: 0.75, o: 0.55 },
  { x: 48, y: 146, r: 0.95, o: 0.65 },
  { x: 168, y: 148, r: 0.85, o: 0.62 },
  { x: 112, y: 178, r: 1.0, o: 0.68 },
  { x: 96, y: 46, r: 0.7, o: 0.5 },
  { x: 138, y: 86, r: 0.7, o: 0.45 },
  { x: 76, y: 138, r: 0.75, o: 0.52 },
  { x: 144, y: 132, r: 0.7, o: 0.48 },
  { x: 126, y: 168, r: 0.8, o: 0.55 },
];

const PLANET_KEY_SET = new Set<string>([
  "secura",
  "hexaris",
  "asciia",
  "boolia",
  "logica",
  "langlia",
]);

function isStarSeaPlanetKey(value: string | undefined): value is StarSeaPlanetKey {
  return Boolean(value && PLANET_KEY_SET.has(value));
}

function getMiniLandPath(r: number, seed: number): string {
  const s = seed % 3;
  if (s === 0) {
    return `M ${-r * 0.65} ${-r * 0.2} C ${-r * 0.3} ${-r * 0.6}, ${r * 0.35} ${-r * 0.4}, ${r * 0.25} ${r * 0.08} C ${r * 0.05} ${r * 0.42}, ${-r * 0.42} ${r * 0.36}, ${-r * 0.65} ${-r * 0.2} Z`;
  }
  if (s === 1) {
    return `M ${-r * 0.55} ${-r * 0.38} C ${-r * 0.1} ${-r * 0.64}, ${r * 0.55} ${-r * 0.22}, ${r * 0.45} ${r * 0.24} C ${r * 0.12} ${r * 0.55}, ${-r * 0.45} ${r * 0.42}, ${-r * 0.55} ${-r * 0.38} Z`;
  }
  return `M ${-r * 0.62} ${r * 0.06} C ${-r * 0.46} ${-r * 0.52}, ${r * 0.18} ${-r * 0.58}, ${r * 0.48} ${-r * 0.12} C ${r * 0.36} ${r * 0.38}, ${-r * 0.14} ${r * 0.54}, ${-r * 0.62} ${r * 0.06} Z`;
}

function handleKeyActivate(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    action();
  }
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
  onOpenVoyage,
}: PortalLeftGlobeProps) {
  const router = useRouter();
  const [minimized, setMinimized] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<CelestialTargetKey | null>(null);

  const activeTarget: CelestialTargetKey = useMemo(() => {
    if (isStarSeaPlanetKey(selectedRegion)) {
      return selectedRegion;
    }
    if (!earthOnly && selectedRealmKey !== "git" && selectedRealmKey !== "network") {
      const derived = REALM_REGION_BY_KEY[selectedRealmKey];
      if (isStarSeaPlanetKey(derived)) {
        return derived;
      }
    }
    return "earth";
  }, [earthOnly, selectedRealmKey, selectedRegion]);

  const focusedTarget: CelestialTargetKey = hoveredTarget ?? activeTarget;

  const activePlanetMeta: StarSeaPlanetMeta | null = useMemo(
    () =>
      isStarSeaPlanetKey(activeTarget)
        ? (STAR_SEA_PLANETS.find((p) => p.key === activeTarget) ?? null)
        : null,
    [activeTarget]
  );

  const focusedInfo = useMemo(() => {
    if (focusedTarget === "earth") {
      const selectedRealm = realmStates.find((s) => s.realm.key === selectedRealmKey);
      return {
        title: "지구 · 비나리아 대양",
        badge: "공통 기초",
        isOpen: true,
        sub: selectedRealm
          ? `${selectedRealm.realm.name} · 아스트롤라베 환성`
          : "아스트롤라베 환성 · 공통 기초",
      };
    }
    if (focusedTarget === "shelter") {
      return {
        title: "성좌의 틈 · 쉘터",
        badge: "휴식 위성",
        isOpen: true,
        sub: "학습 기록 · 휴식처 이동",
      };
    }
    const planet = STAR_SEA_PLANETS.find((p) => p.key === focusedTarget);
    if (!planet) {
      return {
        title: "지구 · 비나리아 대양",
        badge: "공통 기초",
        isOpen: true,
        sub: "아스트롤라베 환성",
      };
    }
    const openContinents = planet.continents.filter((c) => c.status === "open");
    const isOpen = openContinents.length > 0;
    return {
      title: `${planet.shortName} · ${planet.guildName}`,
      badge: isOpen ? "운영 중" : "항로 준비",
      isOpen,
      sub: isOpen
        ? openContinents.map((c) => c.name).join(" · ")
        : `${planet.englishName} · ${planet.continents.length}개 대륙`,
    };
  }, [focusedTarget, realmStates, selectedRealmKey]);

  // Precompute 24-division bezel ticks and 6 planet orbital geometry
  const astrolabeGeo = useMemo(() => {
    const ticks = Array.from({ length: 24 }, (_, idx) => {
      const deg = idx * 15;
      const rad = ((deg - 90) * Math.PI) / 180;
      const isCardinal = deg % 90 === 0;
      const isMajor = deg % 30 === 0;
      const rIn = isCardinal ? BEZEL_INNER_R : isMajor ? BEZEL_INNER_R + 2.2 : BEZEL_INNER_R + 4.5;
      const rOut = BEZEL_OUTER_R - 1.5;
      return {
        idx,
        isCardinal,
        isMajor,
        x1: CX + Math.cos(rad) * rIn,
        y1: CY + Math.sin(rad) * rIn,
        x2: CX + Math.cos(rad) * rOut,
        y2: CY + Math.sin(rad) * rOut,
      };
    });

    const planets = STAR_SEA_PLANETS.map((planet, idx) => {
      const deg = PLANET_ORBIT_ANGLES[planet.key];
      const rad = (deg * Math.PI) / 180;
      const x = CX + Math.cos(rad) * PLANET_ORBIT_R;
      const y = CY + Math.sin(rad) * PLANET_ORBIT_R;
      const isOpen = planet.continents.some((c) => c.status === "open");
      const r = isOpen ? 10 : 8.8;

      // Subtle curved Protocola route from Earth ring to planet rim
      const startX = CX + Math.cos(rad) * (EARTH_R + 4);
      const startY = CY + Math.sin(rad) * (EARTH_R + 4);
      const endX = x - Math.cos(rad) * (r + 3.5);
      const endY = y - Math.sin(rad) * (r + 3.5);
      const midX = (startX + endX) / 2;
      const midY = (startY + endY) / 2;
      const perpSign = idx % 2 === 0 ? 1 : -1;
      const ctrlX = midX - Math.sin(rad) * 10 * perpSign;
      const ctrlY = midY + Math.cos(rad) * 10 * perpSign;
      const routeD = `M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${endX.toFixed(1)} ${endY.toFixed(1)}`;

      return { planet, x, y, r, isOpen, routeD };
    });

    return { ticks, planets };
  }, []);

  function handleEarthClick() {
    onSelectRealm("network");
  }

  function handleShelterClick() {
    if (onOpenShelter) {
      onOpenShelter();
    } else {
      router.push("/shelter");
    }
  }

  function handlePlanetClick(planet: StarSeaPlanetMeta) {
    if (planet.key === "langlia") {
      if (onOpenLanglia) {
        onOpenLanglia();
      } else {
        router.push("/langlia");
      }
      return;
    }

    if (!earthOnly) {
      const representative = realmStates.find(
        (st) => REALM_REGION_BY_KEY[st.realm.key] === planet.key
      );
      if (representative) {
        onSelectRealm(representative.realm.key);
        return;
      }
    }

    router.push(`/planets/${planet.key}`);
  }

  function handleStarSeaAction() {
    if (onOpenStarSea) {
      onOpenStarSea();
    } else {
      onOpenFullGlobe();
    }
  }

  function handleVoyageAction() {
    const targetPlanet = activePlanetMeta?.key;
    if (onOpenVoyage) {
      onOpenVoyage(targetPlanet);
    } else if (onOpenStarSea) {
      onOpenStarSea();
    } else {
      router.push(`/planets/${targetPlanet ?? "secura"}`);
    }
  }

  if (minimized) {
    return (
      <aside className="absolute top-[62px] left-3.5 z-20" aria-label="항해 혼천의 열기">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 rounded-full border border-[#c9a252]/65 bg-[#0d1b24]/94 px-3 py-2 text-xs font-bold text-[#f4ebd9] shadow-[0_10px_26px_rgba(0,0,0,0.65)] ring-1 ring-[#f4ebd9]/10 backdrop-blur-md transition hover:border-[#f0c97a] hover:bg-[#122633] cursor-pointer"
        >
          <Orbit className="h-4 w-4 text-[#c9a252]" />
          <span className="font-display">항해 혼천의</span>
        </button>
      </aside>
    );
  }

  const headerBadgeLabel = activePlanetMeta ? activePlanetMeta.shortName : "지구";

  return (
    <aside
      className="absolute top-[62px] left-3.5 z-20 w-[192px] sm:w-[218px] overflow-hidden rounded-xl border border-[#c9a252]/55 bg-[#0d1b24]/94 shadow-[0_16px_38px_rgba(0,0,0,0.68)] ring-1 ring-[#f4ebd9]/12 backdrop-blur-md select-none"
      aria-label="항해 혼천의 · 2D 천문 미니 성해도"
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-1.5 border-b border-[#c9a252]/35 bg-gradient-to-r from-[#122633]/96 to-[#0d1b24]/96 px-2.5 py-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Orbit className="h-3.5 w-3.5 text-[#c9a252] shrink-0" />
          <span className="font-display text-[11.5px] font-bold text-[#f4ebd9] truncate">
            항해 혼천의
          </span>
          <span className="shrink-0 rounded-full border border-[#c9a252]/50 bg-[#1a140d]/90 px-1.5 py-[1px] text-[9.5px] font-bold text-[#f0c97a]">
            {headerBadgeLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleStarSeaAction}
            title="성해 고지도 크게 보기"
            aria-label="성해 고지도 크게 보기"
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#c9a252]/35 bg-[#122633]/80 text-[#ede2cc] transition hover:border-[#f0c97a] hover:text-[#f4ebd9] cursor-pointer"
          >
            <Maximize2 className="h-2.5 w-2.5" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="항해 혼천의 접기"
            aria-label="항해 혼천의 접기"
            className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#c9a252]/35 bg-[#122633]/80 text-[#c9b798] transition hover:border-[#f0c97a] hover:text-[#f4ebd9] cursor-pointer"
          >
            <Minimize2 className="h-2.5 w-2.5" />
          </button>
        </div>
      </div>

      {/* Circular Antique Brass Astrolabe Mini-Atlas Canvas */}
      <div className="relative flex items-center justify-center px-2 pt-2 pb-1">
        <svg
          viewBox="0 0 220 220"
          className="h-[170px] w-[170px] sm:h-[192px] sm:w-[192px]"
          role="img"
          aria-label="이중 황동 혼천의 베젤 안에 중앙 지구와 성좌의 틈, 6대 길드 행성이 배치된 2D 천문 미니 성해도"
        >
          <defs>
            {/* Outer Brass Bezel Gradient */}
            <linearGradient id="astrolabe-brass-bezel" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f0c97a" />
              <stop offset="45%" stopColor="#c9a252" />
              <stop offset="100%" stopColor="#8d6528" />
            </linearGradient>

            {/* Star-Sea Circular Deep Teal-Navy Backdrop */}
            <radialGradient id="astrolabe-star-sea" cx="46%" cy="42%" r="68%">
              <stop offset="0%" stopColor="#163040" />
              <stop offset="52%" stopColor="#0d1b24" />
              <stop offset="100%" stopColor="#071117" />
            </radialGradient>

            {/* Subtle Parchment Nebula Wash */}
            <radialGradient id="astrolabe-nebula" cx="50%" cy="50%" r="52%">
              <stop offset="0%" stopColor="#f4ebd9" stopOpacity="0.11" />
              <stop offset="48%" stopColor="#c9a252" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#0d1b24" stopOpacity="0" />
            </radialGradient>

            {/* Earth Painterly Ocean Gradient */}
            <radialGradient id="astrolabe-earth-ocean" cx="34%" cy="30%" r="74%">
              <stop offset="0%" stopColor="#357181" />
              <stop offset="55%" stopColor="#194252" />
              <stop offset="100%" stopColor="#0b1b24" />
            </radialGradient>

            {/* Shelter Crescent Moon Gradient */}
            <radialGradient id="astrolabe-shelter-moon" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fff8e6" />
              <stop offset="58%" stopColor="#ede2cc" />
              <stop offset="100%" stopColor="#b8873c" />
            </radialGradient>

            {/* Spherical Shading Overlay */}
            <radialGradient id="astrolabe-sphere-shade" cx="30%" cy="26%" r="72%">
              <stop offset="0%" stopColor="#f4ebd9" stopOpacity="0.22" />
              <stop offset="55%" stopColor="#0d1b24" stopOpacity="0" />
              <stop offset="100%" stopColor="#060d12" stopOpacity="0.52" />
            </radialGradient>

            <clipPath id="astrolabe-canvas-clip">
              <circle cx={CX} cy={CY} r={CANVAS_R} />
            </clipPath>
            <clipPath id="astrolabe-earth-clip">
              <circle cx={0} cy={0} r={EARTH_R} />
            </clipPath>

            {STAR_SEA_PLANETS.map((planet) => (
              <radialGradient
                key={`grad-${planet.key}`}
                id={`astrolabe-planet-${planet.key}`}
                cx="34%"
                cy="28%"
                r="74%"
              >
                <stop offset="0%" stopColor={planet.palette.oceanLight} />
                <stop offset="58%" stopColor={planet.palette.oceanMid} />
                <stop offset="100%" stopColor={planet.palette.oceanDark} />
              </radialGradient>
            ))}

            {astrolabeGeo.planets.map(({ planet, r }) => (
              <clipPath key={`clip-${planet.key}`} id={`astrolabe-clip-${planet.key}`}>
                <circle cx={0} cy={0} r={r} />
              </clipPath>
            ))}
          </defs>

          {/* Outer Double Antique Brass Bezel */}
          <circle
            cx={CX}
            cy={CY}
            r={BEZEL_OUTER_R + 2.5}
            fill="#09131a"
            stroke="url(#astrolabe-brass-bezel)"
            strokeWidth="1.6"
          />
          <circle
            cx={CX}
            cy={CY}
            r={BEZEL_OUTER_R - 5.2}
            fill="none"
            stroke="#122633"
            strokeWidth="10.5"
          />
          <circle
            cx={CX}
            cy={CY}
            r={BEZEL_OUTER_R}
            fill="none"
            stroke="#c9a252"
            strokeOpacity="0.55"
            strokeWidth="0.9"
          />
          <circle
            cx={CX}
            cy={CY}
            r={BEZEL_INNER_R}
            fill="none"
            stroke="url(#astrolabe-brass-bezel)"
            strokeWidth="1.4"
          />

          {/* 24-Division Compass Degree Ticks */}
          <g pointerEvents="none">
            {astrolabeGeo.ticks.map((t) => (
              <line
                key={t.idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.isCardinal ? "#f4d88c" : "#c9a252"}
                strokeOpacity={t.isCardinal ? 0.92 : t.isMajor ? 0.68 : 0.36}
                strokeWidth={t.isCardinal ? 1.35 : t.isMajor ? 1.0 : 0.7}
              />
            ))}
          </g>

          {/* Engraved Cardinal Letters (N / E / S / W) */}
          <g
            pointerEvents="none"
            fontSize="7.8"
            fontWeight="700"
            fill="#f4ebd9"
            textAnchor="middle"
            dominantBaseline="central"
          >
            <circle cx={CX} cy={CY - 95.5} r="5.6" fill="#0d1b24" stroke="#c9a252" strokeWidth="0.7" />
            <text x={CX} y={CY - 95.2}>N</text>

            <circle cx={CX + 95.5} cy={CY} r="5.6" fill="#0d1b24" stroke="#c9a252" strokeWidth="0.7" />
            <text x={CX + 95.5} y={CY + 0.3}>E</text>

            <circle cx={CX} cy={CY + 95.5} r="5.6" fill="#0d1b24" stroke="#c9a252" strokeWidth="0.7" />
            <text x={CX} y={CY + 95.8}>S</text>

            <circle cx={CX - 95.5} cy={CY} r="5.6" fill="#0d1b24" stroke="#c9a252" strokeWidth="0.7" />
            <text x={CX - 95.5} y={CY + 0.3}>W</text>
          </g>

          {/* Inner Circular Star-Sea Atlas Canvas */}
          <g clipPath="url(#astrolabe-canvas-clip)">
            <circle cx={CX} cy={CY} r={CANVAS_R} fill="url(#astrolabe-star-sea)" />
            <circle cx={CX} cy={CY} r={CANVAS_R} fill="url(#astrolabe-nebula)" />

            {/* Golden Rhumb Lines & Ecliptic Orbit Circles */}
            <g pointerEvents="none">
              <line x1={CX} y1={CY - CANVAS_R} x2={CX} y2={CY + CANVAS_R} stroke="#c9a252" strokeOpacity="0.15" strokeWidth="0.7" />
              <line x1={CX - CANVAS_R} y1={CY} x2={CX + CANVAS_R} y2={CY} stroke="#c9a252" strokeOpacity="0.15" strokeWidth="0.7" />
              <line x1={CX - 63} y1={CY - 63} x2={CX + 63} y2={CY + 63} stroke="#c9a252" strokeOpacity="0.11" strokeWidth="0.65" />
              <line x1={CX + 63} y1={CY - 63} x2={CX - 63} y2={CY + 63} stroke="#c9a252" strokeOpacity="0.11" strokeWidth="0.65" />

              {/* Shelter Inner Orbit */}
              <circle
                cx={CX}
                cy={CY}
                r={SHELTER_ORBIT_R}
                fill="none"
                stroke="#c9a252"
                strokeOpacity="0.22"
                strokeWidth="0.75"
                strokeDasharray="2 3.5"
              />
              {/* 6-Planet Outer Orbit */}
              <circle
                cx={CX}
                cy={CY}
                r={PLANET_ORBIT_R}
                fill="none"
                stroke="#c9a252"
                strokeOpacity="0.34"
                strokeWidth="0.85"
                strokeDasharray="3.5 4"
              />
            </g>

            {/* Subtle Parchment Star Dust */}
            <g pointerEvents="none">
              {STAR_DUST.map((star, idx) => (
                <circle
                  key={idx}
                  cx={star.x}
                  cy={star.y}
                  r={star.r}
                  fill="#f4ebd9"
                  fillOpacity={star.o}
                />
              ))}
            </g>

            {/* Golden Dashed Protocola Routes */}
            <g pointerEvents="none">
              {astrolabeGeo.planets.map(({ planet, routeD, isOpen }) => {
                const isHighlighted =
                  hoveredTarget === planet.key || activeTarget === planet.key;
                return (
                  <path
                    key={`route-${planet.key}`}
                    d={routeD}
                    fill="none"
                    stroke={isHighlighted ? "#f4d88c" : "#c9a252"}
                    strokeOpacity={isHighlighted ? 0.92 : isOpen ? 0.56 : 0.28}
                    strokeWidth={isHighlighted ? 1.35 : 0.9}
                    strokeDasharray={isHighlighted ? "3.5 2.5" : "2.5 3"}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>

            {/* Upper-Left Inner Orbit: 성좌의 틈 (Shelter Crescent Satellite) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="성좌의 틈 · 컴파즈 쉘터 이동"
              transform={`translate(${SHELTER_X.toFixed(1)}, ${SHELTER_Y.toFixed(1)})`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoveredTarget("shelter")}
              onMouseLeave={() => setHoveredTarget((prev) => (prev === "shelter" ? null : prev))}
              onClick={handleShelterClick}
              onKeyDown={(e) => handleKeyActivate(e, handleShelterClick)}
            >
              <title>성좌의 틈 · 컴파즈 쉘터 (/shelter)</title>
              {hoveredTarget === "shelter" && (
                <g pointerEvents="none">
                  <circle
                    r={11.5}
                    fill="rgba(240, 201, 122, 0.14)"
                    stroke="#f4d88c"
                    strokeWidth="0.95"
                    strokeDasharray="2.5 2"
                  />
                  <line x1={0} y1={-14} x2={0} y2={-10} stroke="#f4d88c" strokeWidth="1" />
                  <line x1={0} y1={10} x2={0} y2={14} stroke="#f4d88c" strokeWidth="1" />
                  <line x1={-14} y1={0} x2={-10} y2={0} stroke="#f4d88c" strokeWidth="1" />
                  <line x1={10} y1={0} x2={14} y2={0} stroke="#f4d88c" strokeWidth="1" />
                </g>
              )}
              <circle
                r={7}
                fill="url(#astrolabe-shelter-moon)"
                stroke={hoveredTarget === "shelter" ? "#fff4d2" : "#b8873c"}
                strokeWidth="0.95"
              />
              {/* Crescent shadow overlay */}
              <path
                d="M 1.8 -6.3 A 6.3 6.3 0 0 1 1.8 6.3 A 4.4 6.3 0 0 0 1.8 -6.3 Z"
                fill="rgba(13, 27, 36, 0.48)"
              />
              <circle cx={-2} cy={-1.5} r={1.1} fill="rgba(184, 135, 60, 0.35)" />
            </g>

            {/* Central Earth Medallion (지구 · 비나리아 대양) */}
            <g
              role="button"
              tabIndex={0}
              aria-label="지구 · 비나리아 대양 선택"
              aria-pressed={activeTarget === "earth"}
              transform={`translate(${CX}, ${CY})`}
              className="cursor-pointer outline-none"
              onMouseEnter={() => setHoveredTarget("earth")}
              onMouseLeave={() => setHoveredTarget((prev) => (prev === "earth" ? null : prev))}
              onClick={handleEarthClick}
              onKeyDown={(e) => handleKeyActivate(e, handleEarthClick)}
            >
              <title>지구 (Earth · 비나리아 대양 · 아스트롤라베 환성)</title>

              {/* Brass Armillary Ring around Earth */}
              <circle
                r={EARTH_R + 4.2}
                fill="none"
                stroke={activeTarget === "earth" || hoveredTarget === "earth" ? "#f4d88c" : "#c9a252"}
                strokeOpacity={activeTarget === "earth" || hoveredTarget === "earth" ? 0.92 : 0.55}
                strokeWidth={activeTarget === "earth" ? 1.25 : 0.9}
                strokeDasharray="3 2.5"
              />

              {/* Targeting Reticle when Earth is active or hovered */}
              {(activeTarget === "earth" || hoveredTarget === "earth") && (
                <g pointerEvents="none">
                  <line x1={0} y1={-(EARTH_R + 8.5)} x2={0} y2={-(EARTH_R + 3.5)} stroke="#f4d88c" strokeWidth="1.2" />
                  <line x1={0} y1={EARTH_R + 3.5} x2={0} y2={EARTH_R + 8.5} stroke="#f4d88c" strokeWidth="1.2" />
                  <line x1={-(EARTH_R + 8.5)} y1={0} x2={-(EARTH_R + 3.5)} y2={0} stroke="#f4d88c" strokeWidth="1.2" />
                  <line x1={EARTH_R + 3.5} y1={0} x2={EARTH_R + 8.5} y2={0} stroke="#f4d88c" strokeWidth="1.2" />
                </g>
              )}

              {/* Earth Ocean & Continents */}
              <circle
                r={EARTH_R}
                fill="url(#astrolabe-earth-ocean)"
                stroke="#c9a252"
                strokeWidth="1.2"
              />
              <g clipPath="url(#astrolabe-earth-clip)">
                {/* Parchment & Emerald Patina Continents */}
                <path
                  d="M -13 -6 C -8 -14, 2 -13, 4 -4 C 1 2, -6 4, -12 1 Z"
                  fill="#8db89d"
                  fillOpacity="0.88"
                  stroke="#f4ebd9"
                  strokeOpacity="0.65"
                  strokeWidth="0.6"
                />
                <path
                  d="M 3 1 C 9 -3, 15 1, 13 9 C 8 14, -1 12, -2 6 Z"
                  fill="#c9b482"
                  fillOpacity="0.85"
                  stroke="#f4ebd9"
                  strokeOpacity="0.65"
                  strokeWidth="0.6"
                />
                <path
                  d="M -9 8 C -4 6, 1 11, -2 15 C -7 16, -12 12, -9 8 Z"
                  fill="#7ba892"
                  fillOpacity="0.82"
                  stroke="#f4ebd9"
                  strokeOpacity="0.55"
                  strokeWidth="0.55"
                />
                {/* Astrolabe Ring Center Hub Dot */}
                <circle cx={0} cy={0} r={2.1} fill="#f4ebd9" stroke="#8d6528" strokeWidth="0.7" />
                <circle r={EARTH_R} fill="url(#astrolabe-sphere-shade)" />
              </g>
            </g>

            {/* 6 Guild Planets on Outer Orbit */}
            {astrolabeGeo.planets.map(({ planet, x, y, r, isOpen }) => {
              const isSelected = activeTarget === planet.key;
              const isHovered = hoveredTarget === planet.key;
              const isHighlighted = isSelected || isHovered;
              const landPath = getMiniLandPath(r, planet.landSeed);

              return (
                <g
                  key={planet.key}
                  role="button"
                  tabIndex={0}
                  aria-label={`${planet.name} · ${planet.guildName}${isOpen ? " (운영 중)" : ""}`}
                  aria-pressed={isSelected}
                  transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setHoveredTarget(planet.key)}
                  onMouseLeave={() =>
                    setHoveredTarget((prev) => (prev === planet.key ? null : prev))
                  }
                  onClick={() => handlePlanetClick(planet)}
                  onKeyDown={(e) => handleKeyActivate(e, () => handlePlanetClick(planet))}
                >
                  <title>
                    {`${planet.name} · ${planet.guildName} (${isOpen ? "운영 중" : "항로 준비"})`}
                  </title>

                  {/* Brass Targeting Reticle on Hover / Active */}
                  {isHighlighted && (
                    <g pointerEvents="none">
                      <circle
                        r={r + 5.2}
                        fill="rgba(240, 201, 122, 0.14)"
                        stroke="#f4d88c"
                        strokeWidth="1.05"
                        strokeDasharray="2.5 2"
                      />
                      <line x1={0} y1={-(r + 8.2)} x2={0} y2={-(r + 4)} stroke="#f4d88c" strokeWidth="1.15" />
                      <line x1={0} y1={r + 4} x2={0} y2={r + 8.2} stroke="#f4d88c" strokeWidth="1.15" />
                      <line x1={-(r + 8.2)} y1={0} x2={-(r + 4)} y2={0} stroke="#f4d88c" strokeWidth="1.15" />
                      <line x1={r + 4} y1={0} x2={r + 8.2} y2={0} stroke="#f4d88c" strokeWidth="1.15" />
                    </g>
                  )}

                  {/* Back Armillary Ring */}
                  <path
                    d={`M ${-(r + 5)} 0 A ${r + 5} ${(r * 0.34).toFixed(1)} 0 0 1 ${r + 5} 0`}
                    transform={`rotate(${planet.ringTilt})`}
                    fill="none"
                    stroke={planet.palette.ringStroke}
                    strokeOpacity={isHighlighted ? 0.78 : 0.42}
                    strokeWidth="0.9"
                  />

                  {/* Planet Celestial Disc */}
                  <circle
                    r={r}
                    fill={`url(#astrolabe-planet-${planet.key})`}
                    stroke={isHighlighted ? "#f4d88c" : planet.palette.ringStroke}
                    strokeOpacity={isHighlighted ? 0.98 : isOpen ? 0.8 : 0.55}
                    strokeWidth={isHighlighted ? 1.3 : 0.95}
                  />

                  {/* Stylized Continent & Shading */}
                  <g clipPath={`url(#astrolabe-clip-${planet.key})`} pointerEvents="none">
                    <path
                      d={landPath}
                      fill={planet.palette.landFill}
                      fillOpacity="0.86"
                      stroke={planet.palette.landStroke}
                      strokeOpacity="0.6"
                      strokeWidth="0.55"
                    />
                    <circle r={r} fill="url(#astrolabe-sphere-shade)" />
                  </g>

                  {/* Front Armillary Ring */}
                  <path
                    d={`M ${-(r + 5)} 0 A ${r + 5} ${(r * 0.34).toFixed(1)} 0 0 0 ${r + 5} 0`}
                    transform={`rotate(${planet.ringTilt})`}
                    fill="none"
                    stroke={isHighlighted ? "#f4d88c" : planet.palette.ringStroke}
                    strokeOpacity={isHighlighted ? 0.95 : 0.65}
                    strokeWidth="0.95"
                  />

                  {/* Operating Planet Brass Glow Beacon (시큐라, 헥사리스, 불리아, 로지카) */}
                  {isOpen && (
                    <g transform={`translate(${(r * 0.72).toFixed(1)}, ${(-r * 0.72).toFixed(1)})`} pointerEvents="none">
                      <circle r={3.6} fill="#f0c97a" fillOpacity="0.32" />
                      <circle r={1.8} fill="#f4d88c" stroke="#0d1b24" strokeWidth="0.65" />
                    </g>
                  )}

                  {/* Compact Planet Nameplate */}
                  <g transform={`translate(0, ${(r + 9.2).toFixed(1)})`} pointerEvents="none">
                    <rect
                      x={-18.5}
                      y={-5.2}
                      width={37}
                      height={10.4}
                      rx={3}
                      fill="#0d1b24"
                      fillOpacity={isHighlighted ? 0.96 : 0.84}
                      stroke={isHighlighted ? "#f4d88c" : "#c9a252"}
                      strokeOpacity={isHighlighted ? 0.95 : 0.45}
                      strokeWidth="0.7"
                    />
                    <text
                      textAnchor="middle"
                      y={2.4}
                      fill={isHighlighted ? "#f4ebd9" : "#ede2cc"}
                      fontSize="6.6"
                      fontWeight="700"
                    >
                      {planet.shortName}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Focused Celestial Tooltip / Status Bar */}
      <div className="border-t border-[#c9a252]/30 bg-[#09131a]/88 px-2.5 py-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 min-w-0">
            <Compass className="h-3 w-3 text-[#c9a252] shrink-0" />
            <span className="truncate text-[10.5px] font-bold text-[#f4ebd9]">
              {focusedInfo.title}
            </span>
          </div>
          <span
            className={`shrink-0 rounded-full border px-1.5 py-[1px] text-[9px] font-bold ${
              focusedInfo.isOpen
                ? "border-[#2d6a5e]/80 bg-[#2d6a5e]/25 text-[#7ee3ca]"
                : "border-[#c9a252]/40 bg-[#122633]/80 text-[#c9b798]"
            }`}
          >
            {focusedInfo.badge}
          </span>
        </div>
        <p className="mt-0.5 truncate font-mono text-[9.5px] text-[#c9b798]">
          {focusedInfo.sub}
        </p>

        {/* Quick Action Buttons: 성해 지도 / 리카호 출항 */}
        <div className="mt-1.5 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleStarSeaAction}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-[#c9a252]/45 bg-[#122633]/90 px-2 py-1 text-[10px] font-bold text-[#ede2cc] transition hover:border-[#f0c97a] hover:bg-[#193344] hover:text-[#f4ebd9] cursor-pointer"
          >
            <MapIcon className="h-3 w-3 text-[#c9a252]" />
            <span>성해 지도</span>
          </button>
          <button
            type="button"
            onClick={handleVoyageAction}
            className="inline-flex items-center justify-center gap-1 rounded-md border border-[#c9a252]/65 bg-[#c9a252]/18 px-2 py-1 text-[10px] font-bold text-[#f4d88c] transition hover:border-[#f4d88c] hover:bg-[#c9a252]/30 cursor-pointer"
          >
            <Sailboat className="h-3 w-3 text-[#f0c97a]" />
            <span>리카호 출항</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

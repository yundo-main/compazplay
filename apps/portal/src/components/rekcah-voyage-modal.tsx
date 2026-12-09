"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  Compass,
  FastForward,
  RotateCcw,
  Ship,
  Sparkles,
  X,
} from "lucide-react";
import {
  getVoyageScenes,
  getVoyageTarget,
  loadFirstVoyageDone,
  markFirstVoyageDone,
  VOYAGE_PLANET_TARGETS,
  type VoyagePlanetKey,
  type VoyagePlanetTarget,
  type VoyageSceneId,
} from "@/lib/voyage";

export interface RekcahVoyageModalProps {
  open: boolean;
  onClose: () => void;
  initialPlanetKey?: VoyagePlanetKey | null;
  forceFullIntro?: boolean;
}

function VoyageSceneVisual({
  sceneId,
  selectedPlanet,
  onSelectPlanet,
}: {
  sceneId: VoyageSceneId;
  selectedPlanet: VoyagePlanetTarget;
  onSelectPlanet: (key: VoyagePlanetKey) => void;
}) {
  if (sceneId === "expedition-complete") {
    return (
      <div className="relative flex h-[210px] sm:h-[235px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#d4a657]/35 bg-gradient-to-b from-[#0d1920] via-[#13252f] to-[#1a140e]">
        <svg
          viewBox="0 0 420 200"
          className="h-full w-full max-w-[420px]"
          role="img"
          aria-label="지구 탐사 완주 황동 나침반 인장"
        >
          <defs>
            <radialGradient id="voyage-seal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#f0c97a" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0d1920" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="210" cy="100" r="88" fill="url(#voyage-seal-glow)" />
          {/* Subtle starfield */}
          {[
            [42, 34],
            [92, 52],
            [140, 26],
            [290, 30],
            [348, 48],
            [372, 134],
            [68, 154],
            [122, 168],
            [316, 164],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={idx % 2 === 0 ? 1.6 : 1.1}
              fill="#f0c97a"
              opacity={0.7}
            />
          ))}
          {/* Antique brass astrolabe medallion */}
          <circle
            cx="210"
            cy="100"
            r="68"
            fill="#15100c"
            stroke="#d4a657"
            strokeWidth="2.5"
          />
          <circle
            cx="210"
            cy="100"
            r="58"
            fill="none"
            stroke="#d4a657"
            strokeWidth="1"
            strokeDasharray="4 4"
            opacity="0.7"
          />
          <circle
            cx="210"
            cy="100"
            r="44"
            fill="none"
            stroke="#7ee3ca"
            strokeWidth="1.2"
            opacity="0.65"
          />
          {/* Compass rose */}
          <polygon
            points="210,44 218,92 210,100 202,92"
            fill="#f0c97a"
          />
          <polygon
            points="210,156 218,108 210,100 202,108"
            fill="#9a6b2f"
          />
          <polygon
            points="154,100 202,92 210,100 202,108"
            fill="#c99a4a"
          />
          <polygon
            points="266,100 218,92 210,100 218,108"
            fill="#c99a4a"
          />
          <circle cx="210" cy="100" r="8" fill="#15100c" stroke="#f0c97a" strokeWidth="2.5" />
          <text
            x="210"
            y="186"
            textAnchor="middle"
            fill="#f0c97a"
            fontSize="11"
            fontWeight="700"
            letterSpacing="2"
          >
            EARTH EXPEDITION · TRAVELER RANK
          </text>
        </svg>
      </div>
    );
  }

  if (sceneId === "boarding") {
    return (
      <div className="relative flex min-h-[215px] sm:min-h-[235px] w-full flex-col items-center justify-between overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-b from-[#0d1c24] via-[#132833] to-[#1c140d] px-4 py-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 28% 48%, rgba(126,227,202,0.14), transparent 44%), radial-gradient(circle at 72% 48%, rgba(240,201,122,0.16), transparent 44%)",
          }}
        />
        <div className="relative z-10 grid w-full max-w-lg grid-cols-2 gap-3 sm:gap-5">
          {/* Pingu (South Pole Emperor Penguin) */}
          <div className="flex flex-col items-center rounded-xl border border-[#7ee3ca]/40 bg-[#0e2027]/80 px-3 py-2.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
            <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-full bg-[#7ee3ca]/15 blur-md"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/mascots/mascot-pingu.png"
                alt="남극 Ping9 기지 마스코트 핑구"
                className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
              />
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/45 bg-[#12332f]/80 px-2 py-0.5 font-mono text-[10px] font-bold text-[#7ee3ca]">
              남극 Ping9 기지
            </div>
            <div className="mt-1 font-display text-sm font-bold text-[#f5efe3]">
              핑구 <span className="text-[11px] font-normal text-[#c9b48c]">· 꼬마 황제펭귄</span>
            </div>
          </div>

          {/* Pully (North Pole Polar Bear) */}
          <div className="flex flex-col items-center rounded-xl border border-[#d4a657]/45 bg-[#1c1610]/80 px-3 py-2.5 text-center shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
            <div className="relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-2 rounded-full bg-[#f0c97a]/15 blur-md"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/mascots/mascot-pully.png"
                alt="북극 Git 보관소 마스코트 풀리"
                className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
              />
            </div>
            <div className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-[#d4a657]/50 bg-[#2b1f12]/85 px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
              북극 Git 보관소
            </div>
            <div className="mt-1 font-display text-sm font-bold text-[#f5efe3]">
              풀리 <span className="text-[11px] font-normal text-[#c9b48c]">· 꼬마 북극곰</span>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-3 rounded-full border border-[#d4a657]/35 bg-[#14100c]/85 px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-[#f0c97a]">
          리카호 (REKCAH) 갑판 · 남극 핑구 &amp; 북극 풀리 승선 완료
        </div>
      </div>
    );
  }

  if (sceneId === "departure") {
    return (
      <div className="relative flex h-[210px] sm:h-[235px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#d4a657]/35 bg-gradient-to-b from-[#17232c] via-[#2b241c] to-[#12262e]">
        <svg
          viewBox="0 0 420 200"
          className="h-full w-full max-w-[420px]"
          role="img"
          aria-label="여명 출항 부두에서 돛을 올리는 리카호"
        >
          <defs>
            <linearGradient id="dawn-sky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#12222c" />
              <stop offset="55%" stopColor="#423222" />
              <stop offset="100%" stopColor="#8b5e24" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="420" height="140" fill="url(#dawn-sky)" />
          {/* Dawn Sun */}
          <circle cx="326" cy="116" r="30" fill="#f0c97a" opacity="0.32" />
          <circle cx="326" cy="116" r="18" fill="#f0c97a" opacity="0.72" />
          {/* Distant Stone Warp Gate Ring on Horizon */}
          <circle
            cx="326"
            cy="128"
            r="40"
            fill="none"
            stroke="#c2ae8c"
            strokeWidth="5"
            strokeDasharray="8 4"
            opacity="0.7"
          />
          {/* Binaria Ocean */}
          <rect x="0" y="138" width="420" height="62" fill="#102930" />
          <path
            d="M 0 144 Q 70 138 140 144 T 280 144 T 420 144"
            stroke="#f0c97a"
            strokeWidth="1.4"
            fill="none"
            opacity="0.45"
          />
          {/* Stone Pier on Left */}
          <rect x="0" y="128" width="84" height="18" fill="#3a2e23" stroke="#8b7355" strokeWidth="1.2" />
          {/* Rekcah Sailing Ship with Raised Sails */}
          <g transform="translate(116, 46)">
            <rect x="64" y="6" width="5" height="86" fill="#6b4626" />
            {/* Main billowing sail */}
            <path
              d="M 69 14 Q 112 42 106 78 L 69 78 Z"
              fill="#f5efe3"
              stroke="#d4a657"
              strokeWidth="1.8"
            />
            <path
              d="M 64 22 Q 36 46 40 76 L 64 76 Z"
              fill="#e6dac3"
              stroke="#c2ae8c"
              strokeWidth="1.4"
            />
            {/* Brass Compass Emblem on Sail */}
            <circle cx="86" cy="50" r="8" fill="none" stroke="#9a6b2f" strokeWidth="1.5" />
            <polygon points="86,43 88,50 86,57 84,50" fill="#9a6b2f" />
            {/* Hull */}
            <path
              d="M 24 84 L 122 84 L 106 102 L 38 102 Z"
              fill="#54361d"
              stroke="#f0c97a"
              strokeWidth="1.8"
            />
          </g>
          <text
            x="210"
            y="186"
            textAnchor="middle"
            fill="#f0c97a"
            fontSize="11"
            fontWeight="700"
          >
            여명 출항 부두 → 비나리아 대양 워프게이트
          </text>
        </svg>
      </div>
    );
  }

  if (sceneId === "constellation") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr] gap-3 rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#0c1820] via-[#11212b] to-[#17120d] p-3">
        {/* Interactive Brass Astrolabe Dial */}
        <div className="flex flex-col items-center justify-center rounded-lg border border-[#d4a657]/30 bg-[#0b1318]/80 p-2">
          <svg
            viewBox="0 0 200 200"
            className="h-[180px] w-[180px]"
            role="img"
            aria-label={`${selectedPlanet.planetName} 별자리 아스트롤라베`}
          >
            {/* Outer Brass Rings */}
            <circle cx="100" cy="100" r="88" fill="#0d1820" stroke="#d4a657" strokeWidth="2.5" />
            <circle
              cx="100"
              cy="100"
              r="74"
              fill="none"
              stroke="#d4a657"
              strokeWidth="1"
              strokeDasharray="3 4"
              opacity="0.7"
            />
            <circle cx="100" cy="100" r="56" fill="none" stroke="#48a894" strokeWidth="1" opacity="0.45" />
            {/* Rotating Astrolabe Pointer */}
            <g transform={`rotate(${selectedPlanet.angleDeg} 100 100)`}>
              <line
                x1="100"
                y1="100"
                x2="100"
                y2="20"
                stroke="#f0c97a"
                strokeWidth="2"
                strokeDasharray="4 2"
              />
              <polygon points="100,12 105,23 95,23" fill="#f0c97a" />
            </g>
            {/* Constellation lines inside inner dial */}
            <polyline
              points={selectedPlanet.stars
                .map((st) => `${50 + st.x},${50 + st.y}`)
                .join(" ")}
              fill="none"
              stroke={selectedPlanet.accentColor}
              strokeWidth="1.6"
              opacity="0.85"
            />
            {selectedPlanet.stars.map((st, idx) => (
              <circle
                key={idx}
                cx={50 + st.x}
                cy={50 + st.y}
                r={idx === 0 ? 3.5 : 2.6}
                fill="#fff4d4"
                stroke={selectedPlanet.accentColor}
                strokeWidth="1.2"
              />
            ))}
            {/* 6 Planet Constellation Nodes on Outer Ring */}
            {VOYAGE_PLANET_TARGETS.map((planet) => {
              const rad = ((planet.angleDeg - 90) * Math.PI) / 180;
              const cx = 100 + Math.cos(rad) * 74;
              const cy = 100 + Math.sin(rad) * 74;
              const isSelected = planet.key === selectedPlanet.key;
              return (
                <g
                  key={planet.key}
                  onClick={() => onSelectPlanet(planet.key)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 8 : 5.5}
                    fill={isSelected ? "#f0c97a" : "#1c1712"}
                    stroke={isSelected ? "#fff8e6" : "#d4a657"}
                    strokeWidth={isSelected ? 2 : 1.4}
                  />
                </g>
              );
            })}
            <circle cx="100" cy="100" r="4" fill="#f0c97a" />
          </svg>
          <div className="mt-1 text-center">
            <div className="text-[11px] font-mono text-[#7ee3ca]">
              {selectedPlanet.constellationName}
            </div>
            <div className="text-xs font-display font-bold text-[#f0c97a]">
              {selectedPlanet.planetName} 정렬됨
            </div>
          </div>
        </div>

        {/* 6 Guild Planet Selection Grid */}
        <div className="flex flex-col justify-between gap-2">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {VOYAGE_PLANET_TARGETS.map((planet) => {
              const active = planet.key === selectedPlanet.key;
              return (
                <button
                  key={planet.key}
                  type="button"
                  onClick={() => onSelectPlanet(planet.key)}
                  className={`rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                    active
                      ? "border-[#f0c97a] bg-[#8b5e24]/35 shadow-[0_0_16px_rgba(240,201,122,0.2)]"
                      : "border-[#d4a657]/25 bg-[#15100c]/80 hover:border-[#d4a657]/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold text-[#f5efe3]">
                      {planet.planetName}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: planet.accentColor }}
                    />
                  </div>
                  <div className="mt-0.5 text-[10px] font-semibold text-[#7ee3ca]">
                    {planet.guildName} · {planet.guildMaster}
                  </div>
                  <div className="mt-0.5 truncate text-[10px] text-[#b8a58b]">
                    {planet.constellationName}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[#48a894]/40 bg-[#122629]/75 px-3 py-2 text-[11px] text-[#dffaf3]">
            <span className="font-bold text-[#f0c97a]">
              {selectedPlanet.planetName} ({selectedPlanet.guildName})
            </span>{" "}
            — 관리 대륙: {selectedPlanet.continents.join(" · ")}
          </div>
        </div>
      </div>
    );
  }

  if (sceneId === "warp-gate") {
    return (
      <div className="relative flex h-[210px] sm:h-[235px] w-full items-center justify-center overflow-hidden rounded-xl border border-[#f0c97a]/55 bg-gradient-to-b from-[#08131a] via-[#112430] to-[#1a140d]">
        <svg
          viewBox="0 0 420 200"
          className="h-full w-full max-w-[420px]"
          role="img"
          aria-label="고대 석조 워프게이트를 통과해 별바다로 항해하는 리카호"
        >
          <defs>
            <radialGradient id="warpgate-starlight" cx="50%" cy="52%" r="48%">
              <stop offset="0%" stopColor="#fff3cf" stopOpacity="0.48" />
              <stop offset="48%" stopColor="#7ee3ca" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#08131a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="210" cy="108" r="88" fill="url(#warpgate-starlight)" />
          {/* Star sea trails */}
          {[
            [30, 38, 86, 56],
            [42, 74, 98, 82],
            [390, 36, 334, 54],
            [378, 78, 324, 86],
            [62, 22, 118, 42],
            [358, 22, 302, 42],
          ].map(([x1, y1, x2, y2], idx) => (
            <line
              key={idx}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#f0c97a"
              strokeWidth="1.2"
              opacity="0.65"
              strokeLinecap="round"
            />
          ))}
          {/* Ancient Carved Stone Warp Gate Ring (Half-Submerged) */}
          <path
            d="M 118 158 A 92 92 0 1 1 302 158"
            fill="none"
            stroke="#8b7a62"
            strokeWidth="16"
            strokeLinecap="round"
          />
          <path
            d="M 118 158 A 92 92 0 1 1 302 158"
            fill="none"
            stroke="#f0c97a"
            strokeWidth="3.5"
            strokeDasharray="10 8"
          />
          {/* Sea turning into Star Sea */}
          <path
            d="M 0 154 Q 105 146 210 154 T 420 154 L 420 200 L 0 200 Z"
            fill="#0e222b"
          />
          {/* Rekcah passing through the gate with starlit sails */}
          <g transform="translate(158, 72)">
            <rect x="50" y="6" width="4.5" height="66" fill="#6b4626" />
            <path
              d="M 54 12 Q 86 34 80 62 L 54 62 Z"
              fill="#fff7e2"
              stroke="#f0c97a"
              strokeWidth="1.8"
            />
            <path
              d="M 50 18 Q 26 36 30 60 L 50 60 Z"
              fill="#f0e4c6"
              stroke="#d4a657"
              strokeWidth="1.4"
            />
            <path
              d="M 18 68 L 90 68 L 78 82 L 30 82 Z"
              fill="#4d321c"
              stroke="#f0c97a"
              strokeWidth="1.6"
            />
            {/* Pingu at the bow & Pully near the mast */}
            <circle cx="80" cy="63" r="4" fill="#1d2a33" stroke="#7ee3ca" strokeWidth="1.3" />
            <circle cx="42" cy="63" r="4.5" fill="#f5efe3" stroke="#d96b59" strokeWidth="1.3" />
          </g>
          <text
            x="210"
            y="186"
            textAnchor="middle"
            fill="#f0c97a"
            fontSize="11"
            fontWeight="700"
          >
            고대 워프게이트 통과 → {selectedPlanet.planetName} ({selectedPlanet.constellationName})
          </text>
        </svg>
      </div>
    );
  }

  // arrival
  return (
    <div className="relative overflow-hidden rounded-xl border border-[#7ee3ca]/50 bg-gradient-to-br from-[#0e1f26] via-[#152830] to-[#1d150e] p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#7ee3ca]/50 bg-[#153932]/70 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#7ee3ca]">
            <Anchor className="h-3 w-3" />
            <span>{selectedPlanet.englishName.toUpperCase()} HARBOR · 정박 완료</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f0c97a]">
            {selectedPlanet.planetName} · {selectedPlanet.guildName}
          </h3>
          <p className="text-xs text-[#cbbba4]">
            길드장 <strong className="text-[#f5efe3]">{selectedPlanet.guildMaster}</strong> ({selectedPlanet.guildMasterTitle})
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {selectedPlanet.continents.map((continent) => (
            <span
              key={continent}
              className="rounded-lg border border-[#d4a657]/40 bg-[#1a130d]/85 px-2.5 py-1 text-[11px] font-semibold text-[#f5efe3]"
            >
              {continent}
            </span>
          ))}
        </div>
      </div>

      <blockquote className="mt-3 rounded-lg border-l-4 border-[#f0c97a] bg-[#120d09]/80 px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed text-[#f5efe3]">
        “{selectedPlanet.welcomeQuote}”
      </blockquote>

      {/* Planet Mascot Welcoming Partner Card */}
      <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-[#d4a657]/40 bg-[#14100c]/88 p-3 shadow-[0_8px_20px_rgba(0,0,0,0.35)]">
        <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-xl border border-[#d4a657]/35 bg-gradient-to-b from-[#16272f] to-[#1a130d] p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPlanet.mascot.image}
            alt={`${selectedPlanet.planetName} 마스코트 ${selectedPlanet.mascot.name}`}
            className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#2a1f13] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
              <Sparkles className="h-2.5 w-2.5" />
              리카호 마중 파트너
            </span>
            <span className="font-display text-sm font-bold text-[#f5efe3]">
              {selectedPlanet.mascot.name}
            </span>
            <span className="text-[11px] text-[#cbbba4]">
              · {selectedPlanet.mascot.species}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#dffaf3]">
            “{selectedPlanet.mascot.greeting}”
          </p>
        </div>
      </div>
    </div>
  );
}

export function RekcahVoyageModal({
  open,
  onClose,
  initialPlanetKey = null,
  forceFullIntro = false,
}: RekcahVoyageModalProps) {
  const [hasCompletedFirst, setHasCompletedFirst] = useState(false);
  const [replayFullIntro, setReplayFullIntro] = useState(forceFullIntro);
  const [sceneIndex, setSceneIndex] = useState(0);
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<VoyagePlanetKey>(
    getVoyageTarget(initialPlanetKey)?.key ?? "secura",
  );

  useEffect(() => {
    if (!open) return;
    const done = loadFirstVoyageDone();
    setHasCompletedFirst(done);
    setReplayFullIntro(forceFullIntro || !done);
    setSceneIndex(0);
    const initialTarget = getVoyageTarget(initialPlanetKey);
    if (initialTarget) {
      setSelectedPlanetKey(initialTarget.key);
    }
  }, [open, initialPlanetKey, forceFullIntro]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  const scenes = useMemo(
    () => getVoyageScenes(!replayFullIntro),
    [replayFullIntro],
  );

  const safeIndex = Math.min(sceneIndex, scenes.length - 1);
  const currentScene = scenes[safeIndex] ?? scenes[0]!;
  const selectedPlanet =
    getVoyageTarget(selectedPlanetKey) ?? VOYAGE_PLANET_TARGETS[0]!;
  const isFirstScene = safeIndex === 0;
  const isLastScene = safeIndex === scenes.length - 1;

  useEffect(() => {
    if (open && currentScene.id === "arrival") {
      markFirstVoyageDone();
      setHasCompletedFirst(true);
    }
  }, [open, currentScene.id]);

  if (!open) return null;

  function handleNext() {
    if (!isLastScene) {
      setSceneIndex((idx) => Math.min(idx + 1, scenes.length - 1));
    }
  }

  function handlePrev() {
    if (!isFirstScene) {
      setSceneIndex((idx) => Math.max(idx - 1, 0));
    }
  }

  function handleSkip() {
    const constellationIdx = scenes.findIndex((s) => s.id === "constellation");
    if (constellationIdx !== -1 && safeIndex < constellationIdx) {
      setSceneIndex(constellationIdx);
      return;
    }
    setSceneIndex(scenes.length - 1);
  }

  function handleToggleIntroMode() {
    const nextReplayFull = !replayFullIntro;
    setReplayFullIntro(nextReplayFull);
    setSceneIndex(0);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070d11]/85 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="리카호 별바다 항해 — 워프게이트 출항"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#d4a657]/75 bg-gradient-to-b from-[#131d24] via-[#15120e] to-[#120d09] text-[#f5efe3] shadow-[0_24px_64px_rgba(0,0,0,0.78)]">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/35 bg-[#0e151a]/90 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#f0c97a]/70 bg-[#281d11] text-[#f0c97a]">
              <Ship className="h-4 w-4" />
            </span>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#7ee3ca]">
                REKCAH · PROTOCOLA STAR SEA VOYAGE
              </div>
              <h2 className="font-display text-sm sm:text-base font-bold text-[#f0c97a]">
                리카호 별바다 항해 ({replayFullIntro ? "첫 출항 6장면" : "빠른 출항 3장면"})
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {hasCompletedFirst && (
              <button
                type="button"
                onClick={handleToggleIntroMode}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/40 bg-[#1e1712] px-2.5 py-1 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#fff4d4] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 text-[#f0c97a]" />
                <span>{replayFullIntro ? "빠른 출항 (3장면)" : "첫 출항 다시 보기"}</span>
              </button>
            )}
            {!isLastScene && (
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/30 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-[#b8a58b] transition hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
              >
                <FastForward className="h-3 w-3" />
                <span>건너뛰기</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="항해 창 닫기"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] hover:border-[#f0c97a] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scene Step Progress Dots */}
        <div className="flex items-center gap-1.5 border-b border-[#d4a657]/20 bg-[#0d1216]/70 px-4 py-2 overflow-x-auto">
          {scenes.map((scene, idx) => {
            const active = idx === safeIndex;
            const passed = idx < safeIndex;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => setSceneIndex(idx)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "border-[#f0c97a] bg-[#8b5e24]/45 text-[#fff4d4]"
                    : passed
                      ? "border-[#48a894]/50 bg-[#153932]/50 text-[#7ee3ca]"
                      : "border-[#d4a657]/20 bg-white/[0.03] text-[#b8a58b] hover:border-[#d4a657]/55"
                }`}
              >
                <span>{scene.title}</span>
              </button>
            );
          })}
        </div>

        {/* Main Scene Body */}
        <div className="space-y-3.5 p-4 sm:p-5">
          <VoyageSceneVisual
            sceneId={currentScene.id}
            selectedPlanet={selectedPlanet}
            onSelectPlanet={setSelectedPlanetKey}
          />

          {/* Narration & Speaker Card */}
          <div className="rounded-xl border border-[#d4a657]/35 bg-[#19130e]/90 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded border-l-2 border-[#f0c97a] bg-[#9a6b2f]/30 px-2 py-0.5 font-display text-xs font-bold text-[#f0c97a]">
                  {currentScene.id === "arrival"
                    ? selectedPlanet.guildMaster
                    : currentScene.speaker}
                </span>
                <span className="text-[11px] text-[#b8a58b]">
                  {currentScene.id === "arrival"
                    ? selectedPlanet.guildMasterTitle
                    : currentScene.speakerRole}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/30 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                <Compass className="h-3 w-3" />
                <span>{currentScene.badge}</span>
              </span>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-[#e6dac3]">
              {currentScene.description}
            </p>

            {currentScene.companionLine && (
              <div className="rounded-lg border border-[#7ee3ca]/35 bg-[#122a2a]/65 px-3 py-1.5 text-[11.5px] font-semibold text-[#d7fff5]">
                {currentScene.companionLine}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/30 bg-[#0e1318]/90 px-4 py-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirstScene}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1b1510] px-3 py-1.5 text-xs font-bold text-[#e6dac3] transition hover:border-[#f0c97a] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>이전</span>
          </button>

          <div className="flex items-center gap-2">
            {!isLastScene ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-4 py-1.5 text-xs font-bold text-[#fffaf0] shadow-lg transition hover:brightness-110 cursor-pointer"
              >
                <span>
                  {currentScene.id === "constellation"
                    ? `${selectedPlanet.planetName} 워프게이트로 항해`
                    : "다음"}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link
                href={selectedPlanet.arrivalUrl}
                onClick={() => {
                  markFirstVoyageDone();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-4 py-1.5 text-xs font-bold text-[#fffaf0] shadow-lg transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{selectedPlanet.planetName} 항구 상륙하기</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

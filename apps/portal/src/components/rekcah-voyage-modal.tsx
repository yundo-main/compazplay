"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Compass,
  FastForward,
  Footprints,
  Lock,
  RotateCcw,
  Ship,
  Sparkles,
  X,
} from "lucide-react";
import {
  loadNearfieldState,
  NEARFIELD_SPOTS,
} from "@/lib/nearfield-expedition";
import {
  computeRekcahCrew,
  fetchRekcahCrewState,
  getVoyageScenes,
  getVoyageTarget,
  loadFirstVoyageDone,
  loadLocalRekcahCrewState,
  markFirstVoyageDone,
  VOYAGE_PLANET_TARGETS,
  type RekcahCrewMemberStatus,
  type RekcahCrewSummary,
  type VoyagePlanetKey,
  type VoyagePlanetTarget,
  type VoyageSceneId,
} from "@/lib/voyage";
import { WarpGateCanvas } from "./warp-gate-canvas";
import {
  playCompassClick,
  playVoyageHorn,
  playWarpWhoosh,
} from "@/lib/audio/compaz-sfx";

export interface RekcahVoyageModalProps {
  open: boolean;
  onClose: () => void;
  initialPlanetKey?: VoyagePlanetKey | null;
  forceFullIntro?: boolean;
}

const VOYAGE_BACKGROUNDS = {
  dawnPier: "/images/voyage/voyage-dawn-pier.jpg",
  starSeaAtlas: "/images/star-sea-atlas-bg.webp",
  warpGate: "/images/voyage/voyage-warp-gate.jpg",
  harborArrival: "/images/voyage/voyage-harbor-arrival.jpg",
} as const;

const CORNER_BRACKET_POSITIONS = [
  "top-1.5 left-1.5 sm:top-2.5 sm:left-2.5",
  "top-1.5 right-1.5 sm:top-2.5 sm:right-2.5 -scale-x-100",
  "bottom-1.5 left-1.5 sm:bottom-2.5 sm:left-2.5 -scale-y-100",
  "bottom-1.5 right-1.5 sm:bottom-2.5 sm:right-2.5 -scale-x-100 -scale-y-100",
] as const;

function VoyageStageFrame({
  backgroundSrc,
  sceneKey,
  heightClass = "h-[260px] sm:h-[310px]",
  canvasOverlay,
  children,
}: {
  backgroundSrc: string;
  sceneKey: string;
  heightClass?: string;
  canvasOverlay?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-[#d4a657]/55 bg-[#0d1b24] shadow-[0_14px_36px_rgba(0,0,0,0.58)] ${heightClass}`}
    >
      {/* Painterly 16:9 Cinematic Background with Ken Burns */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={`${sceneKey}-${backgroundSrc}`}
        src={backgroundSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="voyage-kenburns pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
      />

      {/* Optional 60fps HTML5 Canvas Overlay (Between Painterly Backdrop and Scrim/Foreground) */}
      {canvasOverlay && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
        >
          {canvasOverlay}
        </div>
      )}

      {/* Dark Espresso Gradient Scrim for High Contrast Readability */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-t from-[#17100a]/88 via-[#17100a]/30 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] bg-gradient-to-b from-[#17100a]/60 via-transparent to-transparent"
      />

      {/* Antique 1px Inner Brass Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 sm:inset-2.5 z-10 rounded-lg border border-[#c9a252]/38 shadow-[inset_0_0_24px_rgba(13,27,36,0.45)]"
      />

      {/* Four Ornate Antique Brass Corner Brackets (Unified with 2D Star Sea Atlas) */}
      {CORNER_BRACKET_POSITIONS.map((posClass, idx) => (
        <svg
          key={idx}
          aria-hidden="true"
          viewBox="0 0 36 36"
          className={`pointer-events-none absolute z-20 h-6 w-6 sm:h-7 sm:w-7 ${posClass}`}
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

      {/* Foreground Scene Content */}
      <div className="relative z-10 flex h-full w-full flex-col justify-between p-4 sm:p-5">
        {children}
      </div>
    </div>
  );
}

function RekcahSailingShipStage({
  crew,
  mode,
  accentColor = "#f0c97a",
}: {
  crew: RekcahCrewSummary;
  mode: "departure" | "warp";
  accentColor?: string;
}) {
  // Ensure Pingu & Pully stand aboard Rekcah even in guest preview
  const effectiveBoarded: readonly RekcahCrewMemberStatus[] =
    crew.boardedCrew.length > 0
      ? crew.boardedCrew
      : crew.roster.filter((m) => m.unlockSource === "earth");

  const crewCount = effectiveBoarded.length;
  const passengerSizeClass =
    crewCount <= 2
      ? "h-[64px] w-[64px] sm:h-[78px] sm:w-[78px]"
      : crewCount <= 5
        ? "h-[52px] w-[52px] sm:h-[64px] sm:w-[64px]"
        : "h-[42px] w-[42px] sm:h-[52px] sm:w-[52px]";
  const passengerGapClass =
    crewCount <= 2
      ? "gap-0.5 sm:gap-1.5"
      : crewCount <= 5
        ? "-space-x-2 sm:-space-x-1.5"
        : "-space-x-3 sm:-space-x-2.5";

  const isWarp = mode === "warp";
  const crewNamesLabel = effectiveBoarded.map((m) => m.name).join(", ");

  return (
    <div className="flex w-full flex-col items-center">
      {crew.isFullCrew && (
        <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/80 bg-[#1e150c]/90 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-[#f0c97a] shadow-[0_0_16px_rgba(240,201,122,0.32)]">
          <Award className="h-3 w-3 text-[#f0c97a]" />
          <span>완전 선단 · 8/8 리카호 동승</span>
        </div>
      )}

      {/* Unified Painterly Sailing Vessel Assembly (Ship + Animal Crew + Front Stern Railing roll as one rigid body) */}
      <div
        className={`relative mx-auto aspect-square h-[206px] w-[206px] sm:h-[252px] sm:w-[252px] select-none ${
          isWarp ? "voyage-ship-warp-glide" : "voyage-ship-glide"
        }`}
        role="img"
        aria-label={`리카호 목조 범선에 탑승한 동승자 (${crewNamesLabel})가 ${
          isWarp ? "고대 워프게이트로 항해하는 장면" : "여명 부두에서 출항하는 장면"
        }`}
      >
        {/* Layer 1: Waterline Contact Shadow & Golden Reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[3%] left-1/2 z-[1] h-6 w-[86%] -translate-x-1/2 rounded-full blur-sm"
          style={{
            background: isWarp
              ? `radial-gradient(ellipse at center, ${accentColor}58 0%, rgba(13,27,36,0.74) 58%, transparent 84%)`
              : "radial-gradient(ellipse at center, rgba(13,27,36,0.82) 0%, rgba(201,162,82,0.22) 62%, transparent 86%)",
          }}
        />

        {/* Layer 2 (Back): Watercolor & Oil Painterly Rekcah Ship (Mast, Compass Sail, Open Stern Deck) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/voyage/rekcah-ship-painterly.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className={`pointer-events-none absolute inset-0 z-[2] h-full w-full object-contain ${
            isWarp
              ? "drop-shadow-[0_0_18px_rgba(240,201,122,0.42)]"
              : "drop-shadow-[0_10px_16px_rgba(13,27,36,0.7)]"
          }`}
        />

        {/* Layer 3 (Middle): Boarded Animal Passengers Standing Inside the Oak Stern Deck */}
        <div
          className={`pointer-events-auto absolute inset-x-[17%] bottom-[25.5%] z-[3] flex items-end justify-center ${passengerGapClass}`}
        >
          {effectiveBoarded.map((member, idx) => (
            <div
              key={member.id}
              title={`${member.name} (${member.planetName}) · 리카호 동승 중`}
              style={{
                transform: `translateY(${idx % 2 === 0 ? "0px" : "2px"})`,
              }}
              className={`relative flex shrink-0 items-end justify-center ${passengerSizeClass}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={member.image}
                alt={`${member.planetName} 마스코트 ${member.name} (리카호 동승)`}
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(12,8,5,0.88)]"
              />
            </div>
          ))}
        </div>

        {/* Layer 4 (Front): Pre-sliced Painterly Stern Railing & Hull Overlay (natural occlusion over crew feet) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/voyage/rekcah-ship-rail-front.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="pointer-events-none absolute inset-0 z-[4] h-full w-full object-contain"
        />

        {/* Layer 5: Subtle Golden Waterline Wake Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[4%] left-1/2 z-[5] h-2 w-[66%] -translate-x-1/2 rounded-full blur-[2px]"
          style={{
            background: isWarp
              ? "linear-gradient(90deg, transparent 0%, rgba(244,235,217,0.55) 28%, rgba(240,201,122,0.72) 50%, rgba(244,235,217,0.55) 72%, transparent 100%)"
              : "linear-gradient(90deg, transparent 0%, rgba(244,235,217,0.34) 30%, rgba(201,162,82,0.45) 50%, rgba(244,235,217,0.34) 70%, transparent 100%)",
          }}
        />
      </div>
    </div>
  );
}

function RekcahDeckCrewLayer({
  crew,
  variant = "deck",
}: {
  crew: RekcahCrewSummary;
  variant?: "boarding" | "deck" | "warp";
}) {
  // Ensure Pingu & Pully stand on deck during boarding/voyage even in guest preview
  const effectiveBoarded: readonly RekcahCrewMemberStatus[] =
    crew.boardedCrew.length > 0
      ? crew.boardedCrew
      : crew.roster.filter((m) => m.unlockSource === "earth");

  const effectiveBoardedIds = new Set(effectiveBoarded.map((m) => m.id));
  const waitingSlots = crew.roster.filter(
    (m) => !effectiveBoardedIds.has(m.id),
  );

  const isDense = effectiveBoarded.length >= 6;
  const imgSizeClass =
    variant === "boarding"
      ? isDense
        ? "h-16 w-16 sm:h-20 sm:w-20"
        : "h-20 w-20 sm:h-24 sm:w-24"
      : isDense
        ? "h-14 w-14 sm:h-18 sm:w-18"
        : "h-16 w-16 sm:h-22 sm:w-22";

  return (
    <div className="flex w-full flex-col items-center gap-2">
      {/* Full Fleet 8/8 Brass Emblem */}
      {crew.isFullCrew && (
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/80 bg-[#1e150c]/90 px-3 py-0.5 font-mono text-[10.5px] font-bold tracking-wide text-[#f0c97a] shadow-[0_0_18px_rgba(240,201,122,0.35)]">
          <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
          <span>완전 선단 · 8/8 동행</span>
        </div>
      )}

      {/* Living Wooden Deck Crew Row */}
      <div
        className="flex w-full items-end justify-center gap-1.5 sm:gap-2.5 overflow-x-auto px-2 pb-0.5"
        aria-label={`리카호 갑판 승선 동물 ${crew.boardedCount}/${crew.totalCount}`}
      >
        {/* Boarded Mascots with Gentle Wave-Bobbing Motion */}
        {effectiveBoarded.map((member, idx) => (
          <div
            key={member.id}
            style={{ animationDelay: `${idx * 180}ms` }}
            title={`${member.name} (${member.planetName}) · 승선 중`}
            className="voyage-deck-bob flex shrink-0 flex-col items-center"
          >
            <div className={`relative flex items-end justify-center ${imgSizeClass}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={member.image}
                alt={`${member.planetName} 마스코트 ${member.name}`}
                className="h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(12,8,5,0.85)]"
              />
            </div>
            <span className="mt-0.5 rounded-full border border-[#d4a657]/55 bg-[#17100a]/88 px-2 py-0.5 font-display text-[10px] font-bold text-[#f4ebdc] shadow-sm">
              {member.name}
            </span>
          </div>
        ))}

        {/* Unboarded Planet Mascots as Dashed Brass Silhouette Slots */}
        {waitingSlots.length > 0 && (
          <div className="ml-1 flex shrink-0 items-end gap-1.5 border-l border-[#d4a657]/30 pl-2 sm:pl-2.5">
            {waitingSlots.map((member) => (
              <div
                key={member.id}
                title={`${member.name} · ${member.planetName} 마스터 시 승선`}
                className="flex shrink-0 flex-col items-center"
              >
                <div className="relative flex h-11 w-11 sm:h-13 sm:w-13 items-center justify-center rounded-xl border border-dashed border-[#d4a657]/50 bg-[#17100a]/65 p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={member.image}
                    alt={`${member.planetName} 미승선 마스코트 슬롯`}
                    className="h-full w-full object-contain brightness-0 opacity-38"
                  />
                  <Lock
                    aria-hidden="true"
                    className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-[#17100a] p-0.5 text-[#d4a657]/80"
                  />
                </div>
                <span className="mt-1 font-mono text-[9px] text-[#b09d85]">
                  {member.planetName.replace(" 행성", "")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function VoyageSceneVisual({
  sceneId,
  selectedPlanet,
  onSelectPlanet,
  crew,
  earthCompleted,
  nearfieldDoneCount,
  onPreviewVoyage,
  onCloseModal,
}: {
  sceneId: VoyageSceneId;
  selectedPlanet: VoyagePlanetTarget;
  onSelectPlanet: (key: VoyagePlanetKey) => void;
  crew: RekcahCrewSummary;
  earthCompleted: boolean;
  nearfieldDoneCount: number;
  onPreviewVoyage: () => void;
  onCloseModal: () => void;
}) {
  // Scene 1: Expedition Complete — Dawn Pier + Antique Brass Compass Seal (or Ready Check when Earth is incomplete)
  if (sceneId === "expedition-complete") {
    const totalSpots = NEARFIELD_SPOTS.length;
    const progressPct = Math.min(
      100,
      Math.round((nearfieldDoneCount / Math.max(1, totalSpots)) * 100),
    );
    return (
      <VoyageStageFrame
        backgroundSrc={VOYAGE_BACKGROUNDS.dawnPier}
        sceneKey="expedition-complete"
      >
        {/* Top Stamp */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/60 bg-[#17100a]/85 px-2.5 py-1 font-mono text-[10.5px] font-bold tracking-wider text-[#f0c97a]">
            {earthCompleted ? (
              <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
            ) : (
              <Footprints className="h-3.5 w-3.5 text-[#7ee3ca]" />
            )}
            <span>
              {earthCompleted
                ? "초보 탐험가 증명서 · 여행자 승급"
                : `출항 준비 안내 · 지구 탐사 ${nearfieldDoneCount}/${totalSpots} 완료`}
            </span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#57a998]/55 bg-[#122629]/85 px-2.5 py-1 font-mono text-[10px] font-bold text-[#7ee3ca]">
            <Compass className="h-3 w-3" />
            <span>
              {earthCompleted ? "WARP GATE CLEARANCE" : "READY CHECK · PREVIEW"}
            </span>
          </span>
        </div>

        {/* Center Content: Brass Seal (Completed) vs Expedition Readiness Card (Incomplete) */}
        {earthCompleted ? (
          <div className="relative my-auto flex items-center justify-center">
            <div
              aria-hidden="true"
              className="voyage-brass-pulse pointer-events-none absolute h-36 w-36 sm:h-40 sm:w-40 rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(240,201,122,0.34) 0%, rgba(209,159,84,0.08) 56%, transparent 74%)",
              }}
            />
            <svg
              viewBox="0 0 180 180"
              className="relative z-10 h-32 w-32 sm:h-40 sm:w-40 drop-shadow-[0_10px_24px_rgba(12,8,5,0.85)]"
              role="img"
              aria-label="초보 탐험가 증명서 앤틱 황동 나침반 인장"
            >
              <circle
                cx="90"
                cy="90"
                r="76"
                fill="#15100c"
                fillOpacity="0.82"
                stroke="#d4a657"
                strokeWidth="2.5"
              />
              <circle
                cx="90"
                cy="90"
                r="65"
                fill="none"
                stroke="#f0c97a"
                strokeWidth="1"
                strokeDasharray="4 4"
                opacity="0.78"
              />
              <circle
                cx="90"
                cy="90"
                r="49"
                fill="none"
                stroke="#57a998"
                strokeWidth="1.2"
                opacity="0.7"
              />
              {/* Compass Rose */}
              <polygon points="90,26 98,81 90,90 82,81" fill="#f0c97a" />
              <polygon points="90,154 98,99 90,90 82,99" fill="#9a6b2f" />
              <polygon points="26,90 81,82 90,90 81,98" fill="#d19f54" />
              <polygon points="154,90 99,82 90,90 99,98" fill="#d19f54" />
              <circle
                cx="90"
                cy="90"
                r="8.5"
                fill="#15100c"
                stroke="#f0c97a"
                strokeWidth="2.4"
              />
              <circle cx="90" cy="90" r="3" fill="#f0c97a" />
            </svg>
          </div>
        ) : (
          <div className="relative z-10 my-auto mx-auto w-full max-w-md rounded-xl border border-[#d4a657]/55 bg-[#15100c]/90 p-3.5 sm:p-4 shadow-[0_12px_28px_rgba(0,0,0,0.65)] backdrop-blur-sm">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-display font-bold text-[#f0c97a]">
                지구 탐사 진행률
              </span>
              <span className="font-mono font-bold tabular-nums text-[#7ee3ca]">
                {nearfieldDoneCount} / {totalSpots} 거점 ({progressPct}%)
              </span>
            </div>
            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#d4a657] to-[#7ee3ca] transition-all"
                style={{ width: `${Math.max(progressPct, 4)}%` }}
              />
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-[#e6dac3]">
              아직 지구 탐사 {totalSpots}거점을 모두 마치지 않아 정식 여행자 승급 전 단계입니다.
              지구 탐사를 이어가거나 자유 탐험 미리보기로 항해를 먼저 살펴볼 수 있습니다.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href="/expedition/nearfield"
                onClick={onCloseModal}
                data-qa="ui-voyage-nearfield-cta"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#2d6a5e] to-[#1f4d44] px-3 py-1.5 text-[11.5px] font-bold text-[#fffaf0] shadow transition hover:brightness-110 whitespace-nowrap"
              >
                <Footprints className="h-3.5 w-3.5 text-[#7ee3ca]" />
                <span>지구 탐사 이어하기</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={onPreviewVoyage}
                data-qa="ui-voyage-preview-cta"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/70 bg-[#282019]/95 px-3 py-1.5 text-[11.5px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#3a2a17] cursor-pointer whitespace-nowrap"
              >
                <Ship className="h-3.5 w-3.5" />
                <span>자유 탐험 미리보기 출항</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Bottom Caption */}
        <div className="text-center">
          <div className="font-display text-sm sm:text-base font-bold text-[#f4ebdc] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            {earthCompleted
              ? "지구 탐사 완주 · 고대 워프게이트 출항 허가"
              : "지구 탐사 진행 중 · 자유 탐험 미리보기 출항 가능"}
          </div>
          <div className="font-mono text-[10px] tracking-[0.18em] text-[#f0c97a]/90">
            {earthCompleted
              ? "EARTH EXPEDITION COMPLETE · TRAVELER RANK SEALED"
              : "EARTH EXPEDITION IN PROGRESS · FREE EXPLORATION PREVIEW"}
          </div>
        </div>
      </VoyageStageFrame>
    );
  }

  // Scene 2: Boarding — Dawn Pier + Living Rekcah Deck Crew Layer
  if (sceneId === "boarding") {
    return (
      <VoyageStageFrame
        backgroundSrc={VOYAGE_BACKGROUNDS.dawnPier}
        sceneKey="boarding"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/60 bg-[#17100a]/85 px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#f0c97a]">
            <Ship className="h-3.5 w-3.5 text-[#57a998]" />
            <span>리카호 (REKCAH) 갑판 · 극지 동료 승선</span>
          </span>
          <span className="rounded-full border border-[#57a998]/55 bg-[#122629]/85 px-2.5 py-1 font-mono text-[10px] font-bold tabular-nums text-[#7ee3ca]">
            승선 선원 {crew.boardedCount}/{crew.totalCount}
          </span>
        </div>

        <div className="mt-auto">
          <RekcahDeckCrewLayer crew={crew} variant="boarding" />
        </div>
      </VoyageStageFrame>
    );
  }

  // Scene 3: Departure — Dawn Pier Setting Sail + Rekcah Wooden Sailing Ship with Boarded Crew
  if (sceneId === "departure") {
    return (
      <VoyageStageFrame
        backgroundSrc={VOYAGE_BACKGROUNDS.dawnPier}
        sceneKey="departure"
        canvasOverlay={<WarpGateCanvas mode="departure" />}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/60 bg-[#17100a]/85 px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#f0c97a]">
            <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>여명 출항 부두 → 비나리아 대양 워프게이트</span>
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#17100a]/80 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#f4ebdc]">
            <Anchor className="h-3 w-3 text-[#d4a657]" />
            <span>닻 올림 · 돛 전개</span>
          </span>
        </div>

        <div className="mt-auto">
          <RekcahSailingShipStage crew={crew} mode="departure" />
        </div>
      </VoyageStageFrame>
    );
  }

  // Scene 4: Constellation Alignment — 2D Star Sea Atlas + Rotating Antique Brass Astrolabe Dial
  if (sceneId === "constellation") {
    return (
      <VoyageStageFrame
        backgroundSrc={VOYAGE_BACKGROUNDS.starSeaAtlas}
        sceneKey="constellation"
        heightClass="min-h-[260px] sm:min-h-[310px]"
      >
        <div className="grid h-full grid-cols-1 items-center gap-3 md:grid-cols-[205px_1fr]">
          {/* Rotating Antique Brass Astrolabe Dial Overlay */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#d4a657]/45 bg-[#15100c]/78 px-2.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <svg
              viewBox="0 0 200 200"
              className="h-[168px] w-[168px] sm:h-[180px] sm:w-[180px]"
              role="img"
              aria-label={`${selectedPlanet.planetName} 별자리 아스트롤라베`}
            >
              {/* Outer Brass Rings */}
              <circle
                cx="100"
                cy="100"
                r="88"
                fill="#0d1b24"
                fillOpacity="0.88"
                stroke="#d4a657"
                strokeWidth="2.5"
              />
              <circle
                cx="100"
                cy="100"
                r="74"
                fill="none"
                stroke="#d4a657"
                strokeWidth="1"
                strokeDasharray="3 4"
                opacity="0.72"
              />
              <circle
                cx="100"
                cy="100"
                r="56"
                fill="none"
                stroke="#57a998"
                strokeWidth="1"
                opacity="0.52"
              />
              {/* Smoothly Rotating Brass Pointer Needle */}
              <g
                className="transition-transform duration-700 ease-out"
                style={{
                  transform: `rotate(${selectedPlanet.angleDeg}deg)`,
                  transformOrigin: "100px 100px",
                }}
              >
                <line
                  x1="100"
                  y1="100"
                  x2="100"
                  y2="20"
                  stroke="#f0c97a"
                  strokeWidth="2.2"
                  strokeDasharray="4 2"
                />
                <polygon points="100,11 106,23 94,23" fill="#f0c97a" />
                <circle cx="100" cy="100" r="6" fill="#15100c" stroke="#f0c97a" strokeWidth="1.8" />
              </g>
              {/* Selected Constellation Stars inside Inner Dial */}
              <polyline
                points={selectedPlanet.stars
                  .map((st) => `${50 + st.x},${50 + st.y}`)
                  .join(" ")}
                fill="none"
                stroke={selectedPlanet.accentColor}
                strokeWidth="1.7"
                opacity="0.9"
              />
              {selectedPlanet.stars.map((st, idx) => (
                <circle
                  key={idx}
                  cx={50 + st.x}
                  cy={50 + st.y}
                  r={idx === 0 ? 3.5 : 2.6}
                  fill="#f4ebdc"
                  stroke={selectedPlanet.accentColor}
                  strokeWidth="1.2"
                />
              ))}
              {/* 6 Interactive Planet Constellation Nodes on Outer Ring */}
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
                      fill={isSelected ? "#f0c97a" : "#1e1712"}
                      stroke={isSelected ? "#f4ebdc" : "#d4a657"}
                      strokeWidth={isSelected ? 2 : 1.4}
                    />
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="3.5" fill="#f0c97a" />
            </svg>
            <div className="mt-1 text-center">
              <div className="font-mono text-[10.5px] font-semibold text-[#7ee3ca]">
                {selectedPlanet.constellationName}
              </div>
              <div className="font-display text-xs font-bold text-[#f0c97a]">
                {selectedPlanet.planetName} 정렬됨
              </div>
            </div>
          </div>

          {/* 6 Guild Planet Constellation Selector */}
          <div className="flex flex-col justify-between gap-2.5">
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
                        ? "border-[#f0c97a] bg-[#2a1e11]/92 shadow-[0_0_16px_rgba(240,201,122,0.22)]"
                        : "border-[#d4a657]/35 bg-[#15100c]/84 hover:border-[#f0c97a]/75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-xs font-bold text-[#f4ebdc]">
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
                    <div className="mt-0.5 truncate text-[10px] text-[#b09d85]">
                      {planet.constellationName}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-[#57a998]/45 bg-[#122629]/88 px-3 py-2 text-[11px] text-[#f4ebdc]">
              <span className="font-bold text-[#f0c97a]">
                {selectedPlanet.planetName} ({selectedPlanet.guildName})
              </span>{" "}
              — 관리 대륙: {selectedPlanet.continents.join(" · ")}
            </div>
          </div>
        </div>
      </VoyageStageFrame>
    );
  }

  // Scene 5: Warp Gate Passage — Ancient Stone Gate + Antique Gold Breathing Glow + Crew Passing Through
  if (sceneId === "warp-gate") {
    return (
      <VoyageStageFrame
        backgroundSrc={VOYAGE_BACKGROUNDS.warpGate}
        sceneKey="warp-gate"
        canvasOverlay={
          <WarpGateCanvas
            mode="warp"
            accentColor={selectedPlanet.accentColor}
          />
        }
      >
        {/* Center Antique Gold Breathing Glow (Strictly #f0c97a Antique Gold, Zero Neon) */}
        <div
          aria-hidden="true"
          className="voyage-brass-pulse pointer-events-none absolute left-1/2 top-[44%] h-44 w-44 sm:h-52 sm:w-52 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(240,201,122,0.46) 0%, rgba(209,159,84,0.18) 46%, transparent 72%)",
          }}
        />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/70 bg-[#17100a]/85 px-2.5 py-1 font-mono text-[10.5px] font-bold text-[#f0c97a]">
            <Sparkles className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span>
              고대 워프게이트 통과 → {selectedPlanet.planetName} ({selectedPlanet.constellationName})
            </span>
          </span>
        </div>

        <div className="relative z-10 mt-auto">
          <RekcahSailingShipStage
            crew={crew}
            mode="warp"
            accentColor={selectedPlanet.accentColor}
          />
        </div>
      </VoyageStageFrame>
    );
  }

  // Scene 6: Harbor Arrival — Planet Harbor Backdrop + Guild Master Welcome & Planet Mascot Welcoming Card
  const mascotCrew = crew.roster.find((m) => m.id === selectedPlanet.mascot.id);
  const isBoarded = Boolean(mascotCrew?.boarded);

  return (
    <VoyageStageFrame
      backgroundSrc={VOYAGE_BACKGROUNDS.harborArrival}
      sceneKey={`arrival-${selectedPlanet.key}`}
      heightClass="min-h-[260px] sm:min-h-[310px]"
    >
      {/* Top Harbor Banner & Continents */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#57a998]/60 bg-[#122629]/88 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#7ee3ca]">
            <Anchor className="h-3 w-3" />
            <span>{selectedPlanet.englishName.toUpperCase()} HARBOR · 정박 완료</span>
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#f0c97a] drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            {selectedPlanet.planetName} · {selectedPlanet.guildName}
          </h3>
          <p className="text-xs text-[#f4ebdc]/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]">
            길드장 <strong className="text-[#f0c97a]">{selectedPlanet.guildMaster}</strong> ({selectedPlanet.guildMasterTitle})
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {selectedPlanet.continents.map((continent) => (
            <span
              key={continent}
              className="rounded-lg border border-[#d4a657]/50 bg-[#17100a]/88 px-2.5 py-1 text-[11px] font-semibold text-[#f4ebdc]"
            >
              {continent}
            </span>
          ))}
        </div>
      </div>

      {/* Guild Master Welcome Quote */}
      <blockquote className="mt-2.5 rounded-lg border-l-4 border-[#f0c97a] bg-[#17100a]/88 px-3.5 py-2 text-xs sm:text-[13px] leading-relaxed text-[#f4ebdc]">
        “{selectedPlanet.welcomeQuote}”
      </blockquote>

      {/* Planet Mascot Welcoming Partner Card */}
      <div className="mt-2.5 flex items-start gap-3 rounded-xl border border-[#d4a657]/55 bg-[#15100c]/90 p-3 shadow-[0_8px_22px_rgba(0,0,0,0.5)]">
        <div className="relative flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-xl border border-[#d4a657]/40 bg-gradient-to-b from-[#0d1b24] to-[#1e1712] p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={selectedPlanet.mascot.image}
            alt={`${selectedPlanet.planetName} 마스코트 ${selectedPlanet.mascot.name}`}
            className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.65)]"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/50 bg-[#282019] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
              <Sparkles className="h-2.5 w-2.5" />
              <span>행성 마중 파트너</span>
            </span>
            {isBoarded ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#57a998]/65 bg-[#122629] px-2 py-0.5 font-mono text-[10px] font-bold text-[#7ee3ca]">
                <CheckCircle2 className="h-2.5 w-2.5" />
                <span>리카호 승선 완료</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/40 bg-[#1e1712] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#b09d85]">
                <Lock className="h-2.5 w-2.5" />
                <span>장인 시험장(/guilds)에서 마스터 시 승선</span>
              </span>
            )}
            <span className="font-display text-sm font-bold text-[#f4ebdc]">
              {selectedPlanet.mascot.name}
            </span>
            <span className="text-[11px] text-[#b09d85]">
              · {selectedPlanet.mascot.species}
            </span>
          </div>

          <p className="mt-1 text-xs leading-relaxed text-[#f4ebdc]/92">
            “{isBoarded && mascotCrew ? mascotCrew.boardingLine : selectedPlanet.mascot.greeting}”
          </p>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#534231] bg-[#15100c]/90 px-2.5 py-1.5 text-[11px]">
            {isBoarded ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#7ee3ca]">
                <Ship className="h-3.5 w-3.5 shrink-0" />
                <span>리카호 선원으로 별바다 항해에 동행 중입니다.</span>
              </span>
            ) : (
              <>
                <span className="text-[#b09d85]">
                  이 행성을 장인 인증으로 마스터하면 리카호 갑판에 합류합니다.
                </span>
                <Link
                  href="/guilds"
                  onClick={onCloseModal}
                  className="inline-flex items-center gap-1 rounded-md border border-[#f0c97a]/65 bg-[#282019] px-2 py-0.5 text-[10.5px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#3a2a17]"
                >
                  <span>장인 시험장 (/guilds)</span>
                  <ArrowUpRight className="h-3 w-3" />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </VoyageStageFrame>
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
  const [crew, setCrew] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] }),
  );
  const [nearfieldDoneCount, setNearfieldDoneCount] = useState(0);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const done = loadFirstVoyageDone();
    setHasCompletedFirst(done);
    setReplayFullIntro(forceFullIntro || !done);
    setSceneIndex(0);
    setNearfieldDoneCount(loadNearfieldState().completedSpots.length);
    setCrew(loadLocalRekcahCrewState());
    void fetchRekcahCrewState().then((nextCrew) => {
      if (!cancelled) setCrew(nextCrew);
    });
    const initialTarget = getVoyageTarget(initialPlanetKey);
    if (initialTarget) {
      setSelectedPlanetKey(initialTarget.key);
    }
    return () => {
      cancelled = true;
    };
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
  const earthCompleted = crew.roster.some(
    (m) => m.unlockSource === "earth" && m.boarded,
  );
  const isPreviewExpeditionScene =
    currentScene.id === "expedition-complete" && !earthCompleted;

  useEffect(() => {
    if (!open) return;
    if (currentScene.id === "departure") {
      playVoyageHorn();
    } else if (currentScene.id === "warp-gate") {
      playWarpWhoosh();
    } else if (currentScene.id === "arrival") {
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
      data-qa="ui-portal-05-voyage-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1114]/86 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="리카호 별바다 항해 — 워프게이트 출항"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#d4a657]/75 bg-gradient-to-b from-[#15100c] via-[#17120d] to-[#120d09] text-[#f4ebdc] shadow-[0_24px_64px_rgba(0,0,0,0.8)]">
        {/* Top Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#534231] bg-[#15100c] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#f0c97a]/70 bg-[#282019] text-[#f0c97a]">
              <Ship className="h-4 w-4" />
            </span>
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#57a998]">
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
                className="inline-flex items-center gap-1 rounded-lg border border-[#534231] bg-[#1e1712] px-2.5 py-1 text-[11px] font-semibold text-[#f4ebdc] transition hover:border-[#f0c97a] hover:text-[#f0c97a] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 text-[#f0c97a]" />
                <span>{replayFullIntro ? "빠른 출항 (3장면)" : "첫 출항 다시 보기"}</span>
              </button>
            )}
            {!isLastScene && (
              <button
                type="button"
                onClick={handleSkip}
                className="inline-flex items-center gap-1 rounded-lg border border-[#534231] bg-[#1e1712] px-2.5 py-1 text-[11px] font-semibold text-[#b09d85] transition hover:border-[#f0c97a] hover:text-[#f4ebdc] cursor-pointer"
              >
                <FastForward className="h-3 w-3" />
                <span>건너뛰기</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="항해 창 닫기"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#534231] bg-[#1e1712] text-[#b09d85] transition hover:border-[#f0c97a] hover:text-[#f4ebdc] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scene Step Progress Route Bar */}
        <div className="flex items-center gap-1.5 border-b border-[#3a2e23] bg-[#120e0b] px-4 py-2 overflow-x-auto">
          {scenes.map((scene, idx) => {
            const active = idx === safeIndex;
            const passed = idx < safeIndex;
            return (
              <div key={scene.id} className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setSceneIndex(idx)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? "border-[#f0c97a] bg-[#282019] text-[#f0c97a]"
                      : passed
                        ? "border-[#57a998]/55 bg-[#122629] text-[#7ee3ca]"
                        : "border-[#3a2e23] bg-[#15100c] text-[#b09d85] hover:border-[#d4a657]/55"
                  }`}
                >
                  <span>
                    {scene.id === "expedition-complete" && !earthCompleted
                      ? "1. 출항 준비"
                      : scene.title}
                  </span>
                </button>
                {idx < scenes.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`h-px w-3 border-t border-dashed ${
                      passed ? "border-[#57a998]" : "border-[#534231]"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Rekcah Deck Crew Strip (n / 8 승선 중) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2e23] bg-[#18120e] px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-bold text-[#f0c97a]">
              <Ship className="h-3.5 w-3.5 text-[#57a998]" />
              <span>리카호 선원</span>
            </span>
            <span className="rounded-full border border-[#534231] bg-[#1e1712] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#f4ebdc]">
              {crew.boardedCount} / {crew.totalCount} 승선 중
            </span>
            {crew.isFullCrew && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/70 bg-[#282019] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
                <Award className="h-3 w-3" />
                <span>완전 선단 · 8/8 동행</span>
              </span>
            )}
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto"
            aria-label={`리카호 갑판 선원 ${crew.boardedCount}/${crew.totalCount}명 승선 중`}
          >
            {crew.roster.map((member) => {
              const tooltip = member.boarded
                ? `${member.name} (${member.planetName}) · 승선 완료`
                : member.unlockSource === "earth"
                  ? `${member.name} · 지구 탐사 완주 시 승선`
                  : `${member.name} · ${member.planetName} 마스터 시 승선`;
              return (
                <div
                  key={member.id}
                  title={tooltip}
                  className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border p-0.5 transition ${
                    member.boarded
                      ? "border-[#f0c97a] bg-[#282019] shadow-[0_0_10px_rgba(240,201,122,0.28)]"
                      : "border-dashed border-[#534231] bg-[#15100c]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={member.image}
                    alt={tooltip}
                    className={`h-full w-full object-contain ${
                      member.boarded ? "" : "brightness-0 opacity-35"
                    }`}
                  />
                  {member.boarded && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-[#15100c] bg-[#57a998]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Main Scene Body */}
        <div className="space-y-3.5 p-4 sm:p-5">
          <VoyageSceneVisual
            sceneId={currentScene.id}
            selectedPlanet={selectedPlanet}
            onSelectPlanet={(planetKey) => {
              playCompassClick();
              setSelectedPlanetKey(planetKey);
            }}
            crew={crew}
            earthCompleted={earthCompleted}
            nearfieldDoneCount={nearfieldDoneCount}
            onPreviewVoyage={handleNext}
            onCloseModal={onClose}
          />

          {/* Narration & Speaker Subtitle Card */}
          <div className="rounded-xl border border-[#534231] bg-[#1e1712] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded border-l-2 border-[#f0c97a] bg-[#9a6b2f]/28 px-2 py-0.5 font-display text-xs font-bold text-[#f0c97a]">
                  {currentScene.id === "arrival"
                    ? selectedPlanet.guildMaster
                    : currentScene.speaker}
                </span>
                <span className="text-[11px] text-[#b09d85]">
                  {currentScene.id === "arrival"
                    ? selectedPlanet.guildMasterTitle
                    : currentScene.speakerRole}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-[#534231] bg-[#15100c] px-2 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                <Compass className="h-3 w-3" />
                <span>
                  {isPreviewExpeditionScene
                    ? "출항 시뮬레이션 미리보기"
                    : currentScene.badge}
                </span>
              </span>
            </div>

            <p className="text-xs sm:text-[13px] leading-relaxed text-[#f4ebdc]">
              {isPreviewExpeditionScene
                ? "출항 시뮬레이션 미리보기 · 지구 탐사를 완주하면 '여행자' 승급과 함께 핑구·풀리가 정식 승선합니다."
                : currentScene.description}
            </p>

            {(isPreviewExpeditionScene || currentScene.companionLine) && (
              <div className="rounded-lg border border-[#57a998]/40 bg-[#122629]/80 px-3 py-1.5 text-[11.5px] font-semibold text-[#f4ebdc]">
                {isPreviewExpeditionScene
                  ? "아직 지구 탐사 거점을 완주하지 않아 미리보기 항해로 안내합니다. 지구 탐사를 완료하면 정식 여행자 인장이 발급됩니다."
                  : currentScene.companionLine}
              </div>
            )}
          </div>
        </div>

        {/* Footer Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#534231] bg-[#15100c] px-4 py-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={isFirstScene}
            className="inline-flex items-center gap-1 rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-1.5 text-xs font-bold text-[#f4ebdc] transition hover:border-[#f0c97a] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>이전</span>
          </button>

          <div className="flex items-center gap-2">
            {isPreviewExpeditionScene ? (
              <>
                <Link
                  href="/expedition/nearfield"
                  onClick={onClose}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#2d6a5e] to-[#1f4d44] px-3.5 py-1.5 text-xs font-bold text-[#f4ebdc] shadow-lg transition hover:brightness-110 whitespace-nowrap"
                >
                  <Footprints className="h-3.5 w-3.5 text-[#7ee3ca]" />
                  <span>지구 탐사 이동</span>
                </Link>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#d19f54] to-[#9a6b2f] px-3.5 py-1.5 text-xs font-bold text-[#1b130c] shadow-lg transition hover:brightness-110 cursor-pointer whitespace-nowrap"
                >
                  <span>자유 탐험 미리보기</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </>
            ) : !isLastScene ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#d19f54] to-[#9a6b2f] px-4 py-1.5 text-xs font-bold text-[#1b130c] shadow-lg transition hover:brightness-110 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#2d6a5e] to-[#1f4d44] px-4 py-1.5 text-xs font-bold text-[#f4ebdc] shadow-lg transition hover:brightness-110"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#f0c97a]" />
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

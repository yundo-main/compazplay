"use client";

import Link from "next/link";
import { useMemo, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Footprints,
  Home,
  Info,
  Landmark,
  Lock,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import {
  COMPAZ_GUILDS,
  COMPAZ_HQ,
  COMPAZ_SANCTUARY,
  GUILD_CERT_TIERS,
  SANCTUARY_CERT_TIERS,
  type CertMode,
} from "@compazplay/registry";
import { CompassLogo } from "@/components/compass-logo";

export type SanctuaryZoneId = (typeof COMPAZ_SANCTUARY.zones)[number]["id"];
export type SanctuaryTierKey = "master-1" | "master-2" | "master-3" | "grandmaster";

export interface SanctuaryCertSummaryItem {
  id: string;
  realm_key: string;
  cert_tier: "stage_verified" | "offline_official";
  title: string;
  serial_code: string | null;
  evaluation_venue: string | null;
  issued_at: string;
}

interface SanctuaryInteriorClientProps {
  displayName: string;
  userEmail: string;
  isAdmin: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
  hasArtisanCert: boolean;
  grantedSanctuaryTier: SanctuaryTierKey | null;
  certifications: SanctuaryCertSummaryItem[];
}

interface ZoneBriefingMeta {
  id: SanctuaryZoneId;
  orderLabel: string;
  coordinateLabel: string;
  targetTiers: readonly string[];
  certMethodLabel: string;
  eligibilityDetail: string;
  ceremonyDescription: string;
  evaluationCriteria: readonly string[];
  accentColor: string;
}

const ZONE_BRIEFINGS: Record<SanctuaryZoneId, ZoneBriefingMeta> = {
  "master-chamber": {
    id: "master-chamber",
    orderLabel: "제1구역 · 남측 본실",
    coordinateLabel: "S-01 · ASTROLABE INNER SOUTH",
    targetTiers: ["마스터 ★1"],
    certMethodLabel: "오프라인 현장 실무 인증",
    eligibilityDetail:
      "6대 길드 중 어느 길드에서든 온라인 장인(Artisan) 인증을 취득한 탐험가만 입장하여 응시할 수 있습니다.",
    ceremonyDescription:
      "아스트롤라베 환성의 청동 정문을 지나 처음 마주하는 석조 원형 인증실입니다. 탐험가가 구축한 실전 결과물과 현장 구술·실기 검증을 거쳐 첫 번째 마스터 인장(★1)을 부여합니다.",
    evaluationCriteria: [
      "소속 길드의 장인(온라인) 인증 보유 여부 확인",
      "지정 평가장에서 진행되는 오프라인 실무 검증 및 아키텍처·문제 해결 구술 심사",
      "합격 시 생츄어리 공식 등록 번호와 마스터 ★1 황동 인장 수여",
    ],
    accentColor: "#d4a657",
  },
  "hall-of-stars": {
    id: "hall-of-stars",
    orderLabel: "제2구역 · 중앙 천문 회랑",
    coordinateLabel: "C-02 · CELESTIAL CORRIDOR",
    targetTiers: ["마스터 ★2", "마스터 ★3"],
    certMethodLabel: "별 단계 심화 심사 (★1 → ★2 → ★3)",
    eligibilityDetail:
      "마스터 인증실에서 마스터 ★1 인장을 받은 탐험가가 다음 별 단계 승급 심사를 위해 진입하는 회랑입니다.",
    ceremonyDescription:
      "천장 성좌도와 황동 경위선이 바닥 대리석에 비치는 긴 중앙 회랑입니다. 단일 영역의 숙련을 넘어 복합 실무 설계, 후배 탐험가 지도, 다중 해역 통합 역량을 단계별로 검증하여 ★2 · ★3 별을 점등합니다.",
    evaluationCriteria: [
      "마스터 ★1 → ★2: 복합 기술 영역 연계 실전 프로젝트 및 코드·운영 리뷰 통과",
      "마스터 ★2 → ★3: 대규모 시스템 설계 검증 및 길드·후배 탐험가 멘토링 기여 확인",
      "★3 달성 시 그랜드마스터 전당 추대 후보 명부에 공식 등재",
    ],
    accentColor: "#7ee3ca",
  },
  "grandmaster-hall": {
    id: "grandmaster-hall",
    orderLabel: "제3구역 · 북측 원형 전당",
    coordinateLabel: "N-03 · APEX ROTUNDA",
    targetTiers: ["그랜드마스터"],
    certMethodLabel: "생츄어리 추대 (Nomination)",
    eligibilityDetail:
      "별의 회랑에서 마스터 ★3 단계를 완수한 최상위 마스터 가운데 심사위원단의 추대로 입성합니다.",
    ceremonyDescription:
      "생츄어리 가장 깊은 북측 돔 아래 자리한 최상위 명예 전당입니다. 시험이 아닌 추대로만 도달할 수 있으며, 컴파즈 세계의 항로를 개척하고 다음 세대 탐험가를 이끄는 그랜드마스터의 이름이 황동 성좌판에 각인됩니다.",
    evaluationCriteria: [
      "마스터 ★3 보유자 중 지속적인 기술 탐험과 길드 생태계 기여도 종합 평가",
      "생츄어리 원로회 및 마스터 위원단 공동 추천과 추대 의결",
      "그랜드마스터 휘장 수여 및 생츄어리 공식 심사위원 자격 부여",
    ],
    accentColor: "#f0c97a",
  },
};

const CERT_MODE_LABELS: Record<CertMode, string> = {
  auto: "길드 등록 시 자동 부여",
  guild: "길드 의뢰 완료",
  online: "온라인 인증",
  offline: "오프라인 인증",
  stars: "별 단계 심사",
  nomination: "추대",
};

const SANCTUARY_TIER_ORDER: Record<SanctuaryTierKey, number> = {
  "master-1": 1,
  "master-2": 2,
  "master-3": 3,
  grandmaster: 4,
};

function isSanctuaryZoneId(value: string): value is SanctuaryZoneId {
  return (
    value === "master-chamber" ||
    value === "hall-of-stars" ||
    value === "grandmaster-hall"
  );
}

function getZoneIcon(zoneId: SanctuaryZoneId) {
  switch (zoneId) {
    case "master-chamber":
      return ShieldCheck;
    case "hall-of-stars":
      return Star;
    case "grandmaster-hall":
      return Crown;
  }
}

export function SanctuaryInteriorClient({
  displayName,
  userEmail,
  isAdmin,
  isAuthenticated,
  supabaseConfigured,
  hasArtisanCert,
  grantedSanctuaryTier,
  certifications,
}: SanctuaryInteriorClientProps) {
  const [selectedZoneId, setSelectedZoneId] =
    useState<SanctuaryZoneId>("master-chamber");

  const activeZone = useMemo(
    () =>
      COMPAZ_SANCTUARY.zones.find((z) => z.id === selectedZoneId) ??
      COMPAZ_SANCTUARY.zones[0],
    [selectedZoneId]
  );

  const activeBriefing = ZONE_BRIEFINGS[activeZone.id];
  const ActiveZoneIcon = getZoneIcon(activeZone.id);

  const grantedOrder = grantedSanctuaryTier
    ? SANCTUARY_TIER_ORDER[grantedSanctuaryTier]
    : 0;

  const canEnterSanctuary = hasArtisanCert || isAdmin;

  function handleSvgZoneKeyDown(
    event: KeyboardEvent<SVGGElement>,
    zoneId: SanctuaryZoneId
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedZoneId(zoneId);
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#122021] text-[#f5efe3]">
      {/* Background Nautical Atlas Atmosphere (Unified with World Map & Shelter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-25"
        style={{
          backgroundImage: "url('/images/portal-world-map-v2.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "saturate(0.85) brightness(0.7) blur(1px)",
        }}
      />
      <div
        aria-hidden="true"
        className="portal-slg-grid pointer-events-none fixed inset-0 z-0 opacity-75"
      />
      <div
        aria-hidden="true"
        className="portal-slg-vignette pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(212,166,87,0.16), transparent 50%), linear-gradient(180deg, rgba(16,25,26,0.74) 0%, rgba(16,13,10,0.9) 55%, rgba(13,10,8,0.96) 100%)",
        }}
      />

      {/* Top Navigation HUD */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              title="컴파즈 세계 지도로 돌아가기"
              className="inline-flex min-w-0 items-center gap-2.5 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3.5 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-[13px] font-bold text-[#f0c97a]">
                  생츄어리 · 아스트롤라베 환성 최상위 인증 기관
                </span>
                <span className="truncate text-[10px] text-[#7ee3ca]">
                  {COMPAZ_SANCTUARY.englishName} · {COMPAZ_HQ.name} 내부 지도
                </span>
              </span>
            </Link>

            <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#1e1712]/85 px-2.5 py-1 font-mono text-[11px] text-[#e6dac3]">
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span className="max-w-[140px] truncate">{displayName}</span>
              {isAdmin && (
                <span className="rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                  ADMIN
                </span>
              )}
            </span>
          </div>

          <nav
            aria-label="생츄어리 상단 이동"
            className="flex shrink-0 items-center gap-2"
          >
            <Link
              href="/expedition/nearfield"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#2a1f14]/85 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>근교 답사</span>
            </Link>
            <Link
              href="/shelter"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#2a1f14]/85 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Home className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>쉘터</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-2.5 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>← 세계 지도로 돌아가기</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero / Architectural Header Banner */}
        <section className="relative overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/95 via-[#140f0b]/94 to-[#101819]/92 p-5 shadow-[0_18px_44px_rgba(0,0,0,0.58)] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0c97a]/85 to-transparent"
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#f0c97a]">
                  <Landmark className="h-3.5 w-3.5" />
                  INTERIOR MAP · SANCTUARY
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#48a894]/45 bg-[#16342e]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#7ee3ca]">
                  {COMPAZ_HQ.name} ({COMPAZ_HQ.englishName}) 내부
                </span>
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#f5efe3] sm:text-3xl">
                {COMPAZ_SANCTUARY.name}{" "}
                <span className="text-lg font-normal text-[#c9b48c] sm:text-xl">
                  · {COMPAZ_SANCTUARY.englishName}
                </span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#dfd3bc]">
                {COMPAZ_SANCTUARY.tagline}. 길드 인증과는 별개의 최상위 인증
                기관이며, 6대 길드 중 어느 길드에서든{" "}
                <strong className="font-semibold text-[#f0c97a]">
                  장인(Artisan)
                </strong>{" "}
                인증을 받은 탐험가만 입장할 수 있습니다.
              </p>
            </div>

            {/* Explorer Eligibility Status Card */}
            <div className="flex shrink-0 flex-col gap-2 rounded-xl border border-[#d4a657]/35 bg-[#120d09]/90 p-4 lg:w-72">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#b9a98e]">
                  탐험가 입장 자격
                </span>
                {canEnterSanctuary ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/50 bg-[#16342e]/90 px-2 py-0.5 text-[11px] font-bold text-[#7ee3ca]">
                    <CheckCircle2 className="h-3 w-3" />
                    {isAdmin && !hasArtisanCert ? "관리자 열람" : "입장 가능"}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#2a1f14]/90 px-2 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                    <Lock className="h-3 w-3" />
                    열람 · 안내 모드
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-[#dfd3bc]">
                {!supabaseConfigured || !isAuthenticated ? (
                  <>
                    현재 <strong className="text-[#f0c97a]">미리보기 상태</strong>
                    로 생츄어리 내부 지도를 열람하고 있습니다. 로그인 후 길드
                    장인 인증을 취득하면 응시 자격이 활성화됩니다.
                  </>
                ) : grantedSanctuaryTier ? (
                  <>
                    현재 보유 최상위 단계:{" "}
                    <strong className="text-[#7ee3ca]">
                      {
                        SANCTUARY_CERT_TIERS.find(
                          (t) => t.key === grantedSanctuaryTier
                        )?.name
                      }
                    </strong>{" "}
                    (오프라인 인증{" "}
                    <span className="tabular-nums">
                      {
                        certifications.filter(
                          (c) => c.cert_tier === "offline_official"
                        ).length
                      }
                    </span>
                    건)
                  </>
                ) : hasArtisanCert ? (
                  <>
                    <strong className="text-[#7ee3ca]">
                      장인 인증이 확인되었습니다.
                    </strong>{" "}
                    마스터 인증실(★1) 오프라인 심사에 응시할 수 있습니다.
                  </>
                ) : (
                  <>
                    아직{" "}
                    <strong className="text-[#f0c97a]">장인(온라인)</strong>{" "}
                    인증이 등록되지 않았습니다. 먼저 아스트롤라베 환성의 길드
                    전당과 장인 시험장을 거쳐 도전해 보세요.
                  </>
                )}
              </p>
              <div className="pt-1 font-mono text-[10px] text-[#9b8a6f] truncate">
                {userEmail}
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Interactive Floorplan + Zone Briefing */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column: Interactive SVG Interior Floorplan Map */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-gradient-to-b from-[#1a140e]/95 via-[#15100b]/95 to-[#101819]/95 p-4 shadow-[0_16px_40px_rgba(0,0,0,0.55)] sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#d4a657]">
                    ARCHITECTURAL FLOORPLAN · 구역 선택 지도
                  </p>
                  <h2 className="font-display text-lg font-bold text-[#f5efe3]">
                    생츄어리 내부 평면도
                  </h2>
                </div>
                <span className="rounded-full border border-[#d4a657]/30 bg-[#221a13]/90 px-2.5 py-1 text-[11px] text-[#dfd3bc]">
                  구역을 클릭해 브리핑을 확인하세요
                </span>
              </div>

              {/* Zone Selector Buttons (Quick Accessible Controls) */}
              <div
                role="tablist"
                aria-label="생츄어리 구역 선택"
                className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3"
              >
                {COMPAZ_SANCTUARY.zones.map((zone, index) => {
                  const isSelected = zone.id === selectedZoneId;
                  const ZoneIcon = getZoneIcon(zone.id);
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedZoneId(zone.id)}
                      className={`group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                        isSelected
                          ? "border-[#f0c97a] bg-gradient-to-b from-[#332515]/95 to-[#22180e]/95 shadow-[0_0_0_1px_rgba(240,201,122,0.25),0_8px_22px_rgba(0,0,0,0.45)]"
                          : "border-[#d4a657]/30 bg-[#1a140e]/80 hover:border-[#d4a657]/65 hover:bg-[#241b12]/90"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                          isSelected
                            ? "border-[#f0c97a]/70 bg-[#d4a657]/25 text-[#f0c97a]"
                            : "border-[#d4a657]/30 bg-[#120d09]/80 text-[#b9a98e] group-hover:text-[#f0c97a]"
                        }`}
                      >
                        <ZoneIcon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-mono text-[10px] text-[#b9a98e]">
                          0{index + 1} · {zone.englishName}
                        </span>
                        <span
                          className={`block truncate text-xs font-bold ${
                            isSelected ? "text-[#f0c97a]" : "text-[#f5efe3]"
                          }`}
                        >
                          {zone.name}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Interactive SVG Sanctuary Interior Floorplan */}
              <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/35 bg-[#120e0a]">
                <svg
                  viewBox="0 0 640 580"
                  role="img"
                  aria-label="생츄어리 내부 지도: 마스터 인증실, 별의 회랑, 그랜드마스터 전당"
                  className="h-auto w-full select-none"
                >
                  <defs>
                    <radialGradient id="sanctuaryFloorBg" cx="50%" cy="48%" r="65%">
                      <stop offset="0%" stopColor="#241c14" />
                      <stop offset="65%" stopColor="#17120d" />
                      <stop offset="100%" stopColor="#0f0c09" />
                    </radialGradient>
                    <radialGradient id="brassGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#f0c97a" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#d4a657" stopOpacity="0" />
                    </radialGradient>
                    <radialGradient id="patinaGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#7ee3ca" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#48a894" stopOpacity="0" />
                    </radialGradient>
                    <pattern
                      id="stoneGrid"
                      width="32"
                      height="32"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 32 0 L 0 0 0 32"
                        fill="none"
                        stroke="#d4a657"
                        strokeOpacity="0.07"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>

                  {/* Base parchment-espresso chamber floor */}
                  <rect width="640" height="580" fill="url(#sanctuaryFloorBg)" />
                  <rect width="640" height="580" fill="url(#stoneGrid)" />

                  {/* Outer Astrolabe Ring Engraving Lines */}
                  <circle
                    cx="320"
                    cy="290"
                    r="268"
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity="0.18"
                    strokeWidth="1.2"
                    strokeDasharray="6 6"
                  />
                  <circle
                    cx="320"
                    cy="290"
                    r="248"
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity="0.12"
                    strokeWidth="1"
                  />

                  {/* Cardinal Compass Markers */}
                  <g
                    fill="#9e8a6b"
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                    textAnchor="middle"
                  >
                    <text x="320" y="24">
                      N · APEX
                    </text>
                    <text x="320" y="566">
                      S · ASTROLABE RING GATE
                    </text>
                    <text x="32" y="294">
                      W
                    </text>
                    <text x="608" y="294">
                      E
                    </text>
                  </g>

                  {/* Outer Stone Masonry Sanctuary Shell */}
                  <path
                    d="M 215 110 A 105 78 0 0 1 425 110 L 425 190 L 458 214 L 458 358 L 430 384 L 430 492 L 368 492 L 368 520 L 272 520 L 272 492 L 210 492 L 210 384 L 182 358 L 182 214 L 215 190 Z"
                    fill="#18120c"
                    stroke="#d4a657"
                    strokeOpacity="0.45"
                    strokeWidth="2.5"
                  />
                  <path
                    d="M 223 114 A 97 70 0 0 1 417 114 L 417 194 L 450 218 L 450 354 L 422 380 L 422 484 L 218 484 L 218 380 L 190 354 L 190 218 L 223 194 Z"
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity="0.18"
                    strokeWidth="1"
                  />

                  {/* Ceremonial Central Axis Pathway */}
                  <line
                    x1="320"
                    y1="518"
                    x2="320"
                    y2="132"
                    stroke="#d4a657"
                    strokeOpacity="0.32"
                    strokeWidth="2"
                    strokeDasharray="5 5"
                  />

                  {/* Progression Arrow Markers along the Axis */}
                  <path
                    d="M 314 374 L 320 364 L 326 374"
                    fill="none"
                    stroke="#f0c97a"
                    strokeWidth="1.8"
                    strokeOpacity="0.75"
                  />
                  <path
                    d="M 314 206 L 320 196 L 326 206"
                    fill="none"
                    stroke="#f0c97a"
                    strokeWidth="1.8"
                    strokeOpacity="0.75"
                  />

                  {/* === ZONE 3: 그랜드마스터 전당 (North Rotunda) === */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="그랜드마스터 전당 (Grandmaster Hall) 선택"
                    aria-pressed={selectedZoneId === "grandmaster-hall"}
                    onClick={() => setSelectedZoneId("grandmaster-hall")}
                    onKeyDown={(e) =>
                      handleSvgZoneKeyDown(e, "grandmaster-hall")
                    }
                    className="cursor-pointer outline-none"
                  >
                    {selectedZoneId === "grandmaster-hall" && (
                      <ellipse
                        cx="320"
                        cy="118"
                        rx="112"
                        ry="78"
                        fill="url(#brassGlow)"
                      />
                    )}
                    <path
                      d="M 226 120 A 94 68 0 0 1 414 120 L 414 182 L 226 182 Z"
                      fill={
                        selectedZoneId === "grandmaster-hall"
                          ? "#322414"
                          : "#1d1610"
                      }
                      stroke={
                        selectedZoneId === "grandmaster-hall"
                          ? "#f0c97a"
                          : "#d4a657"
                      }
                      strokeOpacity={
                        selectedZoneId === "grandmaster-hall" ? 1 : 0.45
                      }
                      strokeWidth={
                        selectedZoneId === "grandmaster-hall" ? 2.5 : 1.4
                      }
                    />
                    {/* Rotunda Brass Dais */}
                    <circle
                      cx="320"
                      cy="112"
                      r="34"
                      fill="#140f0a"
                      stroke="#f0c97a"
                      strokeOpacity={
                        selectedZoneId === "grandmaster-hall" ? 0.9 : 0.4
                      }
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="320"
                      cy="112"
                      r="22"
                      fill="none"
                      stroke="#d4a657"
                      strokeOpacity="0.35"
                      strokeDasharray="3 3"
                    />
                    {/* Crown / Apex Emblem */}
                    <path
                      d="M 308 118 L 311 104 L 316 111 L 320 101 L 324 111 L 329 104 L 332 118 Z"
                      fill={
                        selectedZoneId === "grandmaster-hall"
                          ? "#f0c97a"
                          : "#c29b58"
                      }
                    />
                    <text
                      x="320"
                      y="156"
                      textAnchor="middle"
                      fill={
                        selectedZoneId === "grandmaster-hall"
                          ? "#f5efe3"
                          : "#dfd3bc"
                      }
                      fontSize="14"
                      fontWeight="700"
                    >
                      그랜드마스터 전당
                    </text>
                    <text
                      x="320"
                      y="172"
                      textAnchor="middle"
                      fill="#c9b48c"
                      fontSize="10"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      GRANDMASTER HALL · 추대
                    </text>
                  </g>

                  {/* === ZONE 2: 별의 회랑 (Central Celestial Hall) === */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="별의 회랑 (Hall of Stars) 선택"
                    aria-pressed={selectedZoneId === "hall-of-stars"}
                    onClick={() => setSelectedZoneId("hall-of-stars")}
                    onKeyDown={(e) => handleSvgZoneKeyDown(e, "hall-of-stars")}
                    className="cursor-pointer outline-none"
                  >
                    {selectedZoneId === "hall-of-stars" && (
                      <ellipse
                        cx="320"
                        cy="286"
                        rx="148"
                        ry="86"
                        fill="url(#patinaGlow)"
                      />
                    )}
                    <path
                      d="M 224 206 L 416 206 L 444 228 L 444 344 L 416 364 L 224 364 L 196 344 L 196 228 Z"
                      fill={
                        selectedZoneId === "hall-of-stars"
                          ? "#172d29"
                          : "#161d1c"
                      }
                      stroke={
                        selectedZoneId === "hall-of-stars"
                          ? "#7ee3ca"
                          : "#48a894"
                      }
                      strokeOpacity={
                        selectedZoneId === "hall-of-stars" ? 1 : 0.55
                      }
                      strokeWidth={
                        selectedZoneId === "hall-of-stars" ? 2.5 : 1.4
                      }
                    />
                    {/* Side Stone Columns */}
                    {[236, 286, 336].map((cy) => (
                      <g key={cy} fill="#d4a657" fillOpacity="0.45">
                        <circle cx="212" cy={cy} r="4" />
                        <circle cx="428" cy={cy} r="4" />
                      </g>
                    ))}
                    {/* Three Star Pedestals (★1 -> ★2 -> ★3) */}
                    <line
                      x1="258"
                      y1="268"
                      x2="382"
                      y2="268"
                      stroke="#7ee3ca"
                      strokeOpacity="0.45"
                      strokeWidth="1.5"
                    />
                    {[
                      { cx: 258, label: "★1" },
                      { cx: 320, label: "★2" },
                      { cx: 382, label: "★3" },
                    ].map((starNode) => (
                      <g key={starNode.label}>
                        <circle
                          cx={starNode.cx}
                          cy="268"
                          r="18"
                          fill="#101c1a"
                          stroke={
                            selectedZoneId === "hall-of-stars"
                              ? "#7ee3ca"
                              : "#48a894"
                          }
                          strokeWidth="1.5"
                        />
                        <text
                          x={starNode.cx}
                          y="273"
                          textAnchor="middle"
                          fill="#f0c97a"
                          fontSize="12"
                          fontWeight="700"
                        >
                          {starNode.label}
                        </text>
                      </g>
                    ))}
                    <text
                      x="320"
                      y="316"
                      textAnchor="middle"
                      fill="#f5efe3"
                      fontSize="14"
                      fontWeight="700"
                    >
                      별의 회랑
                    </text>
                    <text
                      x="320"
                      y="334"
                      textAnchor="middle"
                      fill="#7ee3ca"
                      fontSize="10"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      HALL OF STARS · ★1 → ★2 → ★3 심사
                    </text>
                  </g>

                  {/* === ZONE 1: 마스터 인증실 (South Chamber) === */}
                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="마스터 인증실 (Master Chamber) 선택"
                    aria-pressed={selectedZoneId === "master-chamber"}
                    onClick={() => setSelectedZoneId("master-chamber")}
                    onKeyDown={(e) => handleSvgZoneKeyDown(e, "master-chamber")}
                    className="cursor-pointer outline-none"
                  >
                    {selectedZoneId === "master-chamber" && (
                      <ellipse
                        cx="320"
                        cy="432"
                        rx="126"
                        ry="64"
                        fill="url(#brassGlow)"
                      />
                    )}
                    <rect
                      x="224"
                      y="386"
                      width="192"
                      height="92"
                      rx="12"
                      fill={
                        selectedZoneId === "master-chamber"
                          ? "#312314"
                          : "#1d1610"
                      }
                      stroke={
                        selectedZoneId === "master-chamber"
                          ? "#f0c97a"
                          : "#d4a657"
                      }
                      strokeOpacity={
                        selectedZoneId === "master-chamber" ? 1 : 0.45
                      }
                      strokeWidth={
                        selectedZoneId === "master-chamber" ? 2.5 : 1.4
                      }
                    />
                    {/* Brass Seal Desk */}
                    <circle
                      cx="320"
                      cy="416"
                      r="16"
                      fill="#140f0a"
                      stroke="#d4a657"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M 320 407 L 327 411 L 327 418 C 327 422 323.5 425 320 426.5 C 316.5 425 313 422 313 418 L 313 411 Z"
                      fill={
                        selectedZoneId === "master-chamber"
                          ? "#f0c97a"
                          : "#c29b58"
                      }
                    />
                    <text
                      x="320"
                      y="450"
                      textAnchor="middle"
                      fill="#f5efe3"
                      fontSize="14"
                      fontWeight="700"
                    >
                      마스터 인증실
                    </text>
                    <text
                      x="320"
                      y="466"
                      textAnchor="middle"
                      fill="#c9b48c"
                      fontSize="10"
                      fontFamily="ui-monospace, SFMono-Regular, monospace"
                    >
                      MASTER CHAMBER · 오프라인 ★1 인증
                    </text>
                  </g>

                  {/* Sanctuary Entrance Threshold (Outer Astrolabe Ring) */}
                  <g>
                    <rect
                      x="248"
                      y="504"
                      width="144"
                      height="32"
                      rx="6"
                      fill="#16110c"
                      stroke="#d4a657"
                      strokeOpacity="0.55"
                      strokeWidth="1.2"
                    />
                    <text
                      x="320"
                      y="524"
                      textAnchor="middle"
                      fill="#e6dac3"
                      fontSize="10.5"
                      fontWeight="600"
                    >
                      생츄어리 정문 (장인 이상)
                    </text>
                  </g>

                  {/* Outer Ring Footnote Annotations */}
                  <g fill="#9e8a6b" fontSize="9.5">
                    <text x="72" y="458">
                      ← 길드 전당
                    </text>
                    <text x="72" y="472" fill="#7f6f57">
                      (생츄어리 밖 환성)
                    </text>
                    <text x="568" y="458" textAnchor="end">
                      장인 시험장 →
                    </text>
                    <text x="568" y="472" textAnchor="end" fill="#7f6f57">
                      (생츄어리 밖 환성)
                    </text>
                  </g>
                </svg>
              </div>

              {/* Boundary Rule Footnote (from 04-sanctuary.md) */}
              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#d4a657]/25 bg-[#140f0b]/85 px-3.5 py-2.5 text-xs text-[#dfd3bc]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
                <p className="leading-relaxed">
                  <strong className="text-[#f0c97a]">공간 구분 안내:</strong>{" "}
                  <strong className="text-[#f5efe3]">길드 전당</strong>과{" "}
                  <strong className="text-[#f5efe3]">장인 시험장</strong>은
                  생츄어리 밖,{" "}
                  <strong className="text-[#7ee3ca]">
                    {COMPAZ_HQ.name}
                  </strong>{" "}
                  안에 있습니다. 어느 길드에서든 장인(온라인) 인증을 마치면
                  생츄어리 정문을 통과해 마스터 단계에 도전할 수 있습니다.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Zone Briefing & Certification Progression Panel */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {/* Active Zone Briefing Card */}
            <article className="relative overflow-hidden rounded-2xl border border-[#d4a657]/45 bg-gradient-to-br from-[#1b140e]/95 via-[#15100b]/95 to-[#101819]/95 p-5 shadow-[0_16px_40px_rgba(0,0,0,0.55)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0c97a]/85 to-transparent"
              />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/50 bg-[#d4a657]/18"
                    style={{ color: activeBriefing.accentColor }}
                  >
                    <ActiveZoneIcon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#b9a98e]">
                      {activeBriefing.orderLabel} ·{" "}
                      {activeBriefing.coordinateLabel}
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-[#f5efe3]">
                      {activeZone.name}
                    </h2>
                    <p className="font-mono text-xs text-[#c9b48c]">
                      {activeZone.englishName}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {activeBriefing.targetTiers.map((tierName) => (
                  <span
                    key={tierName}
                    className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/50 bg-[#d4a657]/16 px-2.5 py-0.5 text-xs font-bold text-[#f0c97a]"
                  >
                    <Sparkles className="h-3 w-3" />
                    {tierName}
                  </span>
                ))}
                <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/45 bg-[#16342e]/85 px-2.5 py-0.5 text-xs font-semibold text-[#7ee3ca]">
                  {activeBriefing.certMethodLabel}
                </span>
              </div>

              <p className="mt-3.5 text-sm leading-relaxed text-[#e6dac3]">
                {activeBriefing.ceremonyDescription}
              </p>

              {/* Eligibility Box */}
              <div className="mt-4 rounded-xl border border-[#d4a657]/30 bg-[#120d09]/90 p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#f0c97a]">
                  입장 및 응시 자격
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#dfd3bc]">
                  {activeBriefing.eligibilityDetail}
                </p>
              </div>

              {/* Evaluation Checklist */}
              <div className="mt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#b9a98e]">
                  주요 심사 · 진행 절차
                </p>
                <ul className="mt-2 space-y-2">
                  {activeBriefing.evaluationCriteria.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#e6dac3]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7ee3ca]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            {/* Action Links Panel */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <Link
                href="/roadmap"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#f0c97a] bg-gradient-to-b from-[#d4a657] to-[#8a5d22] px-4 py-3 text-xs font-bold text-[#140e08] shadow-[0_8px_22px_rgba(212,166,87,0.28)] transition hover:brightness-110"
              >
                <Award className="h-4 w-4" />
                <span>나의 인증 · 로드맵 확인</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#48a894]/55 bg-[#16342e]/90 px-4 py-3 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
              >
                <MapIcon className="h-4 w-4" />
                <span>세계 지도로 복귀</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Certification Progression Comparison: Guild Certs vs Sanctuary Certs */}
        <section className="rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/95 via-[#140f0b]/94 to-[#101819]/92 p-5 shadow-[0_16px_40px_rgba(0,0,0,0.52)] sm:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#d4a657]">
                CERTIFICATION PROGRESSION · 인증 체계 비교
              </p>
              <h2 className="mt-0.5 font-display text-xl font-bold text-[#f5efe3]">
                길드 인증(환성)에서 생츄어리 최상위 인증까지
              </h2>
            </div>
            <p className="text-xs text-[#b9a98e]">
              생츄어리 단계를 클릭하면 해당 내부 구역으로 바로 이동합니다.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Part 1: Guild Certification Track (Outside Sanctuary, Inside Astrolabe Ring) */}
            <div className="rounded-xl border border-[#d4a657]/30 bg-[#120d09]/90 p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#b9a98e]">
                    STEP 1 · 아스트롤라베 환성 (생츄어리 밖)
                  </span>
                  <h3 className="font-display text-base font-bold text-[#f5efe3]">
                    길드 인증 (길드 전당 · 장인 시험장)
                  </h3>
                </div>
                <BookOpen className="h-4 w-4 text-[#d4a657]" />
              </div>

              <div className="mt-3.5 space-y-2.5">
                {GUILD_CERT_TIERS.map((tier) => {
                  const isArtisan = tier.key === "artisan";
                  const achieved =
                    isArtisan && hasArtisanCert ? true : false;
                  return (
                    <div
                      key={tier.key}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5 ${
                        isArtisan
                          ? "border-[#d4a657]/55 bg-[#23190f]/90"
                          : "border-[#d4a657]/20 bg-[#18120c]/80"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d4a657]/45 bg-[#120d09] font-mono text-[11px] font-bold text-[#f0c97a] tabular-nums">
                          {tier.tier}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-[#f5efe3]">
                              {tier.name}
                            </span>
                            <span className="font-mono text-[11px] text-[#b9a98e]">
                              {tier.englishName}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#c9b48c]">
                            {tier.zoneId === "artisan-trial"
                              ? "장인 시험장"
                              : "길드 전당"}{" "}
                            · {CERT_MODE_LABELS[tier.mode]}
                          </p>
                        </div>
                      </div>
                      {isArtisan ? (
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            achieved
                              ? "border-[#48a894]/60 bg-[#16342e] text-[#7ee3ca]"
                              : "border-[#f0c97a]/50 bg-[#d4a657]/15 text-[#f0c97a]"
                          }`}
                        >
                          {achieved ? "보유 중" : "생츄어리 입장 기준"}
                        </span>
                      ) : (
                        <span className="shrink-0 font-mono text-[10px] text-[#8f7f67]">
                          길드 단계
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 5 Guilds Summary Chips */}
              <div className="mt-3.5 border-t border-[#d4a657]/20 pt-3">
                <p className="text-[11px] text-[#b9a98e]">
                  인정 길드 (6대 길드 중 어느 길드의 장인 인증이든 응시 가능):
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {COMPAZ_GUILDS.map((guild) => (
                    <span
                      key={guild.key}
                      className="rounded-md border border-[#d4a657]/25 bg-[#1c150e] px-2 py-0.5 text-[11px] text-[#dfd3bc]"
                    >
                      {guild.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Part 2: Sanctuary Top-Tier Certification Track */}
            <div className="rounded-xl border border-[#48a894]/40 bg-[#101c1a]/85 p-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#7ee3ca]">
                    STEP 2 · 생츄어리 내부 3구역 (장인 이상)
                  </span>
                  <h3 className="font-display text-base font-bold text-[#f5efe3]">
                    생츄어리 최상위 인증 (마스터 ★1 → 그랜드마스터)
                  </h3>
                </div>
                <Crown className="h-4 w-4 text-[#f0c97a]" />
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SANCTUARY_CERT_TIERS.map((tier) => {
                  const zoneId = isSanctuaryZoneId(tier.zoneId)
                    ? tier.zoneId
                    : "master-chamber";
                  const zoneObj = COMPAZ_SANCTUARY.zones.find(
                    (z) => z.id === zoneId
                  );
                  const isZoneSelected = selectedZoneId === zoneId;
                  const isAchieved = grantedOrder >= tier.tier;

                  return (
                    <button
                      key={tier.key}
                      type="button"
                      onClick={() => setSelectedZoneId(zoneId)}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                        isZoneSelected
                          ? "border-[#f0c97a] bg-gradient-to-br from-[#2d2113]/95 to-[#172824]/95 shadow-[0_6px_18px_rgba(0,0,0,0.4)]"
                          : "border-[#d4a657]/30 bg-[#141715]/85 hover:border-[#d4a657]/65"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] text-[#b9a98e] tabular-nums">
                            TIER 0{tier.tier} · {tier.englishName}
                          </span>
                          <h4 className="mt-0.5 font-display text-base font-bold text-[#f0c97a]">
                            {tier.name}
                          </h4>
                        </div>
                        {isAchieved ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#48a894]/60 bg-[#16342e] px-2 py-0.5 text-[10px] font-bold text-[#7ee3ca]">
                            <CheckCircle2 className="h-3 w-3" />
                            달성
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#d4a657]/35 bg-[#1d1610] px-2 py-0.5 text-[10px] font-semibold text-[#dfd3bc]">
                            {CERT_MODE_LABELS[tier.mode]}
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-[#d4a657]/20 pt-2 text-[11px]">
                        <span className="text-[#7ee3ca]">
                          {zoneObj?.name ?? "생츄어리"}
                        </span>
                        <span className="font-mono text-[10px] text-[#b9a98e]">
                          {isZoneSelected ? "현재 선택 구역" : "구역 보기 →"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* User's Recorded Certifications (if any) */}
              {certifications.length > 0 && (
                <div className="mt-4 rounded-lg border border-[#d4a657]/25 bg-[#120e0a]/85 p-3">
                  <p className="text-[11px] font-bold text-[#f0c97a]">
                    발급된 나의 인증 기록 (
                    <span className="tabular-nums">{certifications.length}</span>
                    건)
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {certifications.slice(0, 4).map((cert) => (
                      <span
                        key={cert.id}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/30 bg-[#1b150e] px-2.5 py-1 text-[11px] text-[#e6dac3]"
                      >
                        <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
                        <span className="font-semibold">{cert.title}</span>
                        <span className="font-mono text-[10px] text-[#7ee3ca]">
                          {cert.cert_tier === "offline_official"
                            ? "오프라인"
                            : "온라인"}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

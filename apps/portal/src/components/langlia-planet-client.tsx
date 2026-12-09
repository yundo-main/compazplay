"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Globe,
  Layers,
  Lock,
  MapPin,
  Mountain,
  Network,
  Orbit,
  Quote,
  RotateCw,
  ScrollText,
  Ship,
  Sparkles,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import {
  computeRekcahCrew,
  fetchRekcahCrewState,
  getCrewMemberByPlanetKey,
  getVoyageTarget,
  loadLocalRekcahCrewState,
  type RekcahCrewSummary,
} from "@/lib/voyage";

export type LangliaContinentKey = "ml" | "agent";

interface LangliaContinentMeta {
  key: LangliaContinentKey;
  name: string;
  englishName: string;
  terrain: string;
  statusLabel: string;
  guildName: string;
  coordinateLabel: string;
  alignmentAngle: number;
  constellationName: string;
  summary: string;
  curriculumHeadline: string;
  curriculumModules: readonly {
    title: string;
    detail: string;
  }[];
  mentor: {
    id: string;
    name: string;
    role: string;
    specialty: string;
    quote: string;
  };
  accentHex: string;
}

const LANGLIA_CONTINENTS: readonly LangliaContinentMeta[] = [
  {
    key: "ml",
    name: "그라디엔트 고원",
    englishName: "Gradientia Highlands",
    terrain: "고원",
    statusLabel: "개방 예정",
    guildName: "AI 길드",
    coordinateLabel: "W-24° N · HIGHLAND OBSERVATORY",
    alignmentAngle: -28,
    constellationName: "경사좌 (Constellation of Descent)",
    summary:
      "계단식 고원 지형을 따라 오차의 능선을 측량하며 예측 모델을 단련하는 머신러닝 수련 대륙입니다. 데이터 전처리부터 모델 학습, 교차 검증, 하이퍼파라미터 조율까지 단계별 실측 의뢰가 펼쳐집니다.",
    curriculumHeadline: "머신러닝 · 모델 학습 · 평가 · 하이퍼파라미터",
    curriculumModules: [
      {
        title: "제1능선 · 지도 학습과 손실 지형",
        detail: "회귀·분류 모델의 기초 원리와 경사 하강법을 고원 지형 측량으로 체득합니다.",
      },
      {
        title: "제2능선 · 모델 평가와 일반화 검증",
        detail: "교차 검증, 정밀도·재현율, ROC-AUC 등 정량 지표를 해석해 과적합을 방지합니다.",
      },
      {
        title: "제3능선 · 피처 엔지니어링과 하이퍼파라미터",
        detail: "특성 변환, 앙상블 기법, 체계적 탐색으로 모델 성능을 안정적으로 끌어올립니다.",
      },
    ],
    mentor: {
      id: "descen",
      name: "데센",
      role: "예측 모델 탐사대장",
      specialty: "경사 하강법 · 모델 평가 · 하이퍼파라미터 조율",
      quote:
        "한 번에 정상에 오르는 길은 없습니다. 작은 걸음으로 오차를 줄여 가는 거죠.",
    },
    accentHex: "#d4a657",
  },
  {
    key: "agent",
    name: "오라클 그래프 성채",
    englishName: "Oracle Graph Citadel",
    terrain: "신대륙",
    statusLabel: "개방 예정",
    guildName: "AI 길드",
    coordinateLabel: "E-38° S · CITADEL OF STATES",
    alignmentAngle: 42,
    constellationName: "직조좌 (Constellation of the Graph)",
    summary:
      "언어 모델과 도구, 기억, 분기 흐름을 하나의 석조 성채 회랑처럼 설계하는 에이전트 신대륙입니다. LangChain과 LangGraph 기반으로 신뢰할 수 있는 RAG 및 멀티 에이전트 항로를 구축합니다.",
    curriculumHeadline: "LangChain · LangGraph · 도구 호출 · RAG · 멀티 에이전트",
    curriculumModules: [
      {
        title: "제1회랑 · 프롬프트 체인과 도구 호출",
        detail: "구조화 출력과 외부 도구 바인딩으로 언어 모델에 실무 실행력을 부여합니다.",
      },
      {
        title: "제2회랑 · RAG 지식 서고와 상태 그래프",
        detail: "검색 증강 생성(RAG)과 LangGraph 상태·조건부 분기 노드를 정교하게 엮습니다.",
      },
      {
        title: "제3회랑 · 멀티 에이전트 협업과 검증",
        detail: "역할이 분리된 에이전트 간 협업 흐름, 기억 관리, 실패 복구 전략을 설계합니다.",
      },
    ],
    mentor: {
      id: "aria",
      name: "아리아",
      role: "에이전트 그래프 직조사",
      specialty: "LangChain · LangGraph · RAG · 멀티 에이전트 오케스트레이션",
      quote:
        "단순한 문답을 넘어, 상태와 분기와 기억을 엮는 순간 에이전트는 스스로 항로를 찾습니다.",
    },
    accentHex: "#57a998",
  },
] as const;

const SHELTER_VS_LANGLIA_ROWS = [
  {
    category: "성격",
    shelter: "이면 차원 (성좌의 틈)",
    langlia: "실제로 존재하는 다른 행성",
  },
  {
    category: "가는 방법",
    shelter: "귀환 포털 — 어디서든 열 수 있음",
    langlia: "워프게이트 — 환성 지하에서만 출발",
  },
  {
    category: "역할",
    shelter: "힌트 · 나의 서재 · 재정비",
    langlia: "AI 길드의 학습 대륙",
  },
  {
    category: "지도 표시",
    shelter: "지구본 궤도를 도는 달",
    langlia: "별도 행성 지구본",
  },
] as const;

const WARP_GATE_DEGREE_TICKS = Array.from({ length: 36 }, (_, index) => ({
  angle: index * 10,
  isMajor: index % 3 === 0,
}));

const CONSTELLATION_STARS = [
  { cx: 56, cy: 62, r: 1.5, opacity: 0.72 },
  { cx: 92, cy: 38, r: 1.1, opacity: 0.52 },
  { cx: 146, cy: 48, r: 1.3, opacity: 0.6 },
  { cx: 440, cy: 56, r: 1.6, opacity: 0.75 },
  { cx: 486, cy: 88, r: 1.1, opacity: 0.5 },
  { cx: 508, cy: 144, r: 1.4, opacity: 0.62 },
  { cx: 64, cy: 422, r: 1.5, opacity: 0.68 },
  { cx: 108, cy: 472, r: 1.2, opacity: 0.55 },
  { cx: 452, cy: 446, r: 1.6, opacity: 0.7 },
  { cx: 498, cy: 392, r: 1.2, opacity: 0.56 },
  { cx: 280, cy: 26, r: 1.4, opacity: 0.65 },
  { cx: 294, cy: 502, r: 1.3, opacity: 0.58 },
] as const;

export interface LangliaPlanetClientProps {
  displayName: string;
  isAdmin: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

export function LangliaPlanetClient({
  displayName,
  isAdmin,
  isAuthenticated,
  supabaseConfigured,
}: LangliaPlanetClientProps) {
  const langliaMascot = getVoyageTarget("langlia")?.mascot ?? null;
  const langliaCrewMember = getCrewMemberByPlanetKey("langlia");
  const [crew, setCrew] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] })
  );
  const [selectedKey, setSelectedKey] = useState<LangliaContinentKey>("ml");
  const [constellationAligned, setConstellationAligned] = useState<boolean>(true);
  const [manualDialOffset, setManualDialOffset] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;
    setCrew(loadLocalRekcahCrewState());
    void fetchRekcahCrewState().then((nextCrew) => {
      if (!cancelled) setCrew(nextCrew);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const isLlamaBoarded = Boolean(
    langliaCrewMember &&
      crew.boardedCrew.some((member) => member.id === langliaCrewMember.id)
  );

  const activeContinent =
    LANGLIA_CONTINENTS.find((c) => c.key === selectedKey) ?? LANGLIA_CONTINENTS[0];

  const astrolabeRotation =
    (constellationAligned ? activeContinent.alignmentAngle : 0) + manualDialOffset;

  function handleContinentKeyDown(
    event: KeyboardEvent<SVGGElement>,
    key: LangliaContinentKey
  ) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelectedKey(key);
    }
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#0e191a] text-[#f5efe3]">
      {/* Deep Midnight-Teal Celestial Vault & Ancient Brass Graticule Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 30% 18%, rgba(212,166,87,0.12), transparent 46%), radial-gradient(circle at 76% 78%, rgba(72,168,148,0.11), transparent 44%), linear-gradient(180deg, #0d181a 0%, #121c1d 48%, #15110d 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="cartographic-grid pointer-events-none fixed inset-0 z-0 opacity-45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, transparent 45%, rgba(9,12,12,0.68) 100%)",
        }}
      />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110d09]/95 to-[#17130e]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              title="컴파즈 세계 지도(지구 · 환성)로 돌아가기"
              className="inline-flex min-w-0 items-center gap-2.5 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3.5 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-display text-[13px] font-bold text-[#f0c97a]">
                  랑글리아 행성 · AI 길드 (워프게이트)
                </span>
                <span className="truncate font-mono text-[10px] tracking-wide text-[#7ee3ca]">
                  LANGLIA PLANET · ANCIENT STONE WARP GATE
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
            aria-label="랑글리아 행성 상단 이동"
            className="flex shrink-0 flex-wrap items-center gap-2"
          >
            <Link
              href="/shelter?from=langlia&return=/langlia"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/55 bg-[#2a1f14]/90 px-3 py-1.5 text-xs font-bold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>✦ 쉘터 소환</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>← 워프게이트로 지구(환성) 귀환</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Hero Banner — Ancient Stone Relic & Planetary Overview */}
        <section className="relative overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#17130e]/95 via-[#141717]/94 to-[#101c1c]/92 p-5 shadow-[0_18px_44px_rgba(0,0,0,0.52)] sm:p-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/80 to-transparent"
          />
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold tracking-wider text-[#f0c97a]">
                  <Orbit className="h-3.5 w-3.5" />
                  SEPARATE PLANET GLOBE · LANGLIA
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#48a894]/45 bg-[#16342e]/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#7ee3ca]">
                  AI 길드 관리 · 고대 석조 워프게이트
                </span>
                {!supabaseConfigured && (
                  <span className="inline-flex items-center rounded-full border border-[#c9b48c]/35 bg-[#2a2117]/80 px-2.5 py-0.5 font-mono text-[10px] text-[#d8c4a0]">
                    OFFLINE PREVIEW
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#f5efe3] sm:text-3xl">
                랑글리아 행성{" "}
                <span className="text-lg font-normal text-[#c9b48c] sm:text-xl">
                  · Langlia Planet
                </span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#dfd3be]">
                아스트롤라베 환성 지하 고대 천문 유적에서 발굴된{" "}
                <strong className="font-semibold text-[#f0c97a]">석조 워프게이트</strong>를
                통해 도달하는 별도의 행성입니다. 언어 모델(Language)의 이름을 품은 이 행성은{" "}
                <strong className="font-semibold text-[#7ee3ca]">AI 길드</strong>가 관리하며,
                머신러닝과 에이전트 아키텍처를 탐구하는 두 대륙이 자리합니다.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#cfc0a6]">
              <div className="rounded-xl border border-[#d4a657]/30 bg-[#1d1610]/85 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#b7a280]">
                  접속 경로
                </div>
                <div className="mt-0.5 font-semibold text-[#f5efe3]">
                  환성 지하 워프게이트 ↔ 랑글리아
                </div>
              </div>
              <div className="rounded-xl border border-[#48a894]/35 bg-[#142524]/85 px-3 py-2">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#90c9bc]">
                  탐험 상태
                </div>
                <div className="mt-0.5 font-semibold text-[#7ee3ca]">
                  {isAuthenticated ? `${displayName} · 관측 중` : "관측 모드 · 2개 대륙 개방 예정"}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Interactive Globe & Continent Briefing */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Column (7 cols): Interactive Langlia Planet Globe & Carved Stone Warp Gate */}
          <div className="flex flex-col rounded-2xl border border-[#d4a657]/40 bg-gradient-to-b from-[#131d1e]/95 via-[#11191a]/95 to-[#16120d]/95 p-4 shadow-[0_18px_40px_rgba(0,0,0,0.48)] sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/25 pb-3">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#c9b48c]">
                  ASTROLABE WARP GATE OBSERVATORY
                </p>
                <h2 className="font-display text-lg font-bold text-[#f5efe3]">
                  랑글리아 별도 행성 지구본
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConstellationAligned((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    constellationAligned
                      ? "border-[#f0c97a]/75 bg-[#332515] text-[#f5e3ba]"
                      : "border-[#d4a657]/35 bg-[#1c1610] text-[#cbb896] hover:border-[#d4a657]/65"
                  }`}
                >
                  <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>
                    {constellationAligned ? "별자리 정렬: 고정" : "별자리 정렬: 수동"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualDialOffset((prev) => (prev + 30) % 360)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#1c1610] px-2.5 py-1.5 text-xs font-semibold text-[#dfd2ba] transition hover:border-[#f0c97a] hover:text-[#f5e3ba]"
                  title="고대 석조 워프게이트 아스트롤라베 눈금 30° 회전"
                >
                  <RotateCw className="h-3.5 w-3.5 text-[#d4a657]" />
                  <span>고리 회전</span>
                </button>
              </div>
            </div>

            {/* Interactive SVG Globe + Carved Limestone Warp Gate */}
            <div className="relative my-3 flex items-center justify-center">
              <svg
                viewBox="0 0 560 540"
                role="img"
                aria-label="고대 석조 워프게이트 고리에 둘러싸인 랑글리아 행성 지구본. 그라디엔트 고원과 오라클 그래프 성채를 선택할 수 있습니다."
                className="h-auto w-full max-w-[520px] select-none"
              >
                <defs>
                  {/* Carved Limestone Stone Ring Gradients */}
                  <radialGradient id="langlia-stone-ring" cx="46%" cy="40%" r="60%">
                    <stop offset="0%" stopColor="#8a7d67" />
                    <stop offset="52%" stopColor="#5d5345" />
                    <stop offset="85%" stopColor="#3f372d" />
                    <stop offset="100%" stopColor="#2c261f" />
                  </radialGradient>

                  {/* Antique Brass Ring Gradient */}
                  <linearGradient id="langlia-brass-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#f0c97a" />
                    <stop offset="48%" stopColor="#b5833c" />
                    <stop offset="100%" stopColor="#7a5422" />
                  </linearGradient>

                  {/* Langlia Planet Ocean Sphere */}
                  <radialGradient id="langlia-planet-sphere" cx="38%" cy="34%" r="68%">
                    <stop offset="0%" stopColor="#274a48" />
                    <stop offset="48%" stopColor="#193332" />
                    <stop offset="82%" stopColor="#112324" />
                    <stop offset="100%" stopColor="#0b1617" />
                  </radialGradient>

                  {/* Subtle Spherical Shading Overlay */}
                  <radialGradient id="langlia-sphere-rim" cx="35%" cy="30%" r="70%">
                    <stop offset="0%" stopColor="rgba(244,230,200,0.14)" />
                    <stop offset="58%" stopColor="rgba(0,0,0,0)" />
                    <stop offset="100%" stopColor="rgba(8,10,10,0.58)" />
                  </radialGradient>

                  {/* Continent 1: Gradientia Highlands Parchment-Ochre Relief */}
                  <linearGradient id="langlia-ml-land" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ebd8b0" />
                    <stop offset="55%" stopColor="#c9a870" />
                    <stop offset="100%" stopColor="#947241" />
                  </linearGradient>

                  {/* Continent 2: Oracle Graph Citadel Patina-Parchment Relief */}
                  <linearGradient id="langlia-agent-land" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#d9ccb0" />
                    <stop offset="52%" stopColor="#a99d7c" />
                    <stop offset="100%" stopColor="#657567" />
                  </linearGradient>

                  <clipPath id="langlia-globe-clip">
                    <circle cx="280" cy="270" r="154" />
                  </clipPath>
                </defs>

                {/* Celestial Vault Star Dots (Warm Parchment Ink Style) */}
                <g aria-hidden="true">
                  {CONSTELLATION_STARS.map((star, idx) => (
                    <circle
                      key={idx}
                      cx={star.cx}
                      cy={star.cy}
                      r={star.r}
                      fill="#f0e2c4"
                      opacity={star.opacity}
                    />
                  ))}
                  {/* Subtle Celestial Compass Axes */}
                  <line
                    x1="280"
                    y1="14"
                    x2="280"
                    y2="526"
                    stroke="#d4a657"
                    strokeOpacity="0.14"
                    strokeDasharray="3 6"
                  />
                  <line
                    x1="24"
                    y1="270"
                    x2="536"
                    y2="270"
                    stroke="#d4a657"
                    strokeOpacity="0.14"
                    strokeDasharray="3 6"
                  />
                </g>

                {/* Ancient Carved Stone Warp Gate Outer Ring */}
                <g aria-hidden="true">
                  {/* Stone Gate Base Ring */}
                  <circle
                    cx="280"
                    cy="270"
                    r="234"
                    fill="none"
                    stroke="url(#langlia-stone-ring)"
                    strokeWidth="34"
                  />
                  {/* Outer & Inner Carved Stone Bevels */}
                  <circle
                    cx="280"
                    cy="270"
                    r="251"
                    fill="none"
                    stroke="#9f8c6c"
                    strokeOpacity="0.5"
                    strokeWidth="1.5"
                  />
                  <circle
                    cx="280"
                    cy="270"
                    r="217"
                    fill="none"
                    stroke="#d4a657"
                    strokeOpacity="0.55"
                    strokeWidth="1.5"
                  />

                  {/* Carved Masonry Stone Block Seams & Brass Zodiac Notches */}
                  {WARP_GATE_DEGREE_TICKS.map((tick) => {
                    const rad = (tick.angle * Math.PI) / 180;
                    const r1 = tick.isMajor ? 217 : 223;
                    const r2 = tick.isMajor ? 251 : 244;
                    const x1 = 280 + Math.cos(rad) * r1;
                    const y1 = 270 + Math.sin(rad) * r1;
                    const x2 = 280 + Math.cos(rad) * r2;
                    const y2 = 270 + Math.sin(rad) * r2;
                    return (
                      <line
                        key={tick.angle}
                        x1={x1}
                        y1={y1}
                        x2={x2}
                        y2={y2}
                        stroke={tick.isMajor ? "#d4a657" : "#252019"}
                        strokeOpacity={tick.isMajor ? "0.62" : "0.65"}
                        strokeWidth={tick.isMajor ? "1.6" : "1.2"}
                      />
                    );
                  })}

                  {/* Four Cardinal Stone Keystone Markers */}
                  {[0, 90, 180, 270].map((deg) => {
                    const rad = ((deg - 90) * Math.PI) / 180;
                    const cx = 280 + Math.cos(rad) * 234;
                    const cy = 270 + Math.sin(rad) * 234;
                    return (
                      <g key={deg}>
                        <circle
                          cx={cx}
                          cy={cy}
                          r="7"
                          fill="#2b2319"
                          stroke="#d4a657"
                          strokeWidth="1.5"
                        />
                        <circle cx={cx} cy={cy} r="2.2" fill="#f0c97a" />
                      </g>
                    );
                  })}
                </g>

                {/* Rotating Brass Astrolabe Alignment Ring */}
                <g
                  style={{
                    transform: `rotate(${astrolabeRotation}deg)`,
                    transformOrigin: "280px 270px",
                    transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                  aria-hidden="true"
                >
                  <circle
                    cx="280"
                    cy="270"
                    r="196"
                    fill="none"
                    stroke="url(#langlia-brass-stroke)"
                    strokeWidth="2.4"
                    strokeOpacity="0.88"
                  />
                  <circle
                    cx="280"
                    cy="270"
                    r="186"
                    fill="none"
                    stroke="#d4a657"
                    strokeWidth="1"
                    strokeOpacity="0.45"
                    strokeDasharray="4 5"
                  />
                  {/* Brass Pointer Needle at Top of Astrolabe Ring */}
                  <polygon
                    points="280,63 273,82 287,82"
                    fill="#f0c97a"
                    stroke="#5a3f18"
                    strokeWidth="1"
                  />
                  {/* Opposite Counterweight Finial */}
                  <circle
                    cx="280"
                    cy="466"
                    r="5.5"
                    fill="#261d14"
                    stroke="#d4a657"
                    strokeWidth="1.5"
                  />
                  {/* Constellation Engraving Arc on the Astrolabe */}
                  <path
                    d="M 118 164 L 138 134 L 172 114 L 204 94"
                    fill="none"
                    stroke="#f0c97a"
                    strokeWidth="1.1"
                    strokeOpacity="0.65"
                  />
                  {[
                    [118, 164],
                    [138, 134],
                    [172, 114],
                    [204, 94],
                  ].map(([sx, sy], i) => (
                    <circle key={i} cx={sx} cy={sy} r="2.4" fill="#f5e3ba" />
                  ))}
                  <path
                    d="M 358 446 L 392 426 L 424 398 L 444 364"
                    fill="none"
                    stroke="#7ee3ca"
                    strokeWidth="1.1"
                    strokeOpacity="0.65"
                  />
                  {[
                    [358, 446],
                    [392, 426],
                    [424, 398],
                    [444, 364],
                  ].map(([sx, sy], i) => (
                    <circle key={i} cx={sx} cy={sy} r="2.4" fill="#7ee3ca" />
                  ))}
                </g>

                {/* Separate Planet Globe of Langlia */}
                <g>
                  {/* Planet Base Sphere */}
                  <circle
                    cx="280"
                    cy="270"
                    r="154"
                    fill="url(#langlia-planet-sphere)"
                    stroke="#d4a657"
                    strokeWidth="2.2"
                  />

                  {/* Clipped Planetary Graticule & Continents */}
                  <g clipPath="url(#langlia-globe-clip)">
                    {/* Engraved Longitude & Latitude Arcs */}
                    <g stroke="#d4a657" strokeOpacity="0.18" fill="none" strokeWidth="1">
                      <ellipse cx="280" cy="270" rx="154" ry="44" />
                      <ellipse cx="280" cy="270" rx="154" ry="96" />
                      <ellipse cx="280" cy="270" rx="52" ry="154" />
                      <ellipse cx="280" cy="270" rx="108" ry="154" />
                      <line x1="126" y1="270" x2="434" y2="270" />
                      <line x1="280" y1="116" x2="280" y2="424" />
                    </g>

                    {/* Faint Ancient Sea Route Between the Two Continents */}
                    <path
                      d="M 248 242 Q 282 268 302 288"
                      fill="none"
                      stroke="#f0c97a"
                      strokeOpacity="0.45"
                      strokeWidth="1.4"
                      strokeDasharray="4 4"
                    />

                    {/* Continent 1: 그라디엔트 고원 (Gradientia Highlands · ML) */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="그라디엔트 고원 선택 — 머신러닝 대륙, 멘토 데센"
                      aria-pressed={selectedKey === "ml"}
                      onClick={() => setSelectedKey("ml")}
                      onKeyDown={(e) => handleContinentKeyDown(e, "ml")}
                      className="cursor-pointer focus:outline-none"
                    >
                      {/* Selection Halo Ring (Brass Ink, Not Neon) */}
                      {selectedKey === "ml" && (
                        <path
                          d="M 152 212 C 158 174, 198 148, 240 156 C 272 162, 286 188, 276 218 C 266 244, 244 260, 214 262 C 178 264, 147 244, 152 212 Z"
                          fill="none"
                          stroke="#f0c97a"
                          strokeWidth="6"
                          strokeOpacity="0.34"
                        />
                      )}
                      {/* Highland Plateau Silhouette */}
                      <path
                        d="M 152 212 C 158 174, 198 148, 240 156 C 272 162, 286 188, 276 218 C 266 244, 244 260, 214 262 C 178 264, 147 244, 152 212 Z"
                        fill="url(#langlia-ml-land)"
                        stroke={selectedKey === "ml" ? "#f5e3ba" : "#8f6b3e"}
                        strokeWidth={selectedKey === "ml" ? "2.4" : "1.5"}
                      />
                      {/* Terraced Highland Contour Lines */}
                      <path
                        d="M 176 210 C 184 186, 214 172, 240 180 C 258 186, 260 208, 248 224 C 234 242, 186 238, 176 210 Z"
                        fill="none"
                        stroke="#6f5129"
                        strokeOpacity="0.55"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M 196 206 C 204 192, 224 188, 236 196 C 244 202, 238 218, 224 222 C 208 226, 192 216, 196 206 Z"
                        fill="#f5e6c8"
                        fillOpacity="0.45"
                        stroke="#6f5129"
                        strokeOpacity="0.5"
                        strokeWidth="1"
                      />
                      {/* Highland Observatory Pin */}
                      <circle
                        cx="218"
                        cy="204"
                        r="5.5"
                        fill="#2a1d11"
                        stroke="#f0c97a"
                        strokeWidth="1.8"
                      />
                      <circle cx="218" cy="204" r="2" fill="#f0c97a" />
                      {/* Label Plate */}
                      <rect
                        x="156"
                        y="267"
                        width="116"
                        height="22"
                        rx="6"
                        fill="#18120c"
                        fillOpacity="0.88"
                        stroke={selectedKey === "ml" ? "#f0c97a" : "#8c734c"}
                        strokeWidth="1.2"
                      />
                      <text
                        x="214"
                        y="281.5"
                        textAnchor="middle"
                        fill={selectedKey === "ml" ? "#f5e3ba" : "#dfd2ba"}
                        fontSize="11"
                        fontWeight="700"
                      >
                        그라디엔트 고원
                      </text>
                    </g>

                    {/* Continent 2: 오라클 그래프 성채 (Oracle Graph Citadel · Agent) */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="오라클 그래프 성채 선택 — LangChain 및 LangGraph 신대륙, 멘토 아리아"
                      aria-pressed={selectedKey === "agent"}
                      onClick={() => setSelectedKey("agent")}
                      onKeyDown={(e) => handleContinentKeyDown(e, "agent")}
                      className="cursor-pointer focus:outline-none"
                    >
                      {selectedKey === "agent" && (
                        <path
                          d="M 294 282 C 314 258, 360 250, 392 272 C 418 290, 418 334, 392 362 C 366 388, 322 392, 294 370 C 270 350, 274 306, 294 282 Z"
                          fill="none"
                          stroke="#7ee3ca"
                          strokeWidth="6"
                          strokeOpacity="0.32"
                        />
                      )}
                      {/* Citadel New Continent Silhouette */}
                      <path
                        d="M 294 282 C 314 258, 360 250, 392 272 C 418 290, 418 334, 392 362 C 366 388, 322 392, 294 370 C 270 350, 274 306, 294 282 Z"
                        fill="url(#langlia-agent-land)"
                        stroke={selectedKey === "agent" ? "#7ee3ca" : "#6c7b6f"}
                        strokeWidth={selectedKey === "agent" ? "2.4" : "1.5"}
                      />
                      {/* Engraved Brass Graph-Node Citadel Pattern */}
                      <g stroke="#283935" strokeWidth="1.3" strokeOpacity="0.72">
                        <line x1="322" y1="304" x2="358" y2="294" />
                        <line x1="358" y1="294" x2="380" y2="328" />
                        <line x1="322" y1="304" x2="342" y2="344" />
                        <line x1="342" y1="344" x2="380" y2="328" />
                        <line x1="358" y1="294" x2="342" y2="344" />
                      </g>
                      {[
                        [322, 304],
                        [358, 294],
                        [380, 328],
                        [342, 344],
                      ].map(([nx, ny], idx) => (
                        <circle
                          key={idx}
                          cx={nx}
                          cy={ny}
                          r={idx === 1 ? 4.8 : 3.4}
                          fill="#1c2a27"
                          stroke="#7ee3ca"
                          strokeWidth="1.5"
                        />
                      ))}
                      {/* Label Plate */}
                      <rect
                        x="275"
                        y="386"
                        width="126"
                        height="22"
                        rx="6"
                        fill="#141d1c"
                        fillOpacity="0.9"
                        stroke={selectedKey === "agent" ? "#7ee3ca" : "#6c8c84"}
                        strokeWidth="1.2"
                      />
                      <text
                        x="338"
                        y="400.5"
                        textAnchor="middle"
                        fill={selectedKey === "agent" ? "#b7f3e4" : "#d8e6e2"}
                        fontSize="11"
                        fontWeight="700"
                      >
                        오라클 그래프 성채
                      </text>
                    </g>

                    {/* Spherical Rim Shading */}
                    <circle
                      cx="280"
                      cy="270"
                      r="154"
                      fill="url(#langlia-sphere-rim)"
                      pointerEvents="none"
                    />
                  </g>

                  {/* Engraved Inner Brass Rim */}
                  <circle
                    cx="280"
                    cy="270"
                    r="154"
                    fill="none"
                    stroke="url(#langlia-brass-stroke)"
                    strokeWidth="2.4"
                    pointerEvents="none"
                  />
                </g>

                {/* Bottom Carved Inscription */}
                <text
                  x="280"
                  y="532"
                  textAnchor="middle"
                  fill="#c9b48c"
                  fontSize="10.5"
                  fontFamily="monospace"
                  letterSpacing="2"
                >
                  WARP GATE · LANGLIA CELESTIAL SPHERE
                </text>
              </svg>
            </div>

            {/* Quick Continent Selector Pills */}
            <div className="mt-1 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {LANGLIA_CONTINENTS.map((continent) => {
                const isSelected = continent.key === selectedKey;
                const Icon = continent.key === "ml" ? Mountain : Network;
                return (
                  <button
                    key={continent.key}
                    type="button"
                    onClick={() => setSelectedKey(continent.key)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? "border-[#f0c97a]/80 bg-[#2a2015] shadow-sm"
                        : "border-[#d4a657]/25 bg-[#17130e]/85 hover:border-[#d4a657]/55 hover:bg-[#211a12]"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          borderColor: `${continent.accentHex}70`,
                          backgroundColor: `${continent.accentHex}1f`,
                          color: continent.accentHex,
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-display text-sm font-bold text-[#f5efe3]">
                          {continent.name}
                        </div>
                        <div className="truncate text-[11px] text-[#bfb095]">
                          {continent.terrain} · 멘토 {continent.mentor.name}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#d4a657]/40 bg-[#1a140e] px-2 py-0.5 font-mono text-[10px] text-[#e6cf9f]">
                      {continent.statusLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column (5 cols): Selected Continent Briefing & Mentor Card */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <article className="flex flex-1 flex-col rounded-2xl border border-[#d4a657]/40 bg-gradient-to-b from-[#1a140e]/95 to-[#14110d]/95 p-5 shadow-[0_18px_40px_rgba(0,0,0,0.48)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#f0c97a]">
                  <MapPin className="h-3 w-3" />
                  {activeContinent.coordinateLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/40 bg-[#291f14] px-2.5 py-0.5 text-[11px] font-semibold text-[#f0c97a]">
                  <Lock className="h-3 w-3" />
                  {activeContinent.statusLabel}
                </span>
              </div>

              <div className="mt-3">
                <h2 className="font-display text-2xl font-bold text-[#f5efe3]">
                  {activeContinent.name}
                </h2>
                <p className="mt-0.5 font-mono text-xs text-[#b8a586]">
                  {activeContinent.englishName} · 지형: {activeContinent.terrain} ·{" "}
                  {activeContinent.guildName}
                </p>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#dfd3be]">
                {activeContinent.summary}
              </p>

              {/* Curriculum Preview */}
              <div className="mt-4 rounded-xl border border-[#d4a657]/25 bg-[#130f0b]/85 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f0c97a]">
                    <BookOpen className="h-3.5 w-3.5" />
                    커리큘럼 미리보기
                  </span>
                  <span className="font-mono text-[10px] text-[#7ee3ca]">
                    {activeContinent.constellationName}
                  </span>
                </div>
                <p className="mt-1.5 text-xs font-semibold text-[#ede2cc]">
                  {activeContinent.curriculumHeadline}
                </p>
                <ul className="mt-2.5 space-y-2">
                  {activeContinent.curriculumModules.map((mod) => (
                    <li
                      key={mod.title}
                      className="rounded-lg border border-[#d4a657]/18 bg-[#1b150f]/80 px-3 py-2"
                    >
                      <div className="text-xs font-bold text-[#f5e7cb]">{mod.title}</div>
                      <div className="mt-0.5 text-[11px] leading-relaxed text-[#bfb095]">
                        {mod.detail}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Mentor Card */}
              <div className="mt-4 rounded-xl border border-[#48a894]/35 bg-gradient-to-br from-[#142423]/90 to-[#18140f]/95 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-bold text-[#f5efe3]">
                        멘토 {activeContinent.mentor.name}
                      </span>
                      <span className="rounded border border-[#48a894]/45 bg-[#16342e]/85 px-1.5 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                        {activeContinent.mentor.id}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs font-semibold text-[#d4a657]">
                      {activeContinent.mentor.role}
                    </p>
                  </div>
                  <ScrollText className="h-5 w-5 shrink-0 text-[#d4a657]/80" />
                </div>

                <p className="mt-2 text-[11px] text-[#a7c7be]">
                  전문 분야: {activeContinent.mentor.specialty}
                </p>

                <blockquote className="mt-3 rounded-lg border-l-2 border-[#d4a657] bg-[#120e0a]/80 px-3 py-2.5 text-xs italic leading-relaxed text-[#f2e5cb]">
                  <span className="inline-flex items-start gap-1.5">
                    <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4a657]" />
                    <span>“{activeContinent.mentor.quote}”</span>
                  </span>
                </blockquote>
              </div>
            </article>

            {/* Planet Mascot · Rekcah Welcoming Partner Card (Llama) */}
            {langliaMascot && (
              <div className="rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#132423]/95 via-[#171614]/95 to-[#1a140e]/95 p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
                <div className="flex items-start gap-3.5">
                  <div className="relative flex h-20 w-20 sm:h-24 sm:w-24 shrink-0 items-center justify-center rounded-xl border border-[#d4a657]/35 bg-[#121f1f]/90 p-1.5">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-2 rounded-full bg-[#d4a657]/18 blur-md"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={langliaMascot.image}
                      alt={`랑글리아 행성 마스코트 ${langliaMascot.name}`}
                      className="relative z-10 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(0,0,0,0.55)]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#261d13] px-2 py-0.5 font-mono text-[10px] font-bold text-[#f0c97a]">
                        <Sparkles className="h-3 w-3" />
                        행성 마스코트 · 리카호 마중 파트너
                      </span>
                      {isLlamaBoarded ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/60 bg-[#14332c] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9cf0da]">
                          <CheckCircle2 className="h-3 w-3" />
                          리카호 승선 완료
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1711] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#d4c4a8]">
                          <Ship className="h-3 w-3 text-[#f0c97a]" />
                          랑글리아 행성 마스터 달성 시 리카호 승선
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-[#f5efe3]">
                      {langliaMascot.name}{" "}
                      <span className="text-xs font-normal text-[#c9b48c]">
                        · {langliaMascot.species}
                      </span>
                    </h3>
                    <blockquote className="mt-1.5 rounded-lg border-l-2 border-[#48a894] bg-[#120e0a]/85 px-2.5 py-1.5 text-xs leading-relaxed text-[#dffaf3]">
                      “{isLlamaBoarded && langliaCrewMember ? langliaCrewMember.boardingLine : langliaMascot.greeting}”
                    </blockquote>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      {isLlamaBoarded ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-[#7ee3ca]">
                          <Ship className="h-3.5 w-3.5" />
                          <span>리카호 선원으로 함께 항해 중 ({crew.boardedCount}/{crew.totalCount})</span>
                        </span>
                      ) : (
                        <>
                          <span className="text-[#c9b48c]">
                            AI 길드 장인 인증을 획득하면 승선합니다.
                          </span>
                          <Link
                            href="/guilds"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a]/55 bg-[#2a1f12] px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#3a2a17]"
                          >
                            <span>장인 시험장 (/guilds)</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Bottom Lore Section: Comparison Table & Earth Distinction */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Comparison Table: 쉘터(성좌의 틈) vs 랑글리아 행성 */}
          <div className="rounded-2xl border border-[#d4a657]/35 bg-[#16120d]/92 p-5 shadow-[0_14px_32px_rgba(0,0,0,0.42)] lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#b7a280]">
                  COSMOGRAPHY COMPARISON · 12-LANGLIA
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-[#f5efe3]">
                  쉘터(성좌의 틈) vs 랑글리아 행성
                </h2>
              </div>
              <Link
                href="/shelter?from=langlia&return=/langlia"
                className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/40 bg-[#251c12] px-2.5 py-1 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>귀환 포털로 쉘터 이동</span>
              </Link>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#d4a657]/30 bg-[#211912]/85 text-[#f0c97a]">
                    <th className="px-3 py-2.5 font-semibold">구분</th>
                    <th className="px-3 py-2.5 font-semibold">쉘터 (성좌의 틈)</th>
                    <th className="px-3 py-2.5 font-semibold">랑글리아 행성</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#d4a657]/15">
                  {SHELTER_VS_LANGLIA_ROWS.map((row) => (
                    <tr key={row.category} className="hover:bg-[#1f1811]/60">
                      <th className="whitespace-nowrap px-3 py-2.5 font-semibold text-[#e8d9be]">
                        {row.category}
                      </th>
                      <td className="px-3 py-2.5 text-[#cbbca1]">{row.shelter}</td>
                      <td className="px-3 py-2.5 font-medium text-[#7ee3ca]">
                        {row.langlia}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#bfb095]">
              랑글리아 행성에 머무는 동안에도 상단의{" "}
              <strong className="text-[#f0c97a]">✦ 쉘터 소환</strong> 버튼으로 귀환 포털을
              열어 쉘터에서 힌트와 서재를 정리한 뒤 다시 랑글리아로 돌아올 수 있습니다.
            </p>
          </div>

          {/* Ancient Stone Relic Lore & Earth Data Continent Notice */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#d4a657]/35 bg-[#16120d]/92 p-5 shadow-[0_14px_32px_rgba(0,0,0,0.42)]">
              <div className="flex items-center gap-2 text-[#f0c97a]">
                <Layers className="h-4 w-4" />
                <h3 className="font-display text-base font-bold text-[#f5efe3]">
                  고대 석조 워프게이트의 정체
                </h3>
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#d7cab3]">
                워프게이트는 미래 기술이 아니라 아주 오래전 문명이 남긴{" "}
                <strong className="text-[#f0c97a]">고대 천문 유물</strong>입니다. 별자리
                문양이 새겨진 거대한 석조 고리는 아스트롤라베 환성 지하 유적에서 발굴되었으며,
                아스트롤라베 눈금으로 랑글리아의 별자리를 맞추면 행성 간 통로가 열립니다.
              </p>
            </div>

            <div className="rounded-2xl border border-[#48a894]/40 bg-gradient-to-br from-[#132423]/92 to-[#16120d]/92 p-5 shadow-[0_14px_32px_rgba(0,0,0,0.42)]">
              <div className="flex items-center gap-2 text-[#7ee3ca]">
                <Globe className="h-4 w-4" />
                <h3 className="font-display text-base font-bold text-[#f5efe3]">
                  데이터 분석(메트리카 평원)은 지구에 남습니다
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#cfe0db]">
                통계·SQL·데이터 시각화·A/B 테스트를 다루는{" "}
                <strong className="text-[#f5efe3]">메트리카 평원</strong>은 랑글리아가 아닌
                지구(물질계)의 <strong className="text-[#7ee3ca]">로지카 해</strong> 권역에
                자리합니다.
              </p>
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <Link
                  href="/data"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e] px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1d453d]"
                >
                  <span>로지카 해 · 메트리카 평원 (/data)</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#231b12] px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition hover:border-[#f0c97a]"
                >
                  <span>지구 세계 지도 보기</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

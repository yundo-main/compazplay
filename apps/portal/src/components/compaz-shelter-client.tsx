"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Copy,
  Eye,
  EyeOff,
  Footprints,
  KeyRound,
  LampDesk,
  Map,
  RotateCcw,
  Search,
  Sparkles,
  Terminal,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import type { RealmUnitRow } from "@/lib/realm-control";
import {
  SHELTER_HINTS,
  SHELTER_REALMS,
  SHELTER_SYMPTOMS,
  filterShelterHints,
  getShelterRealmMeta,
  type ShelterHintCard,
  type ShelterRealmId,
} from "@/lib/shelter-hints";

interface CompazShelterClientProps {
  userEmail: string;
  initialRealm: ShelterRealmId;
  summonedFromRealm: ShelterRealmId;
  initialQuery: string;
  returnUrl: string | null;
  customUnits?: readonly RealmUnitRow[];
}

const STEP_LABELS = [
  { level: 1, title: "1단계 · 방향 잡기", tone: "text-[#f0c97a] border-[#f0c97a]/35 bg-[#d4a657]/12" },
  { level: 2, title: "2단계 · 핵심 원리", tone: "text-[#7ee3ca] border-[#7ee3ca]/35 bg-[#48a894]/12" },
  { level: 3, title: "3단계 · 결정적 실마리", tone: "text-[#9fd8ff] border-[#7bd3f6]/35 bg-[#7bd3f6]/12" },
] as const;

export function CompazShelterClient({
  userEmail,
  initialRealm,
  summonedFromRealm,
  initialQuery,
  returnUrl,
  customUnits = [],
}: CompazShelterClientProps) {
  const [selectedRealm, setSelectedRealm] = useState<ShelterRealmId>(initialRealm);
  const [selectedSymptom, setSelectedSymptom] = useState<string>("");
  const [query, setQuery] = useState<string>(initialQuery);
  const [revealedLevels, setRevealedLevels] = useState<Record<string, number>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const summonedMeta = getShelterRealmMeta(summonedFromRealm);
  const activeRealmMeta = getShelterRealmMeta(selectedRealm);

  const filteredHints = useMemo(
    () =>
      filterShelterHints({
        realm: selectedRealm,
        symptom: selectedSymptom || null,
        query,
      }),
    [selectedRealm, selectedSymptom, query]
  );

  const adminGuides = useMemo(() => {
    return customUnits
      .filter((u) => u.unit_type === "guide" && (u.effective_visible ?? u.is_visible))
      .sort((a, b) => a.sort_order - b.sort_order);
  }, [customUnits]);

  const realmCounts = useMemo(() => {
    const map: Record<ShelterRealmId, number> = {
      all: SHELTER_HINTS.length,
      nearfield: 0,
      ping9: 0,
      linux: 0,
      sw: 0,
      data: 0,
    };
    for (const card of SHELTER_HINTS) {
      map[card.realm] += 1;
    }
    return map;
  }, []);

  function getCardRevealLevel(cardId: string): number {
    return revealedLevels[cardId] ?? 1;
  }

  function revealNextStep(cardId: string) {
    setRevealedLevels((prev) => {
      const current = prev[cardId] ?? 1;
      return { ...prev, [cardId]: Math.min(3, current + 1) };
    });
  }

  function toggleAllSteps(cardId: string) {
    setRevealedLevels((prev) => {
      const current = prev[cardId] ?? 1;
      return { ...prev, [cardId]: current >= 3 ? 1 : 3 };
    });
  }

  async function handleCopyCommand(card: ShelterHintCard) {
    if (!card.quickCommand) return;
    try {
      await navigator.clipboard.writeText(card.quickCommand);
      setCopiedId(card.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === card.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  }

  function handleReturnToExpedition() {
    if (!returnUrl) return;
    // 다른 대륙 탭에서 소환(새 탭)된 경우, 기존 탐험 탭의 실습 상태를 유지한 채 돌아가기 위해 창 닫기 시도 후 폴백 이동
    if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
      try {
        window.opener.focus();
        window.close();
        return;
      } catch {
        // Cross-origin opener focus/close blocked — fall back to direct navigation
      }
    }
    window.location.assign(returnUrl);
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#0f0c09] text-[#f5efe3]">
      {/* Background Atlas Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-20"
        style={{
          backgroundImage: "url('/images/portal-world-map.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "saturate(0.75) brightness(0.55)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(212,166,87,0.16), transparent 46%), linear-gradient(180deg, rgba(15,12,9,0.78) 0%, rgba(15,12,9,0.95) 55%, rgba(12,9,7,0.99) 100%)",
        }}
      />

      {/* Top Navigation HUD */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/30 bg-[#120d0a]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex flex-col leading-tight">
                <span className="font-display text-[13px] font-bold text-[#f0c97a]">
                  컴파즈 쉘터
                </span>
                <span className="text-[10px] text-[#b8a58b]">
                  별도 차원 · 쉼터 &amp; 3단계 힌트 공간
                </span>
              </span>
            </Link>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/25 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-[#d9c8ae]">
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span className="max-w-[180px] truncate">{userEmail}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {returnUrl && (
              <button
                type="button"
                onClick={handleReturnToExpedition}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#d4a657] to-[#8a5d22] px-3 py-1.5 text-xs font-bold text-[#140e08] shadow-[0_6px_20px_rgba(212,166,87,0.3)] transition hover:brightness-110 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>
                  {summonedMeta ? `${summonedMeta.shortName}로 복귀` : "탐험지로 복귀"}
                </span>
              </button>
            )}
            <Link
              href="/expedition/nearfield"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#d4a657]/12 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/22"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>근교 답사</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.05] px-2.5 py-1.5 text-xs font-semibold text-[#efe6d6] transition hover:border-[#d4a657]/55 hover:bg-white/[0.1]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>대륙 지도</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Summon Context Banner when invoked mid-expedition */}
        {summonedMeta && (
          <section className="flex flex-col gap-3 rounded-2xl border border-[#f0c97a]/45 bg-gradient-to-r from-[#241a10]/95 via-[#1a130d]/95 to-[#14191b]/95 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/50 bg-[#d4a657]/18 text-[#f0c97a]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#f0c97a]">
                  PORTAL SUMMON · 탐험 중 쉘터 소환됨
                </p>
                <h2 className="mt-0.5 font-display text-base font-bold text-[#fff5df] sm:text-lg">
                  <span style={{ color: summonedMeta.accentColor }}>
                    {summonedMeta.name}
                  </span>
                  에서 힌트를 찾으러 오셨군요.
                </h2>
                <p className="mt-0.5 text-xs text-[#cbb89b]">
                  아래 단계별 힌트를 확인하고 준비되면 버튼 하나로 직전 탐험지로 돌아가실 수 있습니다.
                </p>
              </div>
            </div>

            {returnUrl && (
              <button
                type="button"
                onClick={handleReturnToExpedition}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#d4a657]/20 px-4 py-2.5 text-xs font-bold text-[#fff3d2] transition hover:bg-[#d4a657]/35 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{summonedMeta.shortName}로 바로 복귀</span>
              </button>
            )}
          </section>
        )}

        {/* Sanctuary Hero + Orion Guide + Search */}
        <section className="grid gap-4 rounded-2xl border border-[#d4a657]/35 bg-[#16110d]/92 p-5 shadow-[0_18px_48px_rgba(0,0,0,0.5)] lg:grid-cols-[1.25fr_0.95fr]">
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/40 bg-[#d4a657]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                <LampDesk className="h-3.5 w-3.5" />
                <span>COMPAZ SHELTER · 세계 밖 별도 차원의 안식처</span>
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#fff6e3] sm:text-3xl">
                탐험 중 막혔을 때 소환하는{" "}
                <span className="text-[#f0c97a]">컴파즈 쉘터</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#cbb99e]">
                정답을 바로 스포일러하지 않고{" "}
                <strong className="text-[#f5efe3]">1단계 방향 → 2단계 핵심 원리 → 3단계 결정적 실마리</strong>{" "}
                순서로 필요한 만큼만 힌트를 열어볼 수 있습니다.
              </p>
            </div>

            {/* Search Input */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#b8a58b]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="막힌 명령어·증상 검색 (예: ping, DNS, chmod, grep, 중앙값, ACL...)"
                  className="w-full rounded-xl border border-[#d4a657]/35 bg-[#0e0a07]/90 py-2.5 pl-10 pr-20 text-sm text-[#f5efe3] placeholder:text-[#8f7c64] focus:border-[#f0c97a] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-white/15 bg-white/5 px-2 py-1 text-[11px] text-[#d5c3a7] hover:bg-white/10 cursor-pointer"
                  >
                    지우기
                  </button>
                )}
              </div>

              {/* Symptom Quick Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-[#a59177]">
                  상황별 빠른 찾기:
                </span>
                {SHELTER_SYMPTOMS.map((chip) => {
                  const active = selectedSymptom === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        setSelectedSymptom((prev) => (prev === chip.id ? "" : chip.id))
                      }
                      title={chip.description}
                      className={
                        active
                          ? "rounded-full border border-[#f0c97a] bg-[#d4a657]/25 px-2.5 py-1 text-[11.5px] font-bold text-[#fff4d6] transition cursor-pointer"
                          : "rounded-full border border-[#d4a657]/25 bg-white/[0.04] px-2.5 py-1 text-[11.5px] font-medium text-[#d4c2a7] transition hover:border-[#d4a657]/55 hover:bg-white/[0.08] cursor-pointer"
                      }
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Orion Chief Guide Card */}
          <div className="relative flex items-end gap-3 overflow-hidden rounded-xl border border-[#d4a657]/30 bg-gradient-to-br from-[#231911]/95 via-[#18120d]/95 to-[#120e0a]/95 p-4">
            <img
              src="/images/guide-orion.png"
              alt="오리온 컴파즈 쉘터 수석 안내관"
              className="h-36 w-28 shrink-0 object-contain object-bottom drop-shadow-[0_10px_22px_rgba(0,0,0,0.7)] sm:h-40 sm:w-32"
            />
            <div className="flex flex-col justify-between gap-2 pb-1">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                    수석 안내관
                  </span>
                  <strong className="font-display text-sm text-[#fff6e3]">
                    오리온 (Orion)
                  </strong>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#e6dac6]">
                  {activeRealmMeta
                    ? `“${activeRealmMeta.name}에서 잠시 숨을 고르러 오셨군요. ${activeRealmMeta.mentorName} 교관이 남겨둔 힌트 두루마리를 단계별로 펼쳐보세요.”`
                    : "“탐험 중 막히는 것은 자연스러운 일입니다. 쉘터에서 방향 힌트 하나만 얻어 다시 현장으로 돌아가면 실력이 가장 빠르게 자랍니다.”"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-md border border-[#d4a657]/25 bg-black/30 px-2 py-0.5 text-[10.5px] text-[#cbb99e]">
                  총 {SHELTER_HINTS.length}개 현장 힌트
                </span>
                <span className="rounded-md border border-[#48a894]/35 bg-[#48a894]/12 px-2 py-0.5 text-[10.5px] text-[#7ee3ca]">
                  3단계 스포일러 보호
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Realm Selector Tabs */}
        <section aria-label="대륙별 힌트 서가 선택" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedRealm("all")}
            className={
              selectedRealm === "all"
                ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#fff4d6] shadow-sm transition cursor-pointer"
                : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/25 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#cbb99e] transition hover:border-[#d4a657]/55 hover:text-[#f5efe3] cursor-pointer"
            }
          >
            <span>전체 서가</span>
            <span className="rounded-full bg-black/35 px-1.5 py-0.5 font-mono text-[10px]">
              {realmCounts.all}
            </span>
          </button>

          {SHELTER_REALMS.map((realm) => {
            const active = selectedRealm === realm.id;
            return (
              <button
                key={realm.id}
                type="button"
                onClick={() => setSelectedRealm(realm.id)}
                className={
                  active
                    ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#fff4d6] shadow-sm transition cursor-pointer"
                    : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/25 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#cbb99e] transition hover:border-[#d4a657]/55 hover:text-[#f5efe3] cursor-pointer"
                }
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: realm.accentColor }}
                />
                <span>{realm.shortName}</span>
                <span className="rounded-full bg-black/35 px-1.5 py-0.5 font-mono text-[10px]">
                  {realmCounts[realm.id]}
                </span>
              </button>
            );
          })}
        </section>

        {/* Active Realm Header Bar */}
        {activeRealmMeta && (
          <div className="flex flex-col gap-2 rounded-xl border border-[#d4a657]/25 bg-[#15100c]/85 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeRealmMeta.accentColor }}
              />
              <div>
                <strong className="text-sm text-[#fff4d6]">
                  {activeRealmMeta.name}
                </strong>
                <span className="ml-2 text-xs text-[#b8a58b]">
                  {activeRealmMeta.summary}
                </span>
              </div>
            </div>
            {activeRealmMeta.directUrl.startsWith("/") ? (
              <Link
                href={activeRealmMeta.directUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#d4a657]/12 px-3 py-1.5 text-xs font-bold text-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기</span>
              </Link>
            ) : (
              <a
                href={activeRealmMeta.directUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#d4a657]/12 px-3 py-1.5 text-xs font-bold text-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기 ↗</span>
              </a>
            )}
          </div>
        )}

        {/* Hint Cards Grid */}
        {filteredHints.length === 0 ? (
          <div className="rounded-2xl border border-[#d4a657]/25 bg-[#16110d]/90 p-10 text-center">
            <p className="font-display text-base font-bold text-[#f0c97a]">
              조건에 맞는 힌트 두루마리를 찾지 못했습니다.
            </p>
            <p className="mt-1.5 text-xs text-[#b8a58b]">
              검색어를 짧게 줄이거나 대륙 필터를 ‘전체 서가’로 넓혀서 다시 살펴보세요.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedRealm("all");
                setSelectedSymptom("");
                setQuery("");
              }}
              className="mt-4 rounded-lg border border-[#d4a657]/50 bg-[#d4a657]/18 px-3.5 py-2 text-xs font-bold text-[#fff3d2] hover:bg-[#d4a657]/30 cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <section
            aria-label="단계별 힌트 두루마리"
            className="grid gap-4 md:grid-cols-2"
          >
            {filteredHints.map((card) => {
              const meta = getShelterRealmMeta(card.realm);
              const level = getCardRevealLevel(card.id);
              const allOpen = level >= 3;

              return (
                <article
                  key={card.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#d4a657]/30 bg-[#17120e]/94 p-5 shadow-[0_12px_32px_rgba(0,0,0,0.4)] transition hover:border-[#d4a657]/55"
                >
                  <div className="space-y-3">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {meta && (
                          <span
                            className="rounded-md border px-2 py-0.5 text-[10.5px] font-bold"
                            style={{
                              borderColor: `${meta.accentColor}55`,
                              backgroundColor: `${meta.accentColor}16`,
                              color: meta.accentColor,
                            }}
                          >
                            {meta.shortName}
                          </span>
                        )}
                        <span className="rounded-md border border-white/15 bg-white/[0.05] px-2 py-0.5 text-[10.5px] font-semibold text-[#d6c4a8]">
                          {card.badge}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleAllSteps(card.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-[10.5px] font-semibold text-[#cbb99e] transition hover:border-[#d4a657]/50 hover:text-[#fff3d2] cursor-pointer"
                      >
                        {allOpen ? (
                          <>
                            <EyeOff className="h-3 w-3" />
                            <span>접기</span>
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" />
                            <span>전체 열기</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div>
                      <h3 className="font-display text-base font-bold leading-snug text-[#fff6e3]">
                        {card.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#b8a58b]">
                        Q. {card.question}
                      </p>
                    </div>

                    {/* 3 Progressive Steps */}
                    <div className="space-y-2 pt-1">
                      {STEP_LABELS.map((stepMeta, idx) => {
                        const isRevealed = level >= stepMeta.level;
                        return (
                          <div
                            key={stepMeta.level}
                            className={
                              isRevealed
                                ? "rounded-xl border border-[#d4a657]/22 bg-[#0e0a07]/85 p-3"
                                : "rounded-xl border border-dashed border-white/12 bg-black/25 px-3 py-2.5"
                            }
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${stepMeta.tone}`}
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>{stepMeta.title}</span>
                              </span>
                              {!isRevealed && stepMeta.level === level + 1 && (
                                <button
                                  type="button"
                                  onClick={() => revealNextStep(card.id)}
                                  className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#fff3d2] transition hover:bg-[#d4a657]/32 cursor-pointer"
                                >
                                  힌트 열기
                                </button>
                              )}
                            </div>

                            {isRevealed ? (
                              <p className="mt-2 text-xs leading-relaxed text-[#ece1cf]">
                                {card.steps[idx]}
                              </p>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[#7c6c58]">
                                {stepMeta.level === level + 1
                                  ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인하세요."
                                  : "이전 단계 힌트를 먼저 확인하면 열 수 있습니다."}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Command & Mentor Note when Step 3 unlocked */}
                    {level >= 3 && card.quickCommand && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#7ee3ca]/30 bg-[#0b1412]/90 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#7ee3ca]" />
                          <code className="truncate font-mono text-[11.5px] text-[#bdf5e5]">
                            {card.quickCommand}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(card)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#7ee3ca]/35 bg-[#48a894]/15 px-2 py-1 text-[10.5px] font-semibold text-[#7ee3ca] hover:bg-[#48a894]/30 cursor-pointer"
                        >
                          {copiedId === card.id ? (
                            <>
                              <Check className="h-3 w-3" />
                              <span>복사됨</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>복사</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Mentor Footnote */}
                  <div className="flex items-center justify-between gap-2 border-t border-[#d4a657]/18 pt-3 text-[11.5px]">
                    <p className="text-[#c5b296]">
                      <strong className="text-[#f0c97a]">{card.mentorName}</strong>:{" "}
                      “{card.mentorNote}”
                    </p>
                    {level < 3 && (
                      <button
                        type="button"
                        onClick={() => revealNextStep(card.id)}
                        className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
                      >
                        {level + 1}단계 보기
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Admin-Authored Shelter Hints & Guides (from portal_realm_units) */}
        {adminGuides.length > 0 && (
          <section
            aria-label="관리자 추가 힌트 및 안내"
            className="space-y-4 border-t border-[#d4a657]/25 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#7ee3ca]/40 bg-[#48a894]/18 text-[#7ee3ca]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fff4d6]">
                    관리자 추가 힌트 · 안내
                  </h2>
                  <p className="text-xs text-[#b8a58b]">
                    운영진이 현재 학습 과정에 맞춰 등록한 보충 힌트와 참고 자료입니다.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#7ee3ca]/35 bg-[#48a894]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#7ee3ca]">
                {adminGuides.length}건
              </span>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {adminGuides.map((unit) => {
                const payload = unit.payload ?? {};
                const bodyText =
                  typeof payload.body === "string" ? payload.body.trim() : "";
                const rawUrl =
                  typeof payload.resourceUrl === "string"
                    ? payload.resourceUrl.trim()
                    : "";
                const isSafeInternal =
                  rawUrl.startsWith("/") && !rawUrl.startsWith("//");
                const isSafeExternal = /^https?:\/\//i.test(rawUrl);
                const resourceLabel =
                  typeof payload.resourceLabel === "string" &&
                  payload.resourceLabel.trim()
                    ? payload.resourceLabel.trim()
                    : "참고 자료 열기";
                const rawSteps = Array.isArray(payload.steps)
                  ? payload.steps.map((s) => (typeof s === "string" ? s.trim() : ""))
                  : [];
                const hasSteps = rawSteps.some((s) => s.length > 0);
                const cardKey = `custom:${unit.unit_key}`;
                const level = getCardRevealLevel(cardKey);

                return (
                  <article
                    key={unit.unit_key}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-[#7ee3ca]/30 bg-[#15120e]/94 p-5 shadow-[0_12px_32px_rgba(0,0,0,0.45)]"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#7ee3ca]/35 bg-[#48a894]/15 px-2 py-0.5 text-[10.5px] font-bold text-[#7ee3ca]">
                          <BookOpen className="h-3 w-3" />
                          <span>추가 안내</span>
                        </span>
                        {hasSteps && (
                          <button
                            type="button"
                            onClick={() => toggleAllSteps(cardKey)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/30 bg-white/[0.04] px-2 py-0.5 text-[10.5px] font-semibold text-[#d6c6ae] hover:border-[#f0c97a] hover:text-[#fff3d2] cursor-pointer"
                          >
                            {level >= 3 ? (
                              <>
                                <EyeOff className="h-3 w-3" />
                                <span>접기</span>
                              </>
                            ) : (
                              <>
                                <Eye className="h-3 w-3" />
                                <span>전체 열기</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold leading-snug text-[#fff6e3]">
                          {unit.title}
                        </h3>
                        {unit.summary && (
                          <p className="mt-1 text-xs text-[#cbb695]">{unit.summary}</p>
                        )}
                      </div>

                      {bodyText && (
                        <p className="whitespace-pre-line rounded-xl border border-[#d4a657]/18 bg-[#0e0a07]/80 p-3 text-xs leading-relaxed text-[#ece1cf]">
                          {bodyText}
                        </p>
                      )}

                      {hasSteps && (
                        <div className="space-y-2 pt-1">
                          {STEP_LABELS.map((stepMeta, idx) => {
                            const stepText = rawSteps[idx] ?? "";
                            if (!stepText) return null;
                            const isRevealed = level >= stepMeta.level;
                            return (
                              <div
                                key={stepMeta.level}
                                className={
                                  isRevealed
                                    ? "rounded-xl border border-[#d4a657]/22 bg-[#0e0a07]/85 p-3"
                                    : "rounded-xl border border-dashed border-white/12 bg-black/25 px-3 py-2.5"
                                }
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10.5px] font-bold ${stepMeta.tone}`}
                                  >
                                    <KeyRound className="h-3 w-3" />
                                    <span>{stepMeta.title}</span>
                                  </span>
                                  {!isRevealed && stepMeta.level === level + 1 && (
                                    <button
                                      type="button"
                                      onClick={() => revealNextStep(cardKey)}
                                      className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#fff3d2] transition hover:bg-[#d4a657]/32 cursor-pointer"
                                    >
                                      힌트 열기
                                    </button>
                                  )}
                                </div>
                                {isRevealed ? (
                                  <p className="mt-2 text-xs leading-relaxed text-[#ece1cf]">
                                    {stepText}
                                  </p>
                                ) : (
                                  <p className="mt-1.5 text-[11px] text-[#7c6c58]">
                                    {stepMeta.level === level + 1
                                      ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인하세요."
                                      : "이전 단계 힌트를 먼저 확인하면 열 수 있습니다."}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {(isSafeInternal || isSafeExternal || (hasSteps && level < 3)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/18 pt-3">
                        {isSafeInternal ? (
                          <Link
                            href={rawUrl}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#7ee3ca]/45 bg-[#48a894]/18 px-3 py-1.5 text-xs font-bold text-[#bdf5e5] transition hover:border-[#7ee3ca] hover:bg-[#48a894]/30"
                          >
                            <span>{resourceLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : isSafeExternal ? (
                          <a
                            href={rawUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#7ee3ca]/45 bg-[#48a894]/18 px-3 py-1.5 text-xs font-bold text-[#bdf5e5] transition hover:border-[#7ee3ca] hover:bg-[#48a894]/30"
                          >
                            <span>{resourceLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span />
                        )}

                        {hasSteps && level < 3 && (
                          <button
                            type="button"
                            onClick={() => revealNextStep(cardKey)}
                            className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
                          >
                            {level + 1}단계 보기
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Basecamp Services Footer Cards */}
        <section
          aria-label="컴파즈 쉘터 정비 시설"
          className="grid gap-3 border-t border-[#d4a657]/20 pt-5 sm:grid-cols-3"
        >
          <Link
            href="/expedition/nearfield"
            className="group flex items-start gap-3 rounded-xl border border-[#d4a657]/28 bg-[#16110d]/90 p-4 transition hover:border-[#f0c97a]/65"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#f0c97a]/40 bg-[#d4a657]/15 text-[#f0c97a]">
              <Footprints className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#fff4d6] group-hover:text-[#f0c97a]">
                1단계 근교 답사
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                환성 바깥 4곳을 걸으며 터미널·설계·데이터 기초 워밍업
              </p>
            </div>
          </Link>

          <Link
            href="/roadmap"
            className="group flex items-start gap-3 rounded-xl border border-[#d4a657]/28 bg-[#16110d]/90 p-4 transition hover:border-[#7ee3ca]/65"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#7ee3ca]/40 bg-[#48a894]/15 text-[#7ee3ca]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#fff4d6] group-hover:text-[#7ee3ca]">
                나의 서재 · 기록실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                내 탐험 레벨, 배정된 로드맵, 수료 인장 확인
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="group flex items-start gap-3 rounded-xl border border-[#d4a657]/28 bg-[#16110d]/90 p-4 transition hover:border-[#f0c97a]/65"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4a657]/40 bg-white/[0.06] text-[#f0c97a]">
              <Map className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#fff4d6] group-hover:text-[#f0c97a]">
                컴파즈 대륙 지도실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                아스트롤라베 환성과 9대 육상·해상 원정지 전체 보기
              </p>
            </div>
          </Link>
        </section>
      </main>
    </div>
  );
}

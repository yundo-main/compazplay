"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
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
  normalizeShelterRealm,
  type ShelterHintCard,
  type ShelterRealmId,
} from "@/lib/shelter-hints";

function inferRealmFromReturnUrl(returnUrl: string | null): ShelterRealmId | null {
  if (!returnUrl) return null;
  const path = returnUrl.trim().toLowerCase();
  if (path.startsWith("/docker")) return "docker";
  if (path.startsWith("/git")) return "git";
  if (path.startsWith("/python")) return "python";
  if (path.startsWith("/ml")) return "ml";
  if (path.startsWith("/hyperia")) return "hyperia";
  if (path.startsWith("/sw")) return "sw";
  if (path.startsWith("/data")) return "data";
  if (path.startsWith("/expedition/nearfield")) return "nearfield";
  return null;
}

function getFirstHintIdForRealm(realm: ShelterRealmId): string | null {
  if (realm === "all") return null;
  const first = SHELTER_HINTS.find((card) => card.realm === realm);
  return first ? first.id : null;
}

interface CompazShelterClientProps {
  userEmail: string;
  initialRealm: ShelterRealmId;
  summonedFromRealm: ShelterRealmId;
  initialQuery: string;
  returnUrl: string | null;
  customUnits?: readonly RealmUnitRow[];
}

const STEP_LABELS = [
  { level: 1, title: "1단계 · 방향 잡기", tone: "text-[#f0c97a] border-[#d4a657]/45 bg-[#d4a657]/14" },
  { level: 2, title: "2단계 · 핵심 원리", tone: "text-[#7ee3ca] border-[#48a894]/45 bg-[#48a894]/14" },
  { level: 3, title: "3단계 · 결정적 실마리", tone: "text-[#f5c27a] border-[#e29d47]/45 bg-[#e29d47]/16" },
] as const;

export function CompazShelterClient({
  userEmail,
  initialRealm,
  summonedFromRealm,
  initialQuery,
  returnUrl,
  customUnits = [],
}: CompazShelterClientProps) {
  const inferredFromReturn =
    initialRealm === "all" ? inferRealmFromReturnUrl(returnUrl) : null;
  const resolvedInitialRealm: ShelterRealmId =
    inferredFromReturn ?? initialRealm;

  const [selectedRealm, setSelectedRealm] =
    useState<ShelterRealmId>(resolvedInitialRealm);
  const [detectedSummonRealm, setDetectedSummonRealm] =
    useState<ShelterRealmId>(
      summonedFromRealm === "all" && inferredFromReturn
        ? inferredFromReturn
        : summonedFromRealm,
    );
  const [selectedSymptom, setSelectedSymptom] = useState<string>("");
  const [query, setQuery] = useState<string>(initialQuery);
  const [revealedLevels, setRevealedLevels] = useState<Record<string, number>>(() => {
    const firstId = getFirstHintIdForRealm(resolvedInitialRealm);
    return firstId ? { [firstId]: 3 } : {};
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const rawFrom = new URLSearchParams(window.location.search).get("from");
    if (!rawFrom) return;
    const parsedFrom = normalizeShelterRealm(rawFrom);
    if (parsedFrom !== "all") {
      setSelectedRealm(parsedFrom);
      setDetectedSummonRealm(parsedFrom);
      const firstId = getFirstHintIdForRealm(parsedFrom);
      if (firstId) {
        setRevealedLevels((prev) => (prev[firstId] ? prev : { ...prev, [firstId]: 3 }));
      }
    }
  }, []);

  const summonedMeta = getShelterRealmMeta(detectedSummonRealm);
  const activeRealmMeta = getShelterRealmMeta(selectedRealm);

  const filteredHints = useMemo(
    () =>
      filterShelterHints({
        realm: selectedRealm,
        symptom: selectedSymptom || null,
        query,
      }),
    [selectedRealm, selectedSymptom, query],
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
      docker: 0,
      git: 0,
      python: 0,
      ml: 0,
      hyperia: 0,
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
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#122021] text-[#f5efe3]">
      {/* Background Nautical Atlas Atmosphere (2D World Map Unified) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-30"
        style={{
          backgroundImage: "url('/images/portal-world-map-v2.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "saturate(0.9) brightness(0.75) blur(1px)",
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
            "radial-gradient(circle at 50% 0%, rgba(212,166,87,0.14), transparent 48%), linear-gradient(180deg, rgba(16,25,26,0.72) 0%, rgba(16,13,10,0.88) 55%, rgba(13,10,8,0.95) 100%)",
        }}
      />

      {/* Top Navigation HUD (Unified with 2D World Map & Nearfield SLG HUD) */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/88 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link
              href="/"
              title="컴파즈 세계 지도로 돌아가기"
              className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex flex-col leading-tight">
                <span className="font-display text-[13px] font-bold text-[#f0c97a]">
                  쉘터
                </span>
                <span className="text-[10px] text-[#7ee3ca]">
                  성좌의 틈 · 3단계 힌트 서재
                </span>
              </span>
            </Link>

            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#1e1712]/85 px-2.5 py-1 font-mono text-[11px] text-[#e6dac3]">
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
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#2a1f14]/85 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>지구 탐사</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-2.5 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>세계 지도</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Summon Context Banner when invoked mid-expedition */}
        {summonedMeta && (
          <section className="relative flex flex-col gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0c97a]/85 to-transparent"
            />
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/50 bg-[#d4a657]/18 text-[#f0c97a]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold tracking-wider uppercase text-[#f0c97a]">
                  PORTAL SUMMON · 탐험 중 쉘터 소환됨
                </p>
                <h2 className="mt-0.5 font-display text-base font-bold text-[#f5efe3] sm:text-lg">
                  <span style={{ color: summonedMeta.accentColor }}>
                    {summonedMeta.name}
                  </span>
                  에서 힌트를 찾으러 오셨군요.
                </h2>
                <p className="mt-0.5 text-xs text-[#b8a58b]">
                  아래 단계별 힌트를 확인하고 준비되면 버튼 하나로 직전 탐험지로 돌아가실 수 있습니다.
                </p>
              </div>
            </div>

            {returnUrl && (
              <button
                type="button"
                onClick={handleReturnToExpedition}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#d4a657]/20 px-4 py-2.5 text-xs font-bold text-[#f5efe3] transition hover:bg-[#d4a657]/35 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{summonedMeta.shortName}로 바로 복귀</span>
              </button>
            )}
          </section>
        )}

        {/* Sanctuary Hero + Orion Guide + Search */}
        <section className="relative grid gap-4 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md lg:grid-cols-[1.25fr_0.95fr]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/80 to-transparent"
          />
          <div className="flex flex-col justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/14 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                <LampDesk className="h-3.5 w-3.5" />
                <span>COMPAZ SHELTER · 성좌의 틈 관측 서재</span>
              </div>
              <h1 className="mt-2.5 font-display text-2xl font-bold tracking-tight text-[#f5efe3] sm:text-3xl">
                탐험 중 막혔을 때 소환하는{" "}
                <span className="text-[#f0c97a]">쉘터</span>
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#e6dac3]">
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
                  placeholder="막힌 명령어·증상 검색 (예: docker, git, python, flex, ping, DNS, chmod...)"
                  className="w-full rounded-xl border border-[#d4a657]/40 bg-[#0e0a07]/85 py-2.5 pl-10 pr-20 text-sm text-[#f5efe3] placeholder:text-[#8f7c64] focus:border-[#f0c97a] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-[#d4a657]/35 bg-[#221a13]/90 px-2 py-1 text-[11px] text-[#e6dac3] hover:border-[#f0c97a] hover:bg-[#2d2218] cursor-pointer"
                  >
                    지우기
                  </button>
                )}
              </div>

              {/* Symptom Quick Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold text-[#b8a58b]">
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
                          ? "rounded-full border border-[#f0c97a] bg-[#d4a657]/25 px-2.5 py-1 text-[11.5px] font-bold text-[#f5efe3] transition cursor-pointer"
                          : "rounded-full border border-[#d4a657]/30 bg-[#1b140e]/85 px-2.5 py-1 text-[11.5px] font-medium text-[#e6dac3] transition hover:border-[#d4a657]/60 hover:bg-[#261c13] cursor-pointer"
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
          <div className="relative flex items-end gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#211811]/95 via-[#17110c]/94 to-[#101819]/92 p-4 shadow-[inset_0_1px_0_rgba(240,201,122,0.12)]">
            <img
              src="/images/guide-orion.png"
              alt="오리온 쉘터 수석 안내관"
              className="h-36 w-28 shrink-0 object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.78)] sm:h-40 sm:w-32"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 84%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 84%, transparent 100%)",
              }}
            />
            <div className="flex flex-col justify-between gap-2 pb-1">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded border border-[#d4a657]/35 bg-[#d4a657]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                    수석 안내관
                  </span>
                  <strong className="font-display text-sm text-[#f5efe3]">
                    오리온 (Orion)
                  </strong>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                  {activeRealmMeta
                    ? `“${activeRealmMeta.name}에서 잠시 숨을 고르러 오셨군요. ${activeRealmMeta.mentorName} 교관이 남겨둔 힌트 두루마리를 단계별로 펼쳐 보세요.”`
                    : "“탐험 중 막히는 것은 자연스러운 일입니다. 쉘터에서 방향 힌트 하나만 얻어 다시 현장으로 돌아가면 실력이 가장 빠르게 자랍니다.”"}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="rounded-md border border-[#d4a657]/35 bg-[#0e0a07]/70 px-2 py-0.5 text-[10.5px] tabular-nums text-[#e6dac3]">
                  총 {SHELTER_HINTS.length}개 현장 힌트
                </span>
                <span className="rounded-md border border-[#48a894]/45 bg-[#16342e]/85 px-2 py-0.5 text-[10.5px] text-[#7ee3ca]">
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
                ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#f5efe3] shadow-sm transition cursor-pointer"
                : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/35 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a]/65 hover:text-[#f5efe3] cursor-pointer"
            }
          >
            <span>전체 서가</span>
            <span className="rounded-full bg-[#0e0a07]/75 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#f0c97a]">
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
                    ? "inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#d4a657]/25 px-3.5 py-2 text-xs font-bold text-[#f5efe3] shadow-sm transition cursor-pointer"
                    : "inline-flex items-center gap-2 rounded-xl border border-[#d4a657]/35 bg-[#16110d]/90 px-3.5 py-2 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a]/65 hover:text-[#f5efe3] cursor-pointer"
                }
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: realm.accentColor }}
                />
                <span>{realm.shortName}</span>
                <span className="rounded-full bg-[#0e0a07]/75 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#e6dac3]">
                  {realmCounts[realm.id]}
                </span>
              </button>
            );
          })}
        </section>

        {/* Active Realm Header Bar */}
        {activeRealmMeta && (
          <div className="relative flex flex-col gap-2 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 px-4 py-3 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
            />
            <div className="flex items-center gap-2.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: activeRealmMeta.accentColor }}
              />
              <div>
                <strong className="text-sm text-[#f5efe3]">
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
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기</span>
              </Link>
            ) : (
              <a
                href={activeRealmMeta.directUrl}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/25"
              >
                <span>{activeRealmMeta.shortName} 바로가기 ↗</span>
              </a>
            )}
          </div>
        )}

        {/* Hint Cards Grid */}
        {filteredHints.length === 0 ? (
          <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-10 text-center shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
            />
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
              className="mt-4 rounded-lg border border-[#d4a657]/50 bg-[#d4a657]/18 px-3.5 py-2 text-xs font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/30 cursor-pointer"
            >
              필터 초기화
            </button>
          </div>
        ) : (
          <section
            aria-label="단계별 힌트 두루마리"
            className="grid gap-4 md:grid-cols-2"
          >
            {filteredHints.map((card, cardIdx) => {
              const meta = getShelterRealmMeta(card.realm);
              const level = getCardRevealLevel(card.id);
              const allOpen = level >= 3;
              const isAutoExpandedLead =
                detectedSummonRealm !== "all" &&
                selectedRealm === detectedSummonRealm &&
                cardIdx === 0;

              return (
                <article
                  key={card.id}
                  className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md transition hover:border-[#f0c97a]/70"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/75 to-transparent"
                  />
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
                        <span className="rounded-md border border-[#d4a657]/28 bg-[#221a13]/80 px-2 py-0.5 text-[10.5px] font-semibold text-[#e6dac3]">
                          {card.badge}
                        </span>
                        {isAutoExpandedLead && (
                          <span className="rounded-md border border-[#7ee3ca]/50 bg-[#16342e]/85 px-2 py-0.5 text-[10px] font-bold text-[#7ee3ca]">
                            추천 첫 힌트
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleAllSteps(card.id)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-1 text-[10.5px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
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
                      <h3 className="font-display text-base font-bold leading-snug text-[#f5efe3]">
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
                                ? "rounded-xl border border-[#d4a657]/28 bg-[#0e0a07]/85 p-3"
                                : "rounded-xl border border-dashed border-[#d4a657]/22 bg-[#0e0a07]/45 px-3 py-2.5"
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
                                  className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/32 cursor-pointer"
                                >
                                  힌트 열기
                                </button>
                              )}
                            </div>

                            {isRevealed ? (
                              <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                                {card.steps[idx]}
                              </p>
                            ) : (
                              <p className="mt-1.5 text-[11px] text-[#8d7a63]">
                                {stepMeta.level === level + 1
                                  ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인해 보세요."
                                  : "이전 단계 힌트를 먼저 확인하면 열 수 있습니다."}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Quick Command & Mentor Note when Step 3 unlocked */}
                    {level >= 3 && card.quickCommand && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-[#48a894]/45 bg-[#0e1f1c]/90 px-3 py-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Terminal className="h-3.5 w-3.5 shrink-0 text-[#7ee3ca]" />
                          <code className="truncate font-mono text-[11.5px] text-[#7ee3ca]">
                            {card.quickCommand}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyCommand(card)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#48a894]/50 bg-[#16342e]/90 px-2 py-1 text-[10.5px] font-semibold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a] cursor-pointer"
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
                  <div className="flex items-center justify-between gap-2 border-t border-[#d4a657]/22 pt-3 text-[11.5px]">
                    <p className="text-[#b8a58b]">
                      <strong className="text-[#f0c97a]">{card.mentorName}</strong>:{" "}
                      “{card.mentorNote}”
                    </p>
                    {level < 3 && (
                      <button
                        type="button"
                        onClick={() => revealNextStep(card.id)}
                        className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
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
            className="space-y-4 border-t border-[#d4a657]/30 pt-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 text-[#7ee3ca]">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#f5efe3]">
                    관리자 추가 힌트 · 안내
                  </h2>
                  <p className="text-xs text-[#b8a58b]">
                    운영진이 현재 학습 과정에 맞춰 등록한 보충 힌트와 참고 자료입니다.
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-[#48a894]/50 bg-[#16342e]/90 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#7ee3ca]">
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
                    className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-5 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7ee3ca]/75 to-transparent"
                    />
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#48a894]/50 bg-[#16342e]/85 px-2 py-0.5 text-[10.5px] font-bold text-[#7ee3ca]">
                          <BookOpen className="h-3 w-3" />
                          <span>추가 안내</span>
                        </span>
                        {hasSteps && (
                          <button
                            type="button"
                            onClick={() => toggleAllSteps(cardKey)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-0.5 text-[10.5px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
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
                        <h3 className="font-display text-base font-bold leading-snug text-[#f5efe3]">
                          {unit.title}
                        </h3>
                        {unit.summary && (
                          <p className="mt-1 text-xs text-[#b8a58b]">{unit.summary}</p>
                        )}
                      </div>

                      {bodyText && (
                        <p className="whitespace-pre-line rounded-xl border border-[#d4a657]/25 bg-[#0e0a07]/85 p-3 text-xs leading-relaxed text-[#e6dac3]">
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
                                    ? "rounded-xl border border-[#d4a657]/28 bg-[#0e0a07]/85 p-3"
                                    : "rounded-xl border border-dashed border-[#d4a657]/22 bg-[#0e0a07]/45 px-3 py-2.5"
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
                                      className="rounded-md border border-[#d4a657]/45 bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[#f5efe3] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/32 cursor-pointer"
                                    >
                                      힌트 열기
                                    </button>
                                  )}
                                </div>
                                {isRevealed ? (
                                  <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                                    {stepText}
                                  </p>
                                ) : (
                                  <p className="mt-1.5 text-[11px] text-[#8d7a63]">
                                    {stepMeta.level === level + 1
                                      ? "필요할 때 버튼을 눌러 다음 단계 실마리를 확인해 보세요."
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
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/22 pt-3">
                        {isSafeInternal ? (
                          <Link
                            href={rawUrl}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
                          >
                            <span>{resourceLabel}</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : isSafeExternal ? (
                          <a
                            href={rawUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-3 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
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
                            className="shrink-0 rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/15 px-2.5 py-1 text-[11px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#d4a657]/28 cursor-pointer"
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
          aria-label="쉘터 정비 시설"
          className="grid gap-3 border-t border-[#d4a657]/30 pt-5 sm:grid-cols-3"
        >
          <Link
            href="/expedition/nearfield"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#f0c97a]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4a657]/45 bg-[#d4a657]/16 text-[#f0c97a]">
              <Footprints className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#f0c97a]">
                1단계 지구 탐사
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                지구 공통 기초 6개 거점을 걸으며 터미널·파이썬·SQL·설계 워밍업
              </p>
            </div>
          </Link>

          <Link
            href="/roadmap"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#7ee3ca]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7ee3ca]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#48a894]/50 bg-[#16342e]/85 text-[#7ee3ca]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#7ee3ca]">
                나의 서재 · 기록실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                내 탐험 레벨, 배정된 로드맵, 수료 인장 확인
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="group relative flex items-start gap-3 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/94 via-[#140f0b]/92 to-[#101819]/90 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.48)] backdrop-blur-md transition hover:border-[#f0c97a]/75"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#d4a657]/70 to-transparent"
            />
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d4a657]/45 bg-[#221a13]/90 text-[#f0c97a]">
              <Map className="h-4 w-4" />
            </span>
            <div>
              <strong className="text-sm text-[#f5efe3] group-hover:text-[#f0c97a]">
                컴파즈 대륙 지도실
              </strong>
              <p className="mt-0.5 text-xs text-[#b8a58b]">
                지구 탐사와 6대 길드 행성 · 성해 전체 지도 보기
              </p>
            </div>
          </Link>
        </section>
      </main>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Flag,
  Footprints,
  Globe2,
  GraduationCap,
  Medal,
  RotateCcw,
  ScrollText,
  ShieldCheck,
  Ship,
  Sparkles,
  UserCheck,
  XCircle,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { playCompassClick, playExamPass, playStageClear } from "@/lib/audio/compaz-sfx";
import {
  computeRekcahCrew,
  extractMasteredGuildKeys,
  getCrewMemberByGuildKey,
} from "@/lib/voyage";
import {
  ARTISAN_EXAM_PASSING_SCORE,
  EMPTY_GUILD_HALL_STATE,
  EXPLORER_RANKS,
  fetchMyGuildHallState,
  getArtisanExamQuestions,
  getExplorerRankMeta,
  getGuildDirectoryEntry,
  getGuildRankMeta,
  GUILD_DIRECTORY,
  GUILD_QUEST_CATALOG,
  GUILD_RANKS,
  registerGuildMembership,
  submitArtisanExam,
  summarizeGuildHallState,
  upsertGuildQuest,
  type ArtisanExamGradeResult,
  type GuildHallKey,
  type GuildHallState,
  type GuildQuestDifficulty,
  type GuildRankKey,
} from "@/lib/guild-hall";

interface GuildHallClientProps {
  displayName: string;
  userEmail: string;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

type GuildHallTab = "guilds" | "quests" | "exam";

const GUILD_MASTER_PORTRAIT_BY_KEY: Record<GuildHallKey, string> = {
  security: "/images/mentors/mentor-cipher.png",
  infra: "/images/mentors/mentor-helm.png",
  frontend: "/images/mentors/mentor-marka.png",
  fullstack: "/images/mentors/mentor-archim.png",
  data: "/images/mentors/mentor-kepler.png",
  ai: "/images/mentors/mentor-aria.png",
};

const DIFFICULTY_LABELS: Record<GuildQuestDifficulty, { label: string; style: string }> = {
  basic: {
    label: "입문",
    style: "border-[#7ee3ca]/45 bg-[#122b26] text-[#9cf0da]",
  },
  intermediate: {
    label: "중급",
    style: "border-[#d4a657]/50 bg-[#2b2012] text-[#f0c97a]",
  },
  advanced: {
    label: "심화",
    style: "border-[#e06d58]/50 bg-[#2d1714] text-[#f3a89a]",
  },
};

function renderGuildRankBadge(rank: GuildRankKey | undefined) {
  if (!rank) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#c2ae8c]/30 bg-[#1e1712] px-2.5 py-0.5 text-[11px] font-semibold text-[#b09d85]">
        미등록
      </span>
    );
  }
  if (rank === "artisan") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/70 bg-[#d4a657]/22 px-2.5 py-0.5 text-[11px] font-bold text-[#fff0c4]">
        <Award className="h-3 w-3 text-[#f0c97a]" />
        <span>장인 · Artisan</span>
      </span>
    );
  }
  if (rank === "journeyman") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/55 bg-[#15312b] px-2.5 py-0.5 text-[11px] font-bold text-[#9cf0da]">
        <CheckCircle2 className="h-3 w-3 text-[#7ee3ca]" />
        <span>기능공 · Journeyman</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/40 bg-[#261c12] px-2.5 py-0.5 text-[11px] font-semibold text-[#e6d5bc]">
      <UserCheck className="h-3 w-3 text-[#d4a657]" />
      <span>견습 · Apprentice</span>
    </span>
  );
}

export function GuildHallClient({
  displayName,
  userEmail,
  isAuthenticated,
  supabaseConfigured,
}: GuildHallClientProps) {
  const [state, setState] = useState<GuildHallState>(EMPTY_GUILD_HALL_STATE);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<GuildHallTab>("guilds");
  const [questGuildFilter, setQuestGuildFilter] = useState<GuildHallKey | "all">("all");
  const [questDrafts, setQuestDrafts] = useState<
    Record<string, { note: string; evidenceUrl: string }>
  >({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 장인 시험장 상태
  const [examGuildKey, setExamGuildKey] = useState<GuildHallKey>("security");
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [examResult, setExamResult] = useState<ArtisanExamGradeResult | null>(null);
  const [submittingExam, setSubmittingExam] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3600);
  }, []);

  const refreshState = useCallback(async () => {
    setLoading(true);
    const loaded = await fetchMyGuildHallState();
    setState(loaded);
    setQuestDrafts((prev) => {
      const next = { ...prev };
      for (const [slug, rec] of Object.entries(loaded.quests)) {
        if (!next[slug]) {
          next[slug] = { note: rec.note, evidenceUrl: rec.evidenceUrl };
        }
      }
      return next;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const summary = useMemo(() => summarizeGuildHallState(state), [state]);
  const currentExplorerRank = useMemo(
    () => getExplorerRankMeta(state.explorerRank),
    [state.explorerRank],
  );
  const rankProgressPercent = useMemo(
    () => Math.round(((currentExplorerRank.tier - 1) / (EXPLORER_RANKS.length - 1)) * 100),
    [currentExplorerRank.tier],
  );

  const filteredQuests = useMemo(() => {
    if (questGuildFilter === "all") return GUILD_QUEST_CATALOG;
    return GUILD_QUEST_CATALOG.filter((q) => q.guildKey === questGuildFilter);
  }, [questGuildFilter]);

  const examQuestions = useMemo(
    () => getArtisanExamQuestions(examGuildKey),
    [examGuildKey],
  );
  const examGuild = useMemo(
    () => getGuildDirectoryEntry(examGuildKey),
    [examGuildKey],
  );
  const answeredCount = useMemo(
    () => examQuestions.filter((q) => typeof examAnswers[q.id] === "number").length,
    [examQuestions, examAnswers],
  );

  async function handleRegisterGuild(guildKey: GuildHallKey) {
    setBusyKey(`register:${guildKey}`);
    const res = await registerGuildMembership(guildKey);
    setState(res.state);
    setBusyKey(null);
    playCompassClick();
    showToast(res.message);
  }

  async function handleAcceptQuest(guildKey: GuildHallKey, slug: string) {
    setBusyKey(`quest:${slug}`);
    const draft = questDrafts[slug] ?? { note: "", evidenceUrl: "" };
    const res = await upsertGuildQuest({
      guildKey,
      questSlug: slug,
      status: "accepted",
      note: draft.note,
      evidenceUrl: draft.evidenceUrl,
    });
    setState(res.state);
    setBusyKey(null);
    playCompassClick();
    showToast(res.message);
  }

  async function handleCompleteQuest(guildKey: GuildHallKey, slug: string) {
    const draft = questDrafts[slug] ?? { note: "", evidenceUrl: "" };
    if (draft.note.trim().length < 5) {
      showToast("의뢰 풀이 메모를 5자 이상 작성해 주세요.");
      return;
    }
    setBusyKey(`quest:${slug}`);
    const res = await upsertGuildQuest({
      guildKey,
      questSlug: slug,
      status: "completed",
      note: draft.note,
      evidenceUrl: draft.evidenceUrl,
    });
    setState(res.state);
    setBusyKey(null);
    playStageClear();
    showToast(res.message);
  }

  function handleSelectExamGuild(guildKey: GuildHallKey) {
    setExamGuildKey(guildKey);
    setExamAnswers({});
    setExamResult(null);
  }

  async function handleSubmitArtisanExam() {
    if (answeredCount < examQuestions.length) {
      showToast(
        `아직 답하지 않은 문항이 있습니다 (${answeredCount}/${examQuestions.length}). 모든 문항을 선택해 주세요.`,
      );
      return;
    }
    setSubmittingExam(true);
    const res = await submitArtisanExam(examGuildKey, examAnswers);
    setExamResult(res.grade);
    setState(res.state);
    setSubmittingExam(false);
    if (res.grade.passed) {
      playExamPass();
    }
    showToast(res.message);
  }

  function handleRetakeExam() {
    setExamAnswers({});
    setExamResult(null);
  }

  return (
    <div className="min-h-screen bg-[#11161b] text-[#f4ebdc] selection:bg-[#d4a657]/30">
      {/* 상단 SLG HUD 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/35 bg-[#151310]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 group min-w-0"
            title="compazplay 세계 지도로 복귀"
          >
            <CompassLogo className="h-9 w-9 shrink-0 transition group-hover:scale-105" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-[#fff2d2]">
                  아스트롤라베 길드 전당 · 장인 시험장
                </span>
                <span className="hidden sm:inline-block rounded-full border border-[#d4a657]/40 bg-[#d4a657]/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#f0c97a]">
                  Guild Hall
                </span>
              </div>
              <p className="truncate text-[11px] text-[#b9a68c]">
                6대 길드 등록 · 실무 의뢰 게시판 · 장인 온라인 인증 · 5단계 탐험 등급
              </p>
            </div>
          </Link>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="길드 전당 주요 이동">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#221a12] px-2.5 py-1.5 font-semibold text-[#f4ebdc] transition hover:border-[#f0c97a] hover:text-[#fff3d2]"
            >
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>세계 지도</span>
            </Link>
            <Link
              href="/muster"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/30 bg-[#1e1711] px-2.5 py-1.5 font-semibold text-[#e6d5bc] transition hover:border-[#f0c97a]"
            >
              <Flag className="h-3.5 w-3.5 text-[#d4a657]" />
              <span>집결소</span>
            </Link>
            <Link
              href="/sanctuary"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/30 bg-[#1e1711] px-2.5 py-1.5 font-semibold text-[#e6d5bc] transition hover:border-[#f0c97a]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#d4a657]" />
              <span>생츄어리</span>
            </Link>
            <Link
              href="/expedition/nearfield"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/45 bg-[#122723] px-2.5 py-1.5 font-semibold text-[#9cf0da] transition hover:border-[#7ee3ca]"
            >
              <Footprints className="h-3.5 w-3.5 text-[#7ee3ca]" />
              <span>지구 탐사</span>
            </Link>
          </nav>
        </div>
      </header>

      {/* 토스트 알림 */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-md rounded-xl border border-[#f0c97a]/65 bg-[#1b150f]/95 px-4 py-3 text-xs font-semibold text-[#fff3d2] shadow-2xl backdrop-blur"
        >
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* 상단 내 탐험 등급 배너 */}
        <section className="relative overflow-hidden rounded-2xl border border-[#d4a657]/40 bg-gradient-to-br from-[#19232c] via-[#171816] to-[#19130d] p-5 sm:p-6">
          <div
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 86% 18%, rgba(212,166,87,0.34) 0, transparent 48%), radial-gradient(circle at 12% 90%, rgba(45,106,94,0.32) 0, transparent 50%)",
            }}
          />

          <div className="relative space-y-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/50 bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                    <Medal className="h-3.5 w-3.5" />
                    <span>개인 탐험 등급 · Tier {currentExplorerRank.tier}/5</span>
                  </span>
                  {state.earthCertEarned ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/55 bg-[#133029] px-2.5 py-0.5 text-[11px] font-bold text-[#9cf0da]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>초보 탐험가 증명서 획득</span>
                    </span>
                  ) : (
                    <Link
                      href="/expedition/nearfield"
                      className="inline-flex items-center gap-1 rounded-full border border-[#c2ae8c]/40 bg-[#1e1712] px-2.5 py-0.5 text-[11px] font-semibold text-[#d8c7af] transition hover:border-[#f0c97a] hover:text-[#fff2d2]"
                    >
                      <Footprints className="h-3 w-3 text-[#d4a657]" />
                      <span>초보 탐험가 증명서 미획득 · 지구 탐사 가기</span>
                    </Link>
                  )}
                  <span className="rounded-full border border-[#c2ae8c]/25 bg-[#14110e]/80 px-2 py-0.5 font-mono text-[10px] text-[#a9967c]">
                    {state.source === "supabase" && isAuthenticated
                      ? "DB 동기화됨"
                      : supabaseConfigured && !isAuthenticated
                        ? "게스트 로컬 저장"
                        : "로컬 프리뷰 저장"}
                  </span>
                </div>

                <div>
                  <h1 className="font-display text-2xl font-bold text-[#fff5df] sm:text-3xl">
                    {displayName} 탐험가 —{" "}
                    <span className="text-[#f0c97a]">
                      {currentExplorerRank.name} ({currentExplorerRank.englishName})
                    </span>
                  </h1>
                  <p className="mt-1 text-xs leading-relaxed text-[#c7b59b] sm:text-sm">
                    {currentExplorerRank.description} ·{" "}
                    <span className="text-[#e6d5bc]">{userEmail}</span>
                  </p>
                </div>
              </div>

              {/* 핵심 요약 지표 3종 */}
              <div className="grid grid-cols-3 gap-2.5 shrink-0">
                <div className="rounded-xl border border-[#d4a657]/30 bg-[#14100c]/85 px-3.5 py-2.5 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#a9967c]">
                    등록 길드
                  </div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#f0c97a]">
                    {summary.registeredGuildsCount}
                    <span className="text-xs font-normal text-[#a9967c]">/6</span>
                  </div>
                </div>
                <div className="rounded-xl border border-[#7ee3ca]/30 bg-[#101c1a]/85 px-3.5 py-2.5 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#8ebdb1]">
                    완료 의뢰
                  </div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#9cf0da]">
                    {summary.completedGuildQuests}
                    <span className="text-xs font-normal text-[#8ebdb1]">/12</span>
                  </div>
                </div>
                <div className="rounded-xl border border-[#f0c97a]/40 bg-[#1f170d]/85 px-3.5 py-2.5 text-center">
                  <div className="text-[10px] uppercase tracking-wider text-[#c5ab82]">
                    장인 인증
                  </div>
                  <div className="mt-0.5 font-display text-xl font-bold tabular-nums text-[#fff0c4]">
                    {summary.artisanGuildsCount}
                    <span className="text-xs font-normal text-[#c5ab82]">/6</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 5단계 탐험 등급 진행 바 */}
            <div className="rounded-xl border border-[#d4a657]/25 bg-[#12100d]/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-[11px] text-[#c7b59b]">
                <span className="font-semibold text-[#f0c97a]">
                  탐험 등급 여정 (나그네 → 여행자 → 탐험가 → 개척자 → 지도 제작자)
                </span>
                <span className="font-mono tabular-nums text-[#e6d5bc]">
                  {rankProgressPercent}%
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-[#261e16]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9a6b2f] via-[#d4a657] to-[#7ee3ca] transition-all duration-500"
                  style={{ width: `${Math.max(8, rankProgressPercent)}%` }}
                />
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {EXPLORER_RANKS.map((rank) => {
                  const reached = currentExplorerRank.tier >= rank.tier;
                  const isCurrent = currentExplorerRank.key === rank.key;
                  return (
                    <div
                      key={rank.key}
                      className={`rounded-lg border px-2.5 py-2 text-left transition ${
                        isCurrent
                          ? "border-[#f0c97a] bg-[#d4a657]/16"
                          : reached
                            ? "border-[#7ee3ca]/40 bg-[#122622]/75"
                            : "border-[#c2ae8c]/20 bg-[#191511]/70 opacity-75"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] font-bold text-[#a9967c]">
                          T{rank.tier}
                        </span>
                        {reached && (
                          <CheckCircle2
                            className={`h-3 w-3 ${
                              isCurrent ? "text-[#f0c97a]" : "text-[#7ee3ca]"
                            }`}
                          />
                        )}
                      </div>
                      <div className="mt-0.5 text-xs font-bold text-[#fff3d2]">
                        {rank.name}
                      </div>
                      <div className="mt-0.5 text-[10px] leading-snug text-[#b9a68c]">
                        {rank.condition}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3개 핵심 탭 전환 */}
        <div
          role="tablist"
          aria-label="길드 전당 메뉴"
          className="flex flex-wrap items-center gap-2 border-b border-[#d4a657]/25 pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "guilds"}
            onClick={() => setActiveTab("guilds")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "guilds"
                ? "border-[#f0c97a] bg-[#d4a657]/20 text-[#fff3d2]"
                : "border-[#d4a657]/25 bg-[#19140f] text-[#c7b59b] hover:border-[#d4a657]/55 hover:text-[#f4ebdc]"
            }`}
          >
            <ScrollText className="h-4 w-4 text-[#f0c97a]" />
            <span>1. 길드 전당 (길드 등록)</span>
            <span className="rounded-full bg-[#12100d] px-2 py-0.5 font-mono text-[10px] text-[#f0c97a]">
              {summary.registeredGuildsCount}/6
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "quests"}
            onClick={() => setActiveTab("quests")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "quests"
                ? "border-[#7ee3ca] bg-[#15312b] text-[#d8fff3]"
                : "border-[#d4a657]/25 bg-[#19140f] text-[#c7b59b] hover:border-[#d4a657]/55 hover:text-[#f4ebdc]"
            }`}
          >
            <ClipboardCheck className="h-4 w-4 text-[#7ee3ca]" />
            <span>2. 길드 의뢰 게시판</span>
            <span className="rounded-full bg-[#12100d] px-2 py-0.5 font-mono text-[10px] text-[#9cf0da]">
              {summary.completedGuildQuests}/12
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "exam"}
            onClick={() => setActiveTab("exam")}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
              activeTab === "exam"
                ? "border-[#f0c97a] bg-[#2a1f10] text-[#fff3d2]"
                : "border-[#d4a657]/25 bg-[#19140f] text-[#c7b59b] hover:border-[#d4a657]/55 hover:text-[#f4ebdc]"
            }`}
          >
            <GraduationCap className="h-4 w-4 text-[#f0c97a]" />
            <span>3. 장인 시험장 (온라인 인증)</span>
            <span className="rounded-full bg-[#12100d] px-2 py-0.5 font-mono text-[10px] text-[#fff0c4]">
              {summary.artisanGuildsCount}/6
            </span>
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-[#d4a657]/25 bg-[#17130f] p-8 text-center text-sm text-[#c7b59b]">
            아스트롤라베 길드 전당 기록을 불러오는 중입니다...
          </div>
        ) : null}

        {/* ==================== TAB 1: 길드 전당 (6대 길드 등록) ==================== */}
        {!loading && activeTab === "guilds" && (
          <section className="space-y-5">
            {/* 길드 3단계 승급 안내 */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {GUILD_RANKS.map((rank) => (
                <div
                  key={rank.key}
                  className="rounded-xl border border-[#d4a657]/25 bg-[#181410] p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#fff2d2]">
                      {rank.tier}단계 · {rank.name} ({rank.englishName})
                    </span>
                    <span className="rounded-full border border-[#d4a657]/35 bg-[#d4a657]/10 px-2 py-0.5 text-[10px] font-semibold text-[#f0c97a]">
                      {rank.venue}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-[#9cf0da]">
                    {rank.key === "artisan"
                      ? `길드별 5문항 (6대 길드 총 30문항 풀) · 80%(${ARTISAN_EXAM_PASSING_SCORE}/5) 이상 합격`
                      : rank.condition}
                  </p>
                  <p className="mt-1 text-[11px] text-[#b9a68c]">{rank.role}</p>
                </div>
              ))}
            </div>

            {/* 6대 길드 카드 그리드 */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {GUILD_DIRECTORY.map((guild) => {
                const membership = state.memberships[guild.key];
                const guildQuests = GUILD_QUEST_CATALOG.filter(
                  (q) => q.guildKey === guild.key,
                );
                const guildCompletedCount = guildQuests.filter(
                  (q) => state.quests[q.slug]?.status === "completed",
                ).length;
                const isBusy = busyKey === `register:${guild.key}`;

                return (
                  <article
                    key={guild.key}
                    className="flex flex-col justify-between rounded-2xl border border-[#d4a657]/30 bg-gradient-to-b from-[#1c1712] to-[#14110e] p-5 transition hover:border-[#f0c97a]/65"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border bg-[#120e0a] shadow-inner"
                            style={{ borderColor: `${guild.accentHex}88` }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={GUILD_MASTER_PORTRAIT_BY_KEY[guild.key]}
                              alt={`${guild.name} 길드장 ${guild.guildMaster}`}
                              className="h-full w-full object-cover object-top"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: guild.accentHex }}
                              />
                              <h2 className="truncate font-display text-lg font-bold text-[#fff4dc]">
                                {guild.name}
                              </h2>
                            </div>
                            <p className="truncate font-mono text-[11px] text-[#a9967c]">
                              {guild.englishName} · 길드장 {guild.guildMaster}
                            </p>
                          </div>
                        </div>
                        {renderGuildRankBadge(membership?.rank)}
                      </div>

                      <div className="rounded-xl border border-[#d4a657]/20 bg-[#120f0c]/85 p-3 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#a9967c]">소속 행성</span>
                          <span className="font-semibold text-[#f0c97a]">
                            {guild.planetName}
                          </span>
                        </div>
                        <div className="flex items-start justify-between gap-2">
                          <span className="shrink-0 text-[#a9967c]">관리 대륙</span>
                          <span className="text-right text-[#e6d5bc]">
                            {guild.continents}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#a9967c]">소속 멘토</span>
                          <span className="text-[#d8c7af]">{guild.characters}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#a9967c]">의뢰 완료</span>
                          <span className="font-mono font-semibold text-[#9cf0da]">
                            {guildCompletedCount}/{guildQuests.length}건
                          </span>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-[#c7b59b]">
                        {guild.focus}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-[#d4a657]/20">
                      {!membership ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRegisterGuild(guild.key)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#f0c97a]/70 bg-[#9a6b2f] px-3 py-2 text-xs font-bold text-[#fff8ea] transition hover:bg-[#b27c36] disabled:opacity-60 cursor-pointer"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{isBusy ? "등록 중..." : "길드 등록하기"}</span>
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setQuestGuildFilter(guild.key);
                              setActiveTab("quests");
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#7ee3ca]/45 bg-[#132c26] px-2.5 py-2 text-xs font-bold text-[#9cf0da] transition hover:border-[#7ee3ca] cursor-pointer"
                          >
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            <span>의뢰 보기</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              handleSelectExamGuild(guild.key);
                              setActiveTab("exam");
                            }}
                            className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#d4a657]/55 bg-[#271d11] px-2.5 py-2 text-xs font-bold text-[#f0c97a] transition hover:border-[#f0c97a] cursor-pointer"
                          >
                            <GraduationCap className="h-3.5 w-3.5" />
                            <span>
                              {membership.rank === "artisan" ? "장인 시험 재응시" : "장인 시험"}
                            </span>
                          </button>
                        </>
                      )}

                      <Link
                        href={guild.planetHref}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1b1610] px-2.5 py-2 text-xs font-semibold text-[#e6d5bc] transition hover:border-[#f0c97a] hover:text-[#fff3d2]"
                        title={`${guild.planetName} 행성 지도로 이동`}
                      >
                        <Globe2 className="h-3.5 w-3.5 text-[#f0c97a]" />
                        <span>행성</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== TAB 2: 길드 의뢰 게시판 (12종) ==================== */}
        {!loading && activeTab === "quests" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d4a657]/25 bg-[#17130f] p-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#fff3d2]">
                  실무 의뢰 게시판 (총 {GUILD_QUEST_CATALOG.length}종)
                </h2>
                <p className="mt-0.5 text-xs text-[#b9a68c]">
                  의뢰를 수락하고 풀이 메모·증빙 링크를 제출하면 소속 길드{" "}
                  <strong className="text-[#9cf0da]">기능공(Journeyman)</strong>으로 자동 승급됩니다.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setQuestGuildFilter("all")}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    questGuildFilter === "all"
                      ? "border-[#f0c97a] bg-[#d4a657]/20 text-[#fff3d2]"
                      : "border-[#d4a657]/25 bg-[#1d1712] text-[#c7b59b] hover:border-[#d4a657]/55"
                  }`}
                >
                  전체 (12)
                </button>
                {GUILD_DIRECTORY.map((guild) => (
                  <button
                    key={guild.key}
                    type="button"
                    onClick={() => setQuestGuildFilter(guild.key)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      questGuildFilter === guild.key
                        ? "border-[#f0c97a] bg-[#d4a657]/20 text-[#fff3d2]"
                        : "border-[#d4a657]/25 bg-[#1d1712] text-[#c7b59b] hover:border-[#d4a657]/55"
                    }`}
                  >
                    {guild.name.replace(" 길드", "")}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredQuests.map((quest) => {
                const guild = getGuildDirectoryEntry(quest.guildKey);
                const record = state.quests[quest.slug];
                const draft = questDrafts[quest.slug] ?? {
                  note: record?.note ?? "",
                  evidenceUrl: record?.evidenceUrl ?? "",
                };
                const diffMeta = DIFFICULTY_LABELS[quest.difficulty];
                const isBusy = busyKey === `quest:${quest.slug}`;
                const isAccepted = record?.status === "accepted";
                const isCompleted = record?.status === "completed";

                return (
                  <article
                    key={quest.slug}
                    className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                      isCompleted
                        ? "border-[#7ee3ca]/50 bg-gradient-to-b from-[#132521] to-[#121614]"
                        : isAccepted
                          ? "border-[#f0c97a]/55 bg-gradient-to-b from-[#211910] to-[#15120e]"
                          : "border-[#d4a657]/28 bg-gradient-to-b from-[#1b1611] to-[#14110e]"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#13100d] px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]"
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: guild.accentHex }}
                            />
                            <span>{guild.name}</span>
                          </span>
                          <span className="rounded-full border border-[#c2ae8c]/25 bg-[#17130f] px-2 py-0.5 text-[10px] text-[#c7b59b]">
                            {quest.continentName}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${diffMeta.style}`}
                          >
                            {diffMeta.label}
                          </span>
                        </div>

                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/60 bg-[#14332c] px-2.5 py-0.5 text-[11px] font-bold text-[#9cf0da]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>의뢰 완료</span>
                          </span>
                        ) : isAccepted ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/55 bg-[#2d2111] px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                            <BookOpen className="h-3.5 w-3.5" />
                            <span>수행 중</span>
                          </span>
                        ) : null}
                      </div>

                      <div>
                        <h3 className="font-display text-base font-bold text-[#fff5df]">
                          {quest.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#c7b59b]">
                          {quest.summary}
                        </p>
                      </div>

                      <div className="rounded-lg border border-[#d4a657]/20 bg-[#120f0c]/80 px-3 py-2 text-[11px] text-[#d8c7af]">
                        <span className="font-bold text-[#f0c97a]">권장 제출물: </span>
                        <span>{quest.deliverable}</span>
                      </div>

                      {/* 수락 또는 완료 상태에서는 풀이 메모 & 증빙 링크 입력/수정 UI 제공 */}
                      {(isAccepted || isCompleted) && (
                        <div className="space-y-2.5 rounded-xl border border-[#d4a657]/25 bg-[#12100d]/90 p-3.5">
                          <div>
                            <label
                              htmlFor={`note-${quest.slug}`}
                              className="block text-[11px] font-bold text-[#e6d5bc]"
                            >
                              풀이 메모 · 핵심 검증 내용 (필수)
                            </label>
                            <textarea
                              id={`note-${quest.slug}`}
                              rows={3}
                              value={draft.note}
                              onChange={(e) =>
                                setQuestDrafts((prev) => ({
                                  ...prev,
                                  [quest.slug]: { ...draft, note: e.target.value },
                                }))
                              }
                              placeholder="적용한 명령어, 설계 기준, 검증 결과를 간략히 기록해 주세요."
                              className="mt-1 w-full rounded-lg border border-[#d4a657]/30 bg-[#1a1510] px-3 py-2 text-xs text-[#f4ebdc] placeholder:text-[#7f6e5a] focus:border-[#f0c97a] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label
                              htmlFor={`url-${quest.slug}`}
                              className="block text-[11px] font-bold text-[#e6d5bc]"
                            >
                              증빙 링크 (GitHub PR · 문서 · 데모 URL, 선택)
                            </label>
                            <input
                              id={`url-${quest.slug}`}
                              type="url"
                              value={draft.evidenceUrl}
                              onChange={(e) =>
                                setQuestDrafts((prev) => ({
                                  ...prev,
                                  [quest.slug]: { ...draft, evidenceUrl: e.target.value },
                                }))
                              }
                              placeholder="https://github.com/..."
                              className="mt-1 w-full rounded-lg border border-[#d4a657]/30 bg-[#1a1510] px-3 py-1.5 text-xs text-[#f4ebdc] placeholder:text-[#7f6e5a] focus:border-[#f0c97a] focus:outline-none"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#d4a657]/20 pt-3">
                      <span className="text-[11px] text-[#a9967c]">
                        현재 길드 등급:{" "}
                        <strong className="text-[#e6d5bc]">
                          {state.memberships[quest.guildKey]
                            ? getGuildRankMeta(state.memberships[quest.guildKey]!.rank).name
                            : "미등록 (수락 시 자동 등록)"}
                        </strong>
                      </span>

                      {!isAccepted && !isCompleted ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAcceptQuest(quest.guildKey, quest.slug)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/65 bg-[#9a6b2f] px-3.5 py-2 text-xs font-bold text-[#fff8ea] transition hover:bg-[#b27c36] disabled:opacity-60 cursor-pointer"
                        >
                          <ScrollText className="h-3.5 w-3.5" />
                          <span>{isBusy ? "처리 중..." : "의뢰 수락"}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleCompleteQuest(quest.guildKey, quest.slug)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/65 bg-[#1f5c4f] px-3.5 py-2 text-xs font-bold text-[#ebfff9] transition hover:bg-[#277061] disabled:opacity-60 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>
                            {isBusy
                              ? "제출 중..."
                              : isCompleted
                                ? "완료 기록 수정"
                                : "의뢰 완료 제출 (기능공 승급)"}
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* ==================== TAB 3: 장인 시험장 (온라인 인증) ==================== */}
        {!loading && activeTab === "exam" && (
          <section className="space-y-5">
            {/* 6대 길드 선택 바 */}
            <div className="rounded-2xl border border-[#d4a657]/30 bg-[#17130f] p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#fff3d2]">
                    장인 시험장 · 온라인 실무 인증
                  </h2>
                  <p className="text-xs text-[#b9a68c]">
                    응시할 길드를 선택해 실무 시험을 풀어 보세요.{" "}
                    <strong className="text-[#f0c97a]">
                      길드별 5문항 (6대 길드 총 30문항 풀) · 80%({ARTISAN_EXAM_PASSING_SCORE}/5) 이상 합격
                    </strong>
                    시 공식 장인(Artisan) 인증 배지가 발급됩니다.
                  </p>
                </div>
                {summary.artisanGuildsCount > 0 && (
                  <Link
                    href="/sanctuary"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/65 bg-[#d4a657]/18 px-3 py-2 text-xs font-bold text-[#fff0c4] transition hover:bg-[#d4a657]/28"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#f0c97a]" />
                    <span>생츄어리 마스터 도전</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                {GUILD_DIRECTORY.map((guild) => {
                  const membership = state.memberships[guild.key];
                  const isArtisan = membership?.rank === "artisan";
                  const isSelected = examGuildKey === guild.key;
                  return (
                    <button
                      key={guild.key}
                      type="button"
                      onClick={() => handleSelectExamGuild(guild.key)}
                      className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                        isSelected
                          ? "border-[#f0c97a] bg-[#2a1f12]"
                          : "border-[#d4a657]/25 bg-[#1b1611] hover:border-[#d4a657]/55"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: guild.accentHex }}
                        />
                        {isArtisan && (
                          <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
                        )}
                      </div>
                      <div className="mt-1 text-xs font-bold text-[#fff3d2]">
                        {guild.name}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#a9967c]">
                        {isArtisan
                          ? "장인 인증 완료"
                          : membership?.examBestScore !== null &&
                              membership?.examBestScore !== undefined
                            ? `최고 ${membership.examBestScore}/5`
                            : "미응시"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 채점 결과 배너 */}
            {examResult && (
              <div
                className={`rounded-2xl border p-5 space-y-3 ${
                  examResult.passed
                    ? "border-[#f0c97a]/75 bg-gradient-to-r from-[#2a1f0f] via-[#1c2621] to-[#15221e]"
                    : "border-[#e06d58]/60 bg-gradient-to-r from-[#291714] to-[#1a1310]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {examResult.passed ? (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#f0c97a] bg-[#d4a657]/25">
                        <Award className="h-6 w-6 text-[#f0c97a]" />
                      </div>
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e06d58]/70 bg-[#e06d58]/20">
                        <XCircle className="h-6 w-6 text-[#f3a89a]" />
                      </div>
                    )}
                    <div>
                      <div className="font-display text-lg font-bold text-[#fff5df]">
                        {examResult.passed
                          ? `「${examGuild.name}」 장인(Artisan) 공식 인증 합격!`
                          : `「${examGuild.name}」 장인 시험 불합격 (${examResult.correctCount}/${examResult.total})`}
                      </div>
                      <p className="text-xs text-[#d8c7af]">
                        점수: <strong className="text-[#f0c97a]">{examResult.correctCount}/{examResult.total}</strong> ({examResult.scorePercent}%) · 합격 기준 {examResult.passingCount}/{examResult.total} (80%) 이상
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {examResult.passed && (
                      <Link
                        href="/sanctuary"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-[#9a6b2f] px-3.5 py-2 text-xs font-bold text-[#fff8ea] transition hover:bg-[#b27c36]"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>생츄어리 마스터(★1) 도전하기</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={handleRetakeExam}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#1c1610] px-3 py-2 text-xs font-semibold text-[#f4ebdc] transition hover:border-[#f0c97a] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>다시 응시하기</span>
                    </button>
                  </div>
                </div>

                {/* 행성 마스코트 리카호 승선 축하 배너 */}
                {examResult.passed &&
                  (() => {
                    const boardedMascot = getCrewMemberByGuildKey(examResult.guildKey);
                    if (!boardedMascot) return null;
                    const rekcahCrew = computeRekcahCrew({
                      earthCompleted: state.earthCertEarned,
                      masteredGuildKeys: extractMasteredGuildKeys(state),
                    });
                    return (
                      <div className="flex flex-col gap-3 rounded-xl border border-[#f0c97a]/55 bg-[#14100c]/88 p-3.5 sm:flex-row sm:items-center">
                        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/55 bg-gradient-to-b from-[#16292d] to-[#1a130d] p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={boardedMascot.image}
                            alt={`${boardedMascot.planetName} 마스코트 ${boardedMascot.name}`}
                            className="h-full w-full object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#7ee3ca]/55 bg-[#14332c] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#9cf0da]">
                              <Ship className="h-3 w-3" />
                              리카호 선원 합류 ({rekcahCrew.boardedCount}/{rekcahCrew.totalCount})
                            </span>
                            <span className="text-[11px] text-[#c7b59b]">
                              {boardedMascot.planetName} · {boardedMascot.species}
                            </span>
                          </div>
                          <div className="inline-flex items-center gap-1.5 font-display text-sm sm:text-base font-bold text-[#fff3d2]">
                            <Sparkles className="h-4 w-4 shrink-0 text-[#f0c97a]" />
                            <span>{boardedMascot.name}가 리카호에 승선했습니다!</span>
                          </div>
                          <p className="text-xs leading-relaxed text-[#dffaf3]">
                            “{boardedMascot.boardingLine}”
                          </p>
                        </div>
                      </div>
                    );
                  })()}
              </div>
            )}

            {/* 5문항 시험지 */}
            <div className="space-y-4">
              {examQuestions.map((question, qIdx) => {
                const selectedIdx = examAnswers[question.id];
                const gradedItem = examResult?.details.find(
                  (d) => d.questionId === question.id,
                );

                return (
                  <article
                    key={question.id}
                    className="rounded-2xl border border-[#d4a657]/28 bg-[#181410] p-5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <span className="font-mono text-[11px] font-bold text-[#f0c97a]">
                          Q{qIdx + 1} · {examGuild.name}
                        </span>
                        <h3 className="text-sm font-bold leading-relaxed text-[#fff4dc]">
                          {question.prompt}
                        </h3>
                      </div>

                      {gradedItem && (
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            gradedItem.isCorrect
                              ? "border-[#7ee3ca]/60 bg-[#14332c] text-[#9cf0da]"
                              : "border-[#e06d58]/60 bg-[#2d1714] text-[#f3a89a]"
                          }`}
                        >
                          {gradedItem.isCorrect ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>정답</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              <span>오답</span>
                            </>
                          )}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {question.choices.map((choice, cIdx) => {
                        const isPicked = selectedIdx === cIdx;
                        const isCorrectChoice = gradedItem && question.correctIndex === cIdx;
                        const isWrongPicked =
                          gradedItem && isPicked && !gradedItem.isCorrect;

                        let choiceClass =
                          "border-[#d4a657]/25 bg-[#13100d] text-[#e6d5bc] hover:border-[#d4a657]/60";
                        if (isCorrectChoice) {
                          choiceClass =
                            "border-[#7ee3ca] bg-[#14332c] text-[#e6fff8]";
                        } else if (isWrongPicked) {
                          choiceClass =
                            "border-[#e06d58] bg-[#2d1714] text-[#ffd6cf]";
                        } else if (isPicked) {
                          choiceClass =
                            "border-[#f0c97a] bg-[#2a1f12] text-[#fff5df]";
                        }

                        return (
                          <button
                            key={`${question.id}-c${cIdx}`}
                            type="button"
                            disabled={Boolean(examResult)}
                            onClick={() =>
                              setExamAnswers((prev) => ({
                                ...prev,
                                [question.id]: cIdx,
                              }))
                            }
                            className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition cursor-pointer disabled:cursor-default ${choiceClass}`}
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current font-mono text-[10px] font-bold">
                              {cIdx + 1}
                            </span>
                            <span className="leading-relaxed">{choice}</span>
                          </button>
                        );
                      })}
                    </div>

                    {gradedItem && (
                      <div className="rounded-xl border border-[#d4a657]/25 bg-[#120f0c] px-3.5 py-2.5 text-xs leading-relaxed text-[#d8c7af]">
                        <strong className="text-[#f0c97a]">해설: </strong>
                        {gradedItem.explanation}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* 시험 제출 하단 바 */}
            {!examResult && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d4a657]/35 bg-[#1b1610] p-4">
                <div className="text-xs text-[#c7b59b]">
                  선택 완료:{" "}
                  <strong className="font-mono text-[#f0c97a]">
                    {answeredCount}/{examQuestions.length}문항
                  </strong>{" "}
                  · 80%({ARTISAN_EXAM_PASSING_SCORE}/5) 이상 정답 시 「{examGuild.name}」 장인 인증 획득
                </div>
                <button
                  type="button"
                  disabled={submittingExam}
                  onClick={() => void handleSubmitArtisanExam()}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#f0c97a] bg-[#9a6b2f] px-5 py-2.5 text-xs font-bold text-[#fff8ea] transition hover:bg-[#b27c36] disabled:opacity-60 cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4" />
                  <span>{submittingExam ? "채점 중..." : "시험 채점 및 장인 인증 제출"}</span>
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

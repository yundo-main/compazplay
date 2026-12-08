"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Check,
  Compass,
  Copy,
  Flag,
  KeyRound,
  Lock,
  RefreshCw,
  ScrollText,
  Settings,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { ExpeditionBannerVisual } from "@/components/expedition-banner-crest";
import { ScoutLeaguePanel } from "@/components/scout-league-panel";
import {
  EXPEDITION_GOAL_CRESTS,
  fetchMyExpeditions,
  joinExpeditionByCode,
  normalizeMusterCode,
  type MyExpeditionSummary,
} from "@/lib/expeditions";

interface MusterHallClientProps {
  displayName: string;
  userEmail: string;
  isAdmin: boolean;
  isTeacher: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

const EXPEDITION_RULES = [
  {
    id: "guild-independent",
    title: "길드와 별개 운영",
    subtitle: "Independent from Guilds",
    description:
      "원정대는 강사(원정대장)가 이끄는 공식 학습 단위(반)입니다. 대원은 각자 원하는 길드에 따로 등록하며, 한 원정대 안에 여러 길드의 대원이 함께 탐험합니다.",
  },
  {
    id: "realm-access",
    title: "권역 공개 통제",
    subtitle: "Realm Access Control",
    description:
      "원정대장은 원정대 단위로 대륙과 세부 거점을 열거나 잠그고, 커리큘럼 단계에 맞춰 합동 의뢰를 배정합니다.",
  },
  {
    id: "goal-crests",
    title: "공동 목표 문장",
    subtitle: "Shared Goal Crests",
    description:
      "대원 전원이 근교 답사를 완주하면 원정대 깃발에 ‘여명의 문장’이 새겨지는 등, 원정대 공동 목표를 달성할 때마다 깃발에 문장이 추가됩니다.",
  },
  {
    id: "scouts",
    title: "3~6인 정찰대 (스터디그룹)",
    subtitle: "Scout Parties · Internal League",
    description:
      "대원은 원정대 안에서 3~6인 정찰대를 결성해 지도 조각을 모으고, 1인 평균 순위·해역 개척전·1:1 정찰 대결로 원정대 내부 리그에서 겨룹니다.",
  },
] as const;

export function MusterHallClient({
  displayName,
  userEmail,
  isAdmin,
  isTeacher,
  isAuthenticated,
  supabaseConfigured,
}: MusterHallClientProps) {
  const [expeditions, setExpeditions] = useState<MyExpeditionSummary[]>([]);
  const [selectedExpeditionId, setSelectedExpeditionId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [codeInput, setCodeInput] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const normalizedPreview = normalizeMusterCode(codeInput);
  const canManageClasses = isAdmin || isTeacher;

  const loadExpeditions = useCallback(async () => {
    setLoading(true);
    const res = await fetchMyExpeditions();
    setExpeditions(res.expeditions);
    setSelectedExpeditionId((prev) => {
      if (prev && res.expeditions.some((e) => e.classId === prev)) return prev;
      return res.expeditions[0]?.classId ?? "";
    });
    setLoading(false);
  }, []);

  const selectedExpedition =
    expeditions.find((e) => e.classId === selectedExpeditionId) ??
    expeditions[0] ??
    null;

  useEffect(() => {
    void loadExpeditions();
  }, [loadExpeditions]);

  async function handleJoinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setJoinError(null);
    setJoinMessage(null);
    setJoining(true);

    const res = await joinExpeditionByCode(codeInput);
    setJoining(false);

    if (!res.ok) {
      setJoinError(res.error ?? "원정대 합류에 실패했습니다.");
      return;
    }

    setCodeInput("");
    if (res.alreadyMember) {
      setJoinMessage(
        `${res.className ? `‘${res.className}’ ` : ""}원정대에 이미 합류되어 있습니다.`
      );
    } else {
      setJoinMessage(
        `${res.className ? `‘${res.className}’ ` : ""}원정대에 성공적으로 합류했습니다. 원정대 깃발을 확인해 보세요.`
      );
    }
    await loadExpeditions();
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      window.setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      // 클립보드 미지원 환경 무시
    }
  }

  return (
    <div className="min-h-screen bg-[#15100c] text-[#f4ebdc] selection:bg-[#d4a657]/30">
      {/* 상단 SLG HUD 헤더 */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/30 bg-[#1a130d]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="flex items-center gap-2.5 group"
              title="compazplay 세계 지도로 복귀"
            >
              <CompassLogo className="h-9 w-9 shrink-0 transition group-hover:scale-105" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold tracking-tight text-[#fff2d2]">
                    아스트롤라베 집결소
                  </span>
                  <span className="hidden sm:inline-block rounded-full border border-[#d4a657]/40 bg-[#d4a657]/12 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#f0c97a]">
                    Muster Hall
                  </span>
                </div>
                <p className="truncate text-[11px] text-[#b9a68c]">
                  공식 학습 원정대(반) 결성 · 집결 코드 합류 · 원정대 깃발
                </p>
              </div>
            </Link>
          </div>

          <nav className="flex flex-wrap items-center gap-1.5 text-xs" aria-label="집결소 주요 이동">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/35 bg-[#241b13] px-2.5 py-1.5 font-semibold text-[#f4ebdc] transition hover:border-[#f0c97a] hover:text-[#fff3d2]"
            >
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>세계 지도</span>
            </Link>
            <Link
              href="/sanctuary"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/30 bg-[#201811] px-2.5 py-1.5 font-semibold text-[#e6d5bc] transition hover:border-[#f0c97a]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#d4a657]" />
              <span>생츄어리</span>
            </Link>
            <Link
              href="/langlia"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/30 bg-[#201811] px-2.5 py-1.5 font-semibold text-[#e6d5bc] transition hover:border-[#f0c97a]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#d4a657]" />
              <span>랑글리아</span>
            </Link>
            {canManageClasses && (
              <Link
                href="/admin/classes"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/45 bg-[#152d27] px-2.5 py-1.5 font-bold text-[#9cf0da] transition hover:border-[#7ee3ca]"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>원정대 관리</span>
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
        {/* 집결소 인트로 & 탐험가 신분 배너 */}
        <section className="relative overflow-hidden rounded-2xl border border-[#d4a657]/35 bg-gradient-to-br from-[#231910] via-[#1b140d] to-[#140f0b] p-5 sm:p-6">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(circle at 85% 20%, rgba(212,166,87,0.35) 0, transparent 48%)",
            }}
          />
          <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
                <Flag className="h-3.5 w-3.5" />
                <span>아스트롤라베 환성 · 중앙 집결소</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#fff5df]">
                {displayName} 탐험가의 원정대 집결소
              </h1>
              <p className="max-w-2xl text-xs sm:text-sm text-[#c7b59b] leading-relaxed">
                원정대장(강사)이 발급한 <strong className="text-[#f0c97a]">집결 코드(Muster Code)</strong>로
                공식 학습 원정대에 합류하고, 원정대 깃발과 공동 목표 문장·원정 일지 현황을 한눈에 확인합니다.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="rounded-xl border border-[#d4a657]/30 bg-[#15100c]/85 px-3.5 py-2 text-xs">
                <div className="text-[10px] uppercase tracking-wider text-[#a9967c]">
                  소속 원정대
                </div>
                <div className="mt-0.5 font-display text-lg font-bold tabular-nums text-[#f0c97a]">
                  {expeditions.length}개
                </div>
              </div>
              <div className="rounded-xl border border-[#d4a657]/30 bg-[#15100c]/85 px-3.5 py-2 text-xs">
                <div className="text-[10px] uppercase tracking-wider text-[#a9967c]">
                  접속 계정
                </div>
                <div className="mt-0.5 max-w-[180px] truncate font-mono text-[11px] text-[#e6d5bc]">
                  {userEmail}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 집결 코드 합류 패널 */}
        <section className="rounded-2xl border border-[#d4a657]/40 bg-[#1e1712] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#f0c97a]" />
              <h2 className="font-display text-base sm:text-lg font-bold text-[#fff3d4]">
                집결 코드로 원정대 합류
              </h2>
            </div>
            <span className="rounded-full border border-[#d4a657]/30 bg-[#2a2017] px-2.5 py-0.5 text-[11px] text-[#cbb695]">
              여러 원정대에 동시 소속 가능
            </span>
          </div>

          <form onSubmit={handleJoinSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <input
                type="text"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                placeholder="원정대장이 안내한 집결 코드 입력 (예: k7m9p2)"
                disabled={!isAuthenticated || !supabaseConfigured || joining}
                className="w-full rounded-xl border border-[#534231] bg-[#15100c] px-4 py-2.5 font-mono text-sm text-[#f4ebdc] placeholder:text-[#7f6d59] focus:border-[#d4a657] focus:outline-none disabled:opacity-60"
                aria-label="집결 코드 입력"
              />
              {codeInput.trim().length > 0 && normalizedPreview !== codeInput && (
                <span className="mt-1 block text-[11px] text-[#b09d85]">
                  정규화된 코드:{" "}
                  <code className="font-mono font-bold text-[#f0c97a]">
                    {normalizedPreview || "(영문·숫자만 인식됩니다)"}
                  </code>
                </span>
              )}
            </div>
            <button
              type="submit"
              disabled={
                !isAuthenticated ||
                !supabaseConfigured ||
                joining ||
                normalizedPreview.length < 4
              }
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#9a6b2f] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#fff8eb] transition hover:bg-[#b57f39] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Flag className="h-4 w-4" />
              <span>{joining ? "합류 확인 중..." : "원정대 합류"}</span>
            </button>
          </form>

          {!supabaseConfigured && (
            <p className="rounded-xl border border-[#534231] bg-[#282019] px-3.5 py-2 text-xs text-[#cbb695]">
              미리보기 모드에서는 집결소 화면 구조와 규칙을 확인할 수 있습니다. Supabase가 연결된 운영 환경에서 실제 원정대 합류가 동작합니다.
            </p>
          )}

          {supabaseConfigured && !isAuthenticated && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4a657]/35 bg-[#282019] px-3.5 py-2.5 text-xs text-[#e6d5bc]">
              <span>집결 코드로 원정대에 합류하려면 먼저 로그인해 주세요.</span>
              <Link
                href="/login?next=/muster"
                className="rounded-lg bg-[#9a6b2f] px-3 py-1 font-bold text-white hover:bg-[#b57f39]"
              >
                로그인하기
              </Link>
            </div>
          )}

          {joinError && (
            <div className="rounded-xl border border-[#8c3b3b] bg-[#8c3b3b]/20 px-4 py-2.5 text-xs text-[#f5b7b1]">
              {joinError}
            </div>
          )}
          {joinMessage && (
            <div className="rounded-xl border border-[#2d6a5e] bg-[#2d6a5e]/25 px-4 py-2.5 text-xs text-[#9cf0da]">
              {joinMessage}
            </div>
          )}
        </section>

        {/* 소속 원정대 깃발 & 원정 일지 카드 */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-[#f0c97a]" />
              <h2 className="font-display text-lg font-bold text-[#fff3d4]">
                소속 원정대 깃발 &amp; 원정 일지
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void loadExpeditions()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-1.5 text-xs font-semibold text-[#d9cbb3] transition hover:border-[#d4a657] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>목록 새로고침</span>
            </button>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#3a2e23] bg-[#1e1712] p-8 text-center text-xs text-[#b09d85]">
              아스트롤라베 집결소 명부를 불러오는 중입니다...
            </div>
          ) : expeditions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#534231] bg-[#1e1712]/80 p-8 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#d4a657]/40 bg-[#282019] text-[#f0c97a]">
                <Flag className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold text-[#fff2d2]">
                  아직 소속된 원정대가 없습니다
                </h3>
                <p className="mx-auto max-w-md text-xs text-[#b09d85] leading-relaxed">
                  위 입력창에 원정대장(강사)이 발급한 집결 코드를 입력하면 즉시 원정대에 합류할 수 있습니다.
                  원정대에 합류하지 않아도 공개된 대륙과 근교 답사는 자유롭게 탐험할 수 있습니다.
                </p>
              </div>
              <div className="pt-1 flex flex-wrap justify-center gap-2">
                <Link
                  href="/expedition/nearfield"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#2a1f14] px-3.5 py-2 text-xs font-bold text-[#f0c97a] hover:border-[#f0c97a]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>근교 답사 시작하기</span>
                </Link>
                {canManageClasses && (
                  <Link
                    href="/admin/classes"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#57a998]/50 bg-[#17302a] px-3.5 py-2 text-xs font-bold text-[#9cf0da] hover:border-[#7ee3ca]"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    <span>원정대 결성하러 가기</span>
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {expeditions.map((exp) => {
                const isLeader = exp.role === "leader";
                const isSelected = selectedExpedition?.classId === exp.classId;
                return (
                  <article
                    key={exp.classId}
                    className={`rounded-2xl border bg-[#1e1712] p-4 sm:p-5 flex flex-col gap-4 transition ${
                      isSelected
                        ? "border-[#d4a657] ring-1 ring-[#d4a657]/35"
                        : "border-[#534231]"
                    }`}
                  >
                    <ExpeditionBannerVisual
                      name={exp.name}
                      motto={exp.motto}
                      bannerColor={exp.bannerColor}
                      bannerCrest={exp.bannerCrest}
                    />

                    {/* 역할 · 대원 수 · 집결 코드 메타 바 */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-bold ${
                            isLeader
                              ? "border-[#d4a657]/60 bg-[#d4a657]/15 text-[#f0c97a]"
                              : "border-[#57a998]/50 bg-[#2d6a5e]/25 text-[#9cf0da]"
                          }`}
                        >
                          <Shield className="h-3 w-3" />
                          <span>{isLeader ? "원정대장" : "대원"}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#3a2e23] bg-[#282019] px-2.5 py-0.5 text-[#d9cbb3] tabular-nums">
                          <Users className="h-3 w-3 text-[#b09d85]" />
                          <span>
                            {exp.memberCount > 0 ? `대원 ${exp.memberCount}명` : "공식 원정대"}
                          </span>
                        </span>
                      </div>

                      {exp.joinCode && (
                        <button
                          type="button"
                          onClick={() => void handleCopyCode(exp.joinCode)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#534231] bg-[#15100c] px-2.5 py-1 font-mono text-[11px] text-[#f0c97a] transition hover:border-[#d4a657] cursor-pointer"
                          title="집결 코드 복사"
                        >
                          <span>집결 코드: {exp.joinCode}</span>
                          {copiedCode === exp.joinCode ? (
                            <Check className="h-3 w-3 text-[#7ee3ca]" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-80" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* 공동 목표 문장 현황 */}
                    <div className="rounded-xl border border-[#3a2e23] bg-[#15100c]/90 p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#f4ebdc]">
                          <Award className="h-3.5 w-3.5 text-[#f0c97a]" />
                          <span>획득한 공동 목표 문장</span>
                        </div>
                        <span className="font-mono text-[11px] text-[#b09d85] tabular-nums">
                          {exp.goalCrests.length}/{EXPEDITION_GOAL_CRESTS.length}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {EXPEDITION_GOAL_CRESTS.map((goal) => {
                          const earned = exp.goalCrests.includes(goal.id);
                          return (
                            <div
                              key={goal.id}
                              className={`rounded-lg border px-2.5 py-2 text-[11px] transition ${
                                earned
                                  ? "border-[#d4a657]/60 bg-[#2a1f12] text-[#fff2d2]"
                                  : "border-[#3a2e23] bg-[#1b1510] text-[#8c7b67]"
                              }`}
                              title={goal.description}
                            >
                              <div className="flex items-center justify-between gap-1 font-bold">
                                <span className="truncate">{goal.label}</span>
                                {earned ? (
                                  <Check className="h-3.5 w-3.5 shrink-0 text-[#f0c97a]" />
                                ) : (
                                  <Lock className="h-3 w-3 shrink-0 opacity-60" />
                                )}
                              </div>
                              <div className="mt-0.5 text-[10px] opacity-80 line-clamp-1">
                                {goal.condition}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 정찰대 리그 선택 & 원정 일지 이동 */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#3a2e23]">
                      <button
                        type="button"
                        onClick={() => setSelectedExpeditionId(exp.classId)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                          isSelected
                            ? "border-[#d4a657] bg-[#d4a657]/20 text-[#f0c97a]"
                            : "border-[#534231] bg-[#282019] text-[#d9cbb3] hover:border-[#d4a657]"
                        }`}
                      >
                        <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
                        <span>
                          {isSelected
                            ? "정찰대 · 내부 리그 선택됨"
                            : "정찰대 · 내부 리그 보기"}
                        </span>
                      </button>

                      {isLeader && (
                        <Link
                          href="/admin/classes"
                          className="text-xs font-bold text-[#f0c97a] hover:underline"
                        >
                          원정 일지 &amp; 깃발 관리 →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 선택된 원정대의 정찰대 & 내부 리그 패널 */}
        {selectedExpedition && (
          <ScoutLeaguePanel
            classId={selectedExpedition.classId}
            expeditionName={selectedExpedition.name}
            isAuthenticated={isAuthenticated}
            supabaseConfigured={supabaseConfigured}
          />
        )}

        {/* 원정대 규칙 안내 카드 */}
        <section className="rounded-2xl border border-[#3a2e23] bg-[#1e1712] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#fff3d4]">
                원정대 운영 규칙
              </h2>
              <p className="mt-0.5 text-xs text-[#b09d85]">
                스토리보드 기준 아스트롤라베 집결소 및 원정대(반 · Class) 운영 원칙입니다.
              </p>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#9c8970]">
              EXPEDITION CHARTER
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {EXPEDITION_RULES.map((rule) => (
              <div
                key={rule.id}
                className="rounded-xl border border-[#3a2e23] bg-[#15100c] p-3.5 space-y-1.5"
              >
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#d4a657]">
                  {rule.subtitle}
                </div>
                <h3 className="font-display text-sm font-bold text-[#f4ebdc]">
                  {rule.title}
                </h3>
                <p className="text-xs text-[#b09d85] leading-relaxed">
                  {rule.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

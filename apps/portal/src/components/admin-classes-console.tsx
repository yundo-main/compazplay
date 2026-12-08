"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Award,
  Check,
  Compass,
  Copy,
  Flag,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ScrollText,
  Swords,
  Trash2,
  Trophy,
  UserPlus,
} from "lucide-react";
import {
  addMemberToClass,
  assignTeacherToClass,
  createEduClass,
  listAdminClasses,
  listApprovedTeachers,
  listClassMembers,
  listClassTeachers,
  listFailedCheckStats,
  listMemberCandidates,
  listMembersProgress,
  removeMemberFromClass,
  renameEduClass,
  resetMemberProgress,
  unassignTeacherFromClass,
  type ClassMemberRow,
  type EduClassRow,
  type FailedCheckStatRow,
  type TeacherOptionRow,
} from "@/lib/admin-ping9";
import {
  buildDefaultExpeditionProfile,
  EXPEDITION_BANNER_COLORS,
  EXPEDITION_CRESTS,
  EXPEDITION_GOAL_CRESTS,
  fetchExpeditionProfiles,
  saveExpeditionProfile,
  type ExpeditionCrestId,
  type ExpeditionGoalCrestId,
  type ExpeditionProfile,
} from "@/lib/expeditions";
import { PING9_LESSONS, PING9_UNIT_LABELS } from "@/lib/ping9-lessons";
import {
  ExpeditionBannerVisual,
  ExpeditionCrestSvg,
} from "@/components/expedition-banner-crest";
import {
  awardScoutFragments,
  completeScoutDuel,
  createScoutDuel,
  fetchExpeditionScoutLeague,
  SCOUT_FRAGMENT_RULES,
  SCOUT_SEA_KEYS,
  type ExpeditionScoutLeagueData,
  type ScoutFragmentRuleId,
  type ScoutSeaKey,
} from "@/lib/scouts";

interface AdminClassesConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

export function AdminClassesConsole({
  isAdmin,
  supabaseConfigured,
}: AdminClassesConsoleProps) {
  const [classes, setClasses] = useState<EduClassRow[]>([]);
  const [profilesMap, setProfilesMap] = useState<Map<string, ExpeditionProfile>>(
    new Map()
  );
  const [selectedId, setSelectedId] = useState<string>("");
  const [members, setMembers] = useState<ClassMemberRow[]>([]);
  const [candidates, setCandidates] = useState<TeacherOptionRow[]>([]);
  const [approvedTeachers, setApprovedTeachers] = useState<TeacherOptionRow[]>([]);
  const [assignedTeachers, setAssignedTeachers] = useState<TeacherOptionRow[]>([]);
  const [matrix, setMatrix] = useState<Map<string, Set<string>>>(new Map());
  const [failedStats, setFailedStats] = useState<FailedCheckStatRow[]>([]);
  const [newClassName, setNewClassName] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [unitFilter, setUnitFilter] = useState<string>("n1");
  const [pickCandidateId, setPickCandidateId] = useState("");
  const [pickTeacherId, setPickTeacherId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // 원정대 깃발 편집 상태
  const [bannerColor, setBannerColor] = useState<string>(
    EXPEDITION_BANNER_COLORS[0].hex
  );
  const [bannerCrest, setBannerCrest] = useState<ExpeditionCrestId>("compass");
  const [motto, setMotto] = useState<string>("");
  const [goalCrests, setGoalCrests] = useState<ExpeditionGoalCrestId[]>([]);
  const [savingBanner, setSavingBanner] = useState(false);

  // 정찰대 운영 상태 (지도 조각 지급 · 1:1 정찰 대결)
  const [scoutLeague, setScoutLeague] =
    useState<ExpeditionScoutLeagueData | null>(null);
  const [awardPartyId, setAwardPartyId] = useState("");
  const [awardSource, setAwardSource] =
    useState<ScoutFragmentRuleId>("quest");
  const [awardSeaKey, setAwardSeaKey] = useState<ScoutSeaKey | "">("");
  const [awardPoints, setAwardPoints] = useState<number>(15);
  const [awardNote, setAwardNote] = useState("");
  const [duelChallengerId, setDuelChallengerId] = useState("");
  const [duelOpponentId, setDuelOpponentId] = useState("");
  const [duelQuestSet, setDuelQuestSet] = useState("");
  const [duelWager, setDuelWager] = useState<number>(20);
  const [scoutBusy, setScoutBusy] = useState(false);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedId) ?? null,
    [classes, selectedId]
  );

  const loadClasses = useCallback(async () => {
    if (!supabaseConfigured) return;
    const [clsList, teachers] = await Promise.all([
      listAdminClasses(),
      isAdmin ? listApprovedTeachers() : Promise.resolve([]),
    ]);
    setClasses(clsList);
    setApprovedTeachers(teachers);
    if (clsList.length > 0) {
      const profiles = await fetchExpeditionProfiles(clsList.map((c) => c.id));
      setProfilesMap(profiles);
      if (!selectedId) {
        setSelectedId(clsList[0].id);
        setRenameValue(clsList[0].name);
      }
    }
  }, [isAdmin, selectedId, supabaseConfigured]);

  const loadClassDetails = useCallback(
    async (classId: string) => {
      if (!classId || !supabaseConfigured) return;
      const [mems, cands, clsTeachers] = await Promise.all([
        listClassMembers(classId),
        listMemberCandidates(classId),
        isAdmin ? listClassTeachers(classId) : Promise.resolve([]),
      ]);
      setMembers(mems);
      setCandidates(cands);
      setAssignedTeachers(clsTeachers);
      const memberIds = mems.map((m) => m.userId);
      const [prog, stats, league] = await Promise.all([
        listMembersProgress(memberIds),
        listFailedCheckStats(memberIds),
        fetchExpeditionScoutLeague(classId),
      ]);
      setMatrix(prog);
      setFailedStats(stats);
      setScoutLeague(league);
      setAwardPartyId((prev) =>
        league.parties.some((p) => p.id === prev)
          ? prev
          : (league.parties[0]?.id ?? "")
      );
      setDuelChallengerId((prev) =>
        league.parties.some((p) => p.id === prev)
          ? prev
          : (league.parties[0]?.id ?? "")
      );
      setDuelOpponentId((prev) =>
        league.parties.some((p) => p.id === prev)
          ? prev
          : (league.parties[1]?.id ?? "")
      );
    },
    [isAdmin, supabaseConfigured]
  );

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    if (selectedId) {
      const cls = classes.find((c) => c.id === selectedId);
      if (cls) setRenameValue(cls.name);
      const prof =
        profilesMap.get(selectedId) ?? buildDefaultExpeditionProfile(selectedId);
      setBannerColor(prof.bannerColor);
      setBannerCrest(prof.bannerCrest);
      setMotto(prof.motto);
      setGoalCrests(prof.goalCrests);
      void loadClassDetails(selectedId);
    }
  }, [selectedId, classes, profilesMap, loadClassDetails]);

  const filteredLessons = useMemo(
    () =>
      PING9_LESSONS.filter((l) =>
        unitFilter === "all" ? true : l.unit === unitFilter
      ).sort((a, b) => a.order - b.order),
    [unitFilter]
  );

  // 완료 레슨 수 기준 원정대 내 순위 계산
  const rankedMembers = useMemo(() => {
    const withCount = members.map((m) => {
      const passed = matrix.get(m.userId) ?? new Set<string>();
      return { member: m, passed, passedCount: passed.size };
    });
    withCount.sort((a, b) => {
      if (b.passedCount !== a.passedCount) return b.passedCount - a.passedCount;
      return a.member.displayName.localeCompare(b.member.displayName, "ko");
    });

    let lastScore = -1;
    let currentRank = 0;
    return withCount.map((item, idx) => {
      if (item.passedCount !== lastScore) {
        currentRank = idx + 1;
        lastScore = item.passedCount;
      }
      return { ...item, rank: currentRank };
    });
  }, [members, matrix]);

  async function handleCopyMusterCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setMessage(`집결 코드(${code})를 클립보드에 복사했습니다.`);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setError("클립보드 복사에 실패했습니다. 코드를 직접 선택해 복사해 주세요.");
    }
  }

  function handleToggleGoalCrest(goalId: ExpeditionGoalCrestId) {
    setGoalCrests((prev) =>
      prev.includes(goalId)
        ? prev.filter((id) => id !== goalId)
        : [...prev, goalId]
    );
  }

  async function handleSaveBanner(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass) return;
    setError(null);
    setMessage(null);
    setSavingBanner(true);

    const res = await saveExpeditionProfile(selectedClass.id, {
      bannerColor,
      bannerCrest,
      motto,
      goalCrests,
    });
    setSavingBanner(false);

    if (!res.ok) {
      setError(res.error ?? "원정대 깃발 저장에 실패했습니다.");
      return;
    }

    if (res.profile) {
      setProfilesMap((prev) => {
        const next = new Map(prev);
        next.set(selectedClass.id, res.profile!);
        return next;
      });
    }
    setMessage("원정대 깃발과 공동 목표 문장을 저장했습니다.");
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = await createEduClass(newClassName);
    if (err) {
      setError(err);
      return;
    }
    setNewClassName("");
    setMessage("새 원정대를 결성했습니다.");
    await loadClasses();
  }

  async function handleRenameClass(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass) return;
    const err = await renameEduClass(selectedClass.id, renameValue);
    if (err) {
      setError(err);
      return;
    }
    setMessage("원정대 이름을 변경했습니다.");
    await loadClasses();
  }

  async function handleAddMember() {
    if (!selectedClass || !pickCandidateId) return;
    const err = await addMemberToClass(selectedClass.id, pickCandidateId);
    if (err) {
      setError(err);
      return;
    }
    setPickCandidateId("");
    setMessage("원정대에 대원을 추가했습니다.");
    await loadClassDetails(selectedClass.id);
  }

  async function handleRemoveMember(m: ClassMemberRow) {
    if (!selectedClass) return;
    if (!window.confirm(`${m.displayName} 대원을 이 원정대에서 제외할까요?`)) return;
    const err = await removeMemberFromClass(selectedClass.id, m.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${m.displayName} 대원을 제외했습니다.`);
    await loadClassDetails(selectedClass.id);
  }

  async function handleResetProgress(m: ClassMemberRow) {
    if (!window.confirm(`${m.displayName} 대원의 Ping9 레슨 진도를 초기화할까요?`))
      return;
    const err = await resetMemberProgress(m.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${m.displayName} 대원의 진도를 초기화했습니다.`);
    if (selectedClass) await loadClassDetails(selectedClass.id);
  }

  async function handleAssignTeacher() {
    if (!selectedClass || !pickTeacherId) return;
    const err = await assignTeacherToClass(selectedClass.id, pickTeacherId);
    if (err) {
      setError(err);
      return;
    }
    setPickTeacherId("");
    setMessage("원정대장(강사)을 배정했습니다.");
    await loadClassDetails(selectedClass.id);
  }

  async function handleUnassignTeacher(t: TeacherOptionRow) {
    if (!selectedClass) return;
    const err = await unassignTeacherFromClass(selectedClass.id, t.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${t.name} 원정대장 배정을 해제했습니다.`);
    await loadClassDetails(selectedClass.id);
  }

  async function refreshScoutLeague(classId: string) {
    const league = await fetchExpeditionScoutLeague(classId);
    setScoutLeague(league);
  }

  function handleSelectAwardSource(nextSource: ScoutFragmentRuleId) {
    setAwardSource(nextSource);
    const rule = SCOUT_FRAGMENT_RULES.find((r) => r.id === nextSource);
    if (rule) setAwardPoints(rule.defaultPoints);
  }

  async function handleAwardFragments(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass || !awardPartyId) return;
    setError(null);
    setMessage(null);
    setScoutBusy(true);

    const res = await awardScoutFragments({
      classId: selectedClass.id,
      partyId: awardPartyId,
      points: awardPoints,
      source: awardSource,
      seaKey: awardSeaKey || null,
      note: awardNote,
    });
    setScoutBusy(false);

    if (!res.ok) {
      setError(res.error ?? "지도 조각 지급에 실패했습니다.");
      return;
    }
    setAwardNote("");
    setMessage(`정찰대에 지도 조각 +${awardPoints}을 지급했습니다.`);
    await refreshScoutLeague(selectedClass.id);
  }

  async function handleCreateDuel(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClass) return;
    setError(null);
    setMessage(null);
    setScoutBusy(true);

    const res = await createScoutDuel({
      classId: selectedClass.id,
      challengerPartyId: duelChallengerId,
      opponentPartyId: duelOpponentId,
      questSetName: duelQuestSet,
      wagerFragments: duelWager,
    });
    setScoutBusy(false);

    if (!res.ok) {
      setError(res.error ?? "정찰 대결 개설에 실패했습니다.");
      return;
    }
    setDuelQuestSet("");
    setMessage("1:1 정찰 대결을 개설했습니다.");
    await refreshScoutLeague(selectedClass.id);
  }

  async function handleCompleteDuel(
    duelId: string,
    winnerPartyId: string,
    winnerName: string
  ) {
    if (!selectedClass) return;
    if (!window.confirm(`‘${winnerName}’ 정찰대를 이번 대결의 승자로 판정할까요?`)) {
      return;
    }
    setError(null);
    setMessage(null);
    setScoutBusy(true);

    const res = await completeScoutDuel(duelId, winnerPartyId);
    setScoutBusy(false);

    if (!res.ok) {
      setError(res.error ?? "승자 판정에 실패했습니다.");
      return;
    }
    setMessage(`‘${winnerName}’ 정찰대의 승리로 정찰 대결을 완료했습니다.`);
    await refreshScoutLeague(selectedClass.id);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">
            원정대 관리 (반 · Class)
          </h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            원정대 결성 · 집결 코드(Muster Code) · 원정대 깃발 · 원정대장/대원 배정과 원정 일지(진도 &amp; 원정대 내 순위)를 관리합니다.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/muster"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)]"
          >
            <Flag className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>집결소 보기</span>
          </Link>
          {selectedClass && (
            <button
              type="button"
              onClick={() => void loadClassDetails(selectedClass.id)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>원정 일지 새로고침</span>
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-[var(--patina)]/40 bg-[var(--patina-soft)] px-4 py-2.5 text-xs text-[var(--patina)]">
          {message}
        </div>
      )}

      {/* 원정대 선택 · 집결 코드 복사 · 신규 결성 */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {classes.map((cls) => {
              const prof = profilesMap.get(cls.id);
              const dotColor = prof?.bannerColor ?? EXPEDITION_BANNER_COLORS[0].hex;
              return (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => setSelectedId(cls.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                    selectedId === cls.id
                      ? "bg-[var(--primary)] text-white"
                      : "border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg)] hover:border-[var(--primary)]"
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: dotColor }}
                  />
                  <span>{cls.name}</span>
                  <span className="font-mono opacity-75">({cls.joinCode})</span>
                </button>
              );
            })}
            {classes.length === 0 && (
              <span className="text-xs text-[var(--fg-muted)]">
                아직 결성된 원정대가 없습니다.
              </span>
            )}
          </div>

          {selectedClass && (
            <button
              type="button"
              onClick={() => void handleCopyMusterCode(selectedClass.joinCode)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--primary)]/50 bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--primary)] cursor-pointer"
              title="집결 코드 복사 (대원에게 공유)"
            >
              <span className="text-[var(--fg-muted)]">집결 코드</span>
              <code className="font-mono font-bold text-[var(--primary)]">
                {selectedClass.joinCode}
              </code>
              {copiedCode ? (
                <Check className="w-3.5 h-3.5 text-[var(--patina)]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[var(--fg-muted)]" />
              )}
            </button>
          )}
        </div>

        {isAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
            <form onSubmit={handleCreateClass} className="flex items-center gap-2">
              <input
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="새 원정대 이름 (예: 남극 기지 1기 원정대)"
                className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>원정대 결성</span>
              </button>
            </form>

            {selectedClass && (
              <form onSubmit={handleRenameClass} className="flex items-center gap-2">
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  placeholder="선택 원정대 이름 수정"
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="rounded-xl border border-[var(--border-strong)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
                >
                  이름 변경
                </button>
              </form>
            )}
          </div>
        )}
      </section>

      {selectedClass && (
        <>
          {/* 원정대 깃발 (Expedition Banner) 편집 카드 */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Flag className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="font-display text-base font-bold">
                  원정대 깃발 (Expedition Banner)
                </h2>
              </div>
              <span className="text-[11px] text-[var(--fg-muted)]">
                아스트롤라베 집결소(`/muster`)에 대원들에게 표시되는 공식 표식입니다.
              </span>
            </div>

            <form
              onSubmit={handleSaveBanner}
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
              {/* 실시간 깃발 미리보기 */}
              <div className="lg:col-span-5 space-y-3">
                <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
                  실시간 깃발 미리보기
                </div>
                <ExpeditionBannerVisual
                  name={selectedClass.name}
                  motto={motto}
                  bannerColor={bannerColor}
                  bannerCrest={bannerCrest}
                />
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[var(--primary)]" />
                      <span>부여된 공동 목표 문장</span>
                    </span>
                    <span className="font-mono text-[var(--fg-muted)]">
                      {goalCrests.length}/{EXPEDITION_GOAL_CRESTS.length}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {goalCrests.length === 0 ? (
                      <span className="text-[11px] text-[var(--fg-muted)]">
                        아직 부여된 공동 목표 문장이 없습니다.
                      </span>
                    ) : (
                      goalCrests.map((gid) => {
                        const preset = EXPEDITION_GOAL_CRESTS.find((g) => g.id === gid);
                        if (!preset) return null;
                        return (
                          <span
                            key={gid}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/50 bg-[var(--primary)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]"
                          >
                            <Check className="w-3 h-3" />
                            <span>{preset.label}</span>
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* 색상 · 문장 · 모토 · 공동 목표 문장 설정 */}
              <div className="lg:col-span-7 space-y-4">
                {/* 깃발 색상 */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold">깃발 색상</div>
                  <div className="flex flex-wrap gap-2">
                    {EXPEDITION_BANNER_COLORS.map((color) => {
                      const active =
                        bannerColor.toLowerCase() === color.hex.toLowerCase();
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => setBannerColor(color.hex)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--fg)]"
                              : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
                          }`}
                          title={color.description}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/25"
                            style={{ backgroundColor: color.hex }}
                          />
                          <span>{color.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 깃발 문장 */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold">깃발 문장 (Crest)</div>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {EXPEDITION_CRESTS.map((crest) => {
                      const active = bannerCrest === crest.id;
                      return (
                        <button
                          key={crest.id}
                          type="button"
                          onClick={() => setBannerCrest(crest.id)}
                          className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold cursor-pointer transition ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]"
                              : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
                          }`}
                          title={crest.description}
                        >
                          <ExpeditionCrestSvg crest={crest.id} className="w-5 h-5" />
                          <span>{crest.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 원정대 모토 */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="expedition-motto-input"
                    className="block text-xs font-bold"
                  >
                    원정대 모토
                  </label>
                  <input
                    id="expedition-motto-input"
                    type="text"
                    maxLength={120}
                    value={motto}
                    onChange={(e) => setMotto(e.target.value)}
                    placeholder="예: 전원 낙오 없이 비나리아 대양을 완주하는 네트워크 원정대"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
                  />
                </div>

                {/* 공동 목표 문장 부여/해제 */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold">공동 목표 문장 부여 · 해제</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {EXPEDITION_GOAL_CRESTS.map((goal) => {
                      const active = goalCrests.includes(goal.id);
                      return (
                        <button
                          key={goal.id}
                          type="button"
                          onClick={() => handleToggleGoalCrest(goal.id)}
                          className={`rounded-xl border p-2.5 text-left text-xs transition cursor-pointer ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--fg)]"
                              : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 font-bold">
                            <span>{goal.label}</span>
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                                active
                                  ? "bg-[var(--primary)] text-white"
                                  : "bg-[var(--border)] text-[var(--fg-muted)]"
                              }`}
                            >
                              {active ? "부여됨" : "미부여"}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] opacity-80">
                            {goal.condition}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingBanner || !supabaseConfigured}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-white transition hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingBanner ? "저장 중..." : "원정대 깃발 저장"}</span>
                  </button>
                </div>
              </div>
            </form>
          </section>

          {/* 원정대장 배정 & 대원 멤버 관리 */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {isAdmin && (
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
                <h2 className="font-display text-sm font-bold">
                  원정대장 (강사) 배정 ({assignedTeachers.length})
                </h2>
                <div className="flex items-center gap-2">
                  <select
                    value={pickTeacherId}
                    onChange={(e) => setPickTeacherId(e.target.value)}
                    className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                  >
                    <option value="">승인된 원정대장(강사) 선택...</option>
                    {approvedTeachers.map((t) => (
                      <option key={t.userId} value={t.userId}>
                        {t.name} ({t.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void handleAssignTeacher()}
                    className="rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                  >
                    배정
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {assignedTeachers.map((t) => (
                    <span
                      key={t.userId}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                    >
                      <span>{t.name}</span>
                      <button
                        type="button"
                        onClick={() => void handleUnassignTeacher(t)}
                        className="text-red-500 hover:underline cursor-pointer"
                        title="원정대장 배정 해제"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
              <h2 className="font-display text-sm font-bold">
                원정대 대원 (수강생) ({members.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={pickCandidateId}
                  onChange={(e) => setPickCandidateId(e.target.value)}
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                >
                  <option value="">추가할 승인 대원(수강생) 선택...</option>
                  {candidates.map((c) => (
                    <option key={c.userId} value={c.userId}>
                      {c.name} ({c.email})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handleAddMember()}
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--patina)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>추가</span>
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1.5">
                {members.map((m) => (
                  <div
                    key={m.userId}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                  >
                    <span className="font-semibold">{m.displayName}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleResetProgress(m)}
                        className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)] hover:text-[var(--primary)] cursor-pointer"
                        title="Ping9 진도 초기화"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>초기화</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveMember(m)}
                        className="text-red-500 hover:text-red-400 cursor-pointer"
                        title="원정대에서 제외"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 원정 일지 (Expedition Log · 진도 & 원정대 내 순위) */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ScrollText className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="font-display text-base font-bold">
                  원정 일지 (Expedition Log · 진도 &amp; 원정대 내 순위)
                </h2>
              </div>
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold"
              >
                {Object.entries(PING9_UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
                <option value="all">전체 77개 레슨</option>
              </select>
            </div>

            {rankedMembers.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                이 원정대에 등록된 대원이 없습니다.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                      <th className="py-2 pr-2 text-center whitespace-nowrap">순위</th>
                      <th className="py-2 pr-3 text-left sticky left-0 bg-[var(--surface)]">
                        대원
                      </th>
                      <th className="py-2 px-2 text-center whitespace-nowrap">총 완료</th>
                      {filteredLessons.map((l) => (
                        <th
                          key={l.id}
                          className="py-2 px-1.5 text-center font-mono text-[10px] whitespace-nowrap"
                          title={l.title}
                        >
                          {l.unit.toUpperCase()}-{l.order}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {rankedMembers.map(({ member: m, passed, passedCount, rank }) => (
                      <tr key={m.userId}>
                        <td className="py-2 pr-2 text-center font-mono font-bold tabular-nums whitespace-nowrap">
                          {rank <= 3 && passedCount > 0 ? (
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-[var(--primary)]/15 px-2 py-0.5 text-[11px] text-[var(--primary)]">
                              <Trophy className="w-3 h-3" />
                              <span>{rank}위</span>
                            </span>
                          ) : (
                            <span className="text-[var(--fg-muted)]">{rank}위</span>
                          )}
                        </td>
                        <td className="py-2 pr-3 font-semibold whitespace-nowrap sticky left-0 bg-[var(--surface)]">
                          {m.displayName}
                        </td>
                        <td className="py-2 px-2 text-center font-mono font-bold tabular-nums text-[var(--patina)]">
                          {passedCount}/{PING9_LESSONS.length}
                        </td>
                        {filteredLessons.map((l) => {
                          const ok = passed.has(l.id);
                          return (
                            <td key={l.id} className="py-2 px-1.5 text-center">
                              <span
                                className={`inline-block h-4 w-4 rounded text-[10px] leading-4 ${
                                  ok
                                    ? "bg-[var(--patina)] text-white font-bold"
                                    : "bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                                }`}
                                title={`${m.displayName} · ${l.title}: ${ok ? "통과" : "미통과"}`}
                              >
                                {ok ? "✓" : "·"}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 정찰대 운영 (지도 조각 지급 · 1:1 정찰 대결 개설/승자 판정) */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="font-display text-base font-bold">
                  정찰대 운영 (지도 조각 지급 · 1:1 정찰 대결)
                </h2>
              </div>
              <span className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                정찰대 {scoutLeague?.parties.length ?? 0}개 · 대결{" "}
                {scoutLeague?.duels.length ?? 0}건
              </span>
            </div>

            {(scoutLeague?.parties.length ?? 0) === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                이 원정대에 결성된 정찰대가 아직 없습니다. 대원들이 아스트롤라베 집결소(`/muster`)에서 정찰대를 결성하면 지도 조각 지급과 1:1 정찰 대결을 운영할 수 있습니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 지도 조각 지급 폼 */}
                <form
                  onSubmit={handleAwardFragments}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-3"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Award className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>지도 조각 지급</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={awardPartyId}
                      onChange={(e) => setAwardPartyId(e.target.value)}
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                      aria-label="지도 조각 지급 대상 정찰대"
                    >
                      {scoutLeague?.parties.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (평균 {p.avgFragments.toFixed(1)} · {p.memberCount}인)
                        </option>
                      ))}
                    </select>

                    <select
                      value={awardSource}
                      onChange={(e) =>
                        handleSelectAwardSource(
                          e.target.value as ScoutFragmentRuleId
                        )
                      }
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                      aria-label="지급 사유"
                    >
                      {SCOUT_FRAGMENT_RULES.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.label} ({r.pointsLabel})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={awardSeaKey}
                      onChange={(e) =>
                        setAwardSeaKey(e.target.value as ScoutSeaKey | "")
                      }
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                      aria-label="관련 해역"
                    >
                      <option value="">공통 (해역 미지정)</option>
                      {SCOUT_SEA_KEYS.map((sea) => (
                        <option key={sea.key} value={sea.key}>
                          {sea.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min={1}
                      max={500}
                      value={awardPoints}
                      onChange={(e) =>
                        setAwardPoints(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-mono tabular-nums"
                      aria-label="지급 조각 수"
                    />

                    <input
                      type="text"
                      maxLength={200}
                      value={awardNote}
                      onChange={(e) => setAwardNote(e.target.value)}
                      placeholder="메모 (선택)"
                      className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={scoutBusy || !awardPartyId}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>지도 조각 지급</span>
                    </button>
                  </div>
                </form>

                {/* 1:1 정찰 대결 개설 & 승자 판정 */}
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Swords className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>1:1 정찰 대결 개설 · 승자 판정</span>
                  </div>

                  {(scoutLeague?.parties.length ?? 0) >= 2 ? (
                    <form onSubmit={handleCreateDuel} className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={duelChallengerId}
                          onChange={(e) => setDuelChallengerId(e.target.value)}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                          aria-label="도전 정찰대"
                        >
                          {scoutLeague?.parties.map((p) => (
                            <option key={p.id} value={p.id}>
                              도전: {p.name}
                            </option>
                          ))}
                        </select>
                        <select
                          value={duelOpponentId}
                          onChange={(e) => setDuelOpponentId(e.target.value)}
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                          aria-label="상대 정찰대"
                        >
                          {scoutLeague?.parties.map((p) => (
                            <option key={p.id} value={p.id}>
                              상대: {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          value={duelQuestSet}
                          onChange={(e) => setDuelQuestSet(e.target.value)}
                          placeholder="의뢰 세트명 (예: 3주차 라우팅 합동 의뢰)"
                          className="flex-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={duelWager}
                          onChange={(e) =>
                            setDuelWager(Math.max(0, Number(e.target.value) || 0))
                          }
                          className="w-20 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1.5 text-xs font-mono tabular-nums"
                          title="걸린 지도 조각"
                          aria-label="걸린 지도 조각"
                        />
                        <button
                          type="submit"
                          disabled={
                            scoutBusy ||
                            !duelChallengerId ||
                            !duelOpponentId ||
                            duelChallengerId === duelOpponentId ||
                            duelQuestSet.trim().length < 2
                          }
                          className="rounded-lg bg-[var(--patina)] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50 cursor-pointer shrink-0"
                        >
                          대결 개설
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      1:1 정찰 대결을 개설하려면 최소 2개 이상의 정찰대가 필요합니다.
                    </p>
                  )}

                  {/* 진행 중/완료 대결 목록 */}
                  {(scoutLeague?.duels.length ?? 0) > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[var(--border)] max-h-44 overflow-y-auto">
                      {scoutLeague?.duels.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-[11px] flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold truncate">
                              {d.challengerPartyName} vs {d.opponentPartyName}
                            </div>
                            <div className="text-[10px] text-[var(--fg-muted)] truncate">
                              {d.questSetName} · {d.wagerFragments} 조각
                            </div>
                          </div>
                          {d.status === "completed" ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--patina)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--patina)]">
                              <Trophy className="w-3 h-3" />
                              <span>승: {d.winnerPartyName}</span>
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={scoutBusy}
                                onClick={() =>
                                  void handleCompleteDuel(
                                    d.id,
                                    d.challengerPartyId,
                                    d.challengerPartyName
                                  )
                                }
                                className="rounded border border-[var(--primary)]/60 px-2 py-0.5 text-[10px] font-bold text-[var(--primary)] hover:bg-[var(--primary)]/10 cursor-pointer"
                              >
                                {d.challengerPartyName} 승
                              </button>
                              <button
                                type="button"
                                disabled={scoutBusy}
                                onClick={() =>
                                  void handleCompleteDuel(
                                    d.id,
                                    d.opponentPartyId,
                                    d.opponentPartyName
                                  )
                                }
                                className="rounded border border-[var(--primary)]/60 px-2 py-0.5 text-[10px] font-bold text-[var(--primary)] hover:bg-[var(--primary)]/10 cursor-pointer"
                              >
                                {d.opponentPartyName} 승
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 막힘(실패) 통계 TOP */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--primary)]" />
              <h2 className="font-display text-base font-bold">
                자주 막히는 검증 항목 TOP
              </h2>
            </div>
            {failedStats.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                최근 실패 기록이 없습니다.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {failedStats.map((st, idx) => (
                  <div
                    key={`${st.lessonId}-${st.checkLabel}-${idx}`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold truncate">
                        {st.lessonId}
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate">
                        {st.checkLabel}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-red-500/15 px-2 py-0.5 font-mono text-[11px] font-bold text-red-500">
                      {st.failures}회
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

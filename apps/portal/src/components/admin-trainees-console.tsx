"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Radar,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import {
  computeMonitoringSummary,
  PING9_SECTORS,
  serializeTraineesCsv,
  TRAINEE_STATUS_LABELS,
  type RawClassRow,
  type TraineeMonitoringRow,
  type TraineeStatus,
} from "@/lib/trainee-monitoring";

interface AdminTraineesConsoleProps {
  initialRows: TraineeMonitoringRow[];
  classes: RawClassRow[];
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

type StatusFilter = "all" | "attention" | TraineeStatus;

const STATUS_BADGE_STYLE: Record<TraineeStatus, string> = {
  active: "border-[var(--patina)]/40 bg-[var(--patina-soft)] text-[var(--patina)]",
  overdue: "border-red-700/35 bg-red-700/10 text-[var(--danger)]",
  stuck: "border-amber-700/35 bg-amber-700/12 text-amber-800 dark:text-amber-300",
  inactive: "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]",
  not_started: "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]",
};

const ACADEMY_TABS = [
  { key: "ping9", label: "남극 Ping9 기지 · 네트워크", live: true },
  { key: "linux", label: "쉘리아 리눅스", live: false },
  { key: "sw", label: "청사진 SW 공학", live: false },
  { key: "data", label: "메트리카 데이터", live: false },
] as const;

export function AdminTraineesConsole({
  initialRows,
  classes,
  isAdmin,
  supabaseConfigured,
}: AdminTraineesConsoleProps) {
  const [selectedClassId, setSelectedClassId] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [query, setQuery] = useState<string>("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialRows.filter((row) => {
      if (selectedClassId !== "all" && !row.classIds.includes(selectedClassId)) {
        return false;
      }
      if (statusFilter === "attention") {
        if (row.status === "active") return false;
      } else if (statusFilter !== "all" && row.status !== statusFilter) {
        return false;
      }
      if (q.length > 0) {
        const hay = `${row.displayName} ${row.email} ${row.classNames.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialRows, selectedClassId, statusFilter, query]);

  const summary = useMemo(() => computeMonitoringSummary(filteredRows), [filteredRows]);

  const selectedTrainee = useMemo(
    () => initialRows.find((r) => r.userId === selectedUserId) ?? null,
    [initialRows, selectedUserId]
  );

  function handleExportCsv() {
    const csv = serializeTraineesCsv(filteredRows);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `compazplay-ping9-trainees-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Header & Unified Admin Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            title="컴파즈 쉘터로 돌아가기"
            aria-label="컴파즈 쉘터로 돌아가기"
            className="shrink-0 rounded-full transition hover:opacity-85"
          >
            <CompassLogo className="w-10 h-10" />
          </Link>
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>컴파즈 쉘터로 돌아가기</span>
            </Link>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-0.5 flex items-center gap-2">
              <Radar className="w-5 h-5 text-[var(--patina)]" />
              <span>교육생 학습 관제 콘솔</span>
            </h1>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              남극 Ping9 기지를 시작으로 교육생의 실시간 진도, 과제 지연, 반복 오답 정체 구간을 한눈에 파악합니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="관리자 섹션 전환"
            className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs"
          >
            <span className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-semibold">
              교육생 관제
            </span>
            <Link
              href="/admin/roadmaps"
              className="px-3 py-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
            >
              로드맵 관리
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className="px-3 py-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
              >
                교육 사이트 관리
              </Link>
            )}
          </nav>
          {supabaseConfigured && <LogoutConfirmButton />}
        </div>
      </div>

      {!supabaseConfigured && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-2.5 text-xs text-[var(--fg-muted)]">
          초안 미리보기 데이터로 표시 중입니다. 운영 환경에서는 Supabase 공용 DB(`progress`, `attempts`, `classes`, `assignments`)와 실시간 연동됩니다.
        </div>
      )}

      {/* Multi-Academy Expansion Tabs (Ping9 Live First) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {ACADEMY_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              disabled={!tab.live}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                tab.live
                  ? "bg-[var(--patina)] text-white shadow-sm cursor-pointer"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] opacity-60 cursor-not-allowed"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono ${
                  tab.live ? "bg-white/20 text-white" : "bg-[var(--surface-subtle)]"
                }`}
              >
                {tab.live ? "LIVE" : "연동 예정"}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--primary)] transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>CSV 리포트 ({filteredRows.length}명)</span>
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--fg-muted)]">
            <span>관제 대상 교육생</span>
            <Users className="w-4 h-4 text-[var(--primary)]" />
          </div>
          <div className="font-display text-2xl font-bold mt-1">
            {summary.totalTrainees}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">명</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--fg-muted)]">
            <span>최근 7일 활성 학습자</span>
            <Activity className="w-4 h-4 text-[var(--patina)]" />
          </div>
          <div className="font-display text-2xl font-bold mt-1 text-[var(--patina)]">
            {summary.activeLast7d}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">명</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--fg-muted)]">
            <span>Ping9 평균 진도율</span>
            <CheckCircle2 className="w-4 h-4 text-[var(--primary)]" />
          </div>
          <div className="font-display text-2xl font-bold mt-1">{summary.avgPing9Percent}%</div>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--fg-muted)]">
            <span>주의 필요 (지연·정체·미접속)</span>
            <ShieldAlert
              className={`w-4 h-4 ${
                summary.attentionCount > 0 ? "text-[var(--danger)]" : "text-[var(--fg-muted)]"
              }`}
            />
          </div>
          <div
            className={`font-display text-2xl font-bold mt-1 ${
              summary.attentionCount > 0 ? "text-[var(--danger)]" : "text-[var(--fg)]"
            }`}
          >
            {summary.attentionCount}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">
              명 (지연 {summary.overdueCount} · 정체 {summary.stuckCount})
            </span>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ["all", "전체"],
              ["attention", "주의 필요"],
              ["overdue", "과제 지연"],
              ["stuck", "실습 정체"],
              ["inactive", "장기 미접속"],
              ["active", "순항 중"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                statusFilter === key
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="소속 반 필터"
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium"
          >
            <option value="all">전체 반 ({classes.length})</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.join_code})
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="이름, 이메일, 반 검색..."
              className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>
      </div>

      {/* Trainee Matrix Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] text-[var(--fg-muted)]">
                <th className="py-3 px-4 font-semibold">교육생</th>
                <th className="py-3 px-3 font-semibold">소속 반</th>
                <th className="py-3 px-3 font-semibold">Ping9 전체 진도</th>
                <th className="py-3 px-3 font-semibold">남극 6대 거점별 달성</th>
                <th className="py-3 px-3 font-semibold">과제</th>
                <th className="py-3 px-3 font-semibold">성공률 / 정체</th>
                <th className="py-3 px-3 font-semibold">최근 활동</th>
                <th className="py-3 px-4 font-semibold text-right">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-[var(--fg-muted)]">
                    조건에 해당하는 교육생 기록이 없습니다.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.userId}
                    onClick={() => setSelectedUserId(row.userId)}
                    className={`transition cursor-pointer hover:bg-[var(--surface-subtle)]/75 ${
                      selectedUserId === row.userId ? "bg-[var(--brass-soft)]/45" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-bold text-[var(--fg)]">{row.displayName}</div>
                      <div className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                        {row.email || row.userId.slice(0, 8)}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-[var(--fg-muted)]">
                      {row.classNames.length > 0 ? row.classNames.join(", ") : "미배정"}
                    </td>
                    <td className="py-3 px-3 min-w-[140px]">
                      <div className="flex items-center justify-between font-mono text-[11px]">
                        <span className="font-bold">{row.ping9Percent}%</span>
                        <span className="text-[var(--fg-muted)]">
                          {row.ping9PassedCount}/{row.ping9TotalLessons}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--patina)]"
                          style={{ width: `${row.ping9Percent}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1" title="기초·스위치·라우팅·서비스·보안·계층">
                        {row.sectorProgress.map((sec) => (
                          <div
                            key={sec.key}
                            title={`${sec.label} (${sec.code}): ${sec.done}/${sec.total} (${sec.percent}%)`}
                            className="w-7 flex flex-col items-center gap-0.5"
                          >
                            <div className="w-full h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${sec.percent}%`,
                                  backgroundColor:
                                    sec.percent >= 100
                                      ? "var(--patina)"
                                      : sec.percent > 0
                                        ? "var(--primary)"
                                        : "transparent",
                                }}
                              />
                            </div>
                            <span className="text-[9px] text-[var(--fg-muted)]">
                              {sec.shortLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono">
                      {row.assignmentTotal === 0 ? (
                        <span className="text-[var(--fg-muted)]">-</span>
                      ) : (
                        <span className={row.assignmentOverdue > 0 ? "text-[var(--danger)] font-bold" : ""}>
                          {row.assignmentDone}/{row.assignmentTotal}
                          {row.assignmentOverdue > 0 && ` (지연 ${row.assignmentOverdue})`}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono">
                      <div>{row.successRate !== null ? `${row.successRate}%` : "-"}</div>
                      {row.stuckLessons.length > 0 && (
                        <div className="text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                          정체 {row.stuckLessons.length}건
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-mono text-[11px]">
                        {row.lastActiveAt ? row.lastActiveAt.slice(0, 10) : "기록 없음"}
                      </div>
                      {row.streakDays > 0 && (
                        <div className="inline-flex items-center gap-0.5 text-[10px] text-[var(--patina)]">
                          <Flame className="w-3 h-3" />
                          <span>{row.streakDays}일 연속</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                          STATUS_BADGE_STYLE[row.status]
                        }`}
                      >
                        {TRAINEE_STATUS_LABELS[row.status]}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Trainee Detail Slide-Over Drawer */}
      {selectedTrainee && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedUserId(null);
          }}
        >
          <div className="w-full max-w-xl h-full bg-[var(--bg)] border-l border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-lg font-bold">{selectedTrainee.displayName}</h2>
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-semibold ${
                      STATUS_BADGE_STYLE[selectedTrainee.status]
                    }`}
                  >
                    {TRAINEE_STATUS_LABELS[selectedTrainee.status]}
                  </span>
                </div>
                <div className="font-mono text-xs text-[var(--fg-muted)] mt-0.5">
                  {selectedTrainee.email || selectedTrainee.userId}
                  {selectedTrainee.classNames.length > 0 &&
                    ` · ${selectedTrainee.classNames.join(", ")}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId(null)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1.5 hover:border-[var(--primary)] cursor-pointer"
                aria-label="상세 창 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* 6-Sector Breakdown */}
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm">남극 Ping9 기지 · 6대 거점 진도</h3>
                  <span className="font-mono font-bold text-[var(--patina)]">
                    {selectedTrainee.ping9PassedCount}/{selectedTrainee.ping9TotalLessons} ({selectedTrainee.ping9Percent}%)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedTrainee.sectorProgress.map((sec) => (
                    <div
                      key={sec.key}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{sec.label}</span>
                        <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                          {sec.done}/{sec.total}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-[var(--border)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--patina)]"
                          style={{ width: `${sec.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Stuck Lessons & Failed Checks Diagnostic */}
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    <span>반복 오답 · 취약 지점 진단 (attempts 기반)</span>
                  </h3>
                  <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                    총 시도 {selectedTrainee.attemptCount}회 · 성공률{" "}
                    {selectedTrainee.successRate ?? "-"}%
                  </span>
                </div>

                {selectedTrainee.stuckLessons.length === 0 ? (
                  <p className="text-[var(--fg-muted)]">
                    3회 이상 반복 실패하며 정체 중인 미통과 레슨이 없습니다.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedTrainee.stuckLessons.map((item) => {
                      const sec = PING9_SECTORS.find((s) => s.key === item.sectorKey);
                      return (
                        <div
                          key={item.lessonId}
                          className="rounded-xl border border-amber-700/30 bg-amber-700/8 p-3 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-[var(--fg)]">
                              {item.lessonId}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--danger)] font-bold">
                              실패 {item.failCount}회 · {sec?.shortLabel}
                            </span>
                          </div>
                          {item.topFailedChecks.length > 0 && (
                            <div className="flex flex-wrap gap-1">
                              {item.topFailedChecks.map((chk) => (
                                <span
                                  key={chk}
                                  className="rounded-md border border-amber-700/30 bg-[var(--surface)] px-2 py-0.5 text-[10.5px]"
                                >
                                  {chk}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Assignments */}
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <h3 className="font-bold text-sm">
                  배정 과제 ({selectedTrainee.assignmentDone}/{selectedTrainee.assignmentTotal})
                </h3>
                {selectedTrainee.assignments.length === 0 ? (
                  <p className="text-[var(--fg-muted)]">소속 반에 배정된 과제가 없습니다.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedTrainee.assignments.map((a) => (
                      <li
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="font-mono font-semibold truncate">{a.lessonId}</div>
                          <div className="text-[10.5px] text-[var(--fg-muted)]">{a.className}</div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            a.done
                              ? "bg-[var(--patina-soft)] text-[var(--patina)]"
                              : a.overdue
                                ? "bg-red-700/12 text-[var(--danger)]"
                                : "bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                          }`}
                        >
                          {a.done
                            ? "완료"
                            : a.overdue
                              ? "기한 초과"
                              : a.dueAt
                                ? `마감 ${a.dueAt.slice(0, 10)}`
                                : "진행 중"}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Recent Passed Timeline */}
              <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
                <h3 className="font-bold text-sm flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[var(--primary)]" />
                  <span>최근 통과 레슨 (최대 10건)</span>
                </h3>
                {selectedTrainee.recentPassed.length === 0 ? (
                  <p className="text-[var(--fg-muted)]">아직 통과한 Ping9 레슨 기록이 없습니다.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedTrainee.recentPassed.map((item) => (
                      <li
                        key={`${item.lessonId}-${item.passedAt}`}
                        className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5"
                      >
                        <span className="font-mono font-semibold">{item.lessonId}</span>
                        <span className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                          {item.passedAt.slice(0, 16).replace("T", " ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <div className="flex justify-end gap-2 pt-1">
                <Link
                  href="/admin/roadmaps"
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--primary)]"
                >
                  <span>로드맵·인증 관리로 이동</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

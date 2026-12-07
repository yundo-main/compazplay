"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BookOpen, Plus, RefreshCw, RotateCcw, Trash2, UserPlus } from "lucide-react";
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
import { PING9_LESSONS, PING9_UNIT_LABELS } from "@/lib/ping9-lessons";

interface AdminClassesConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

export function AdminClassesConsole({
  isAdmin,
  supabaseConfigured,
}: AdminClassesConsoleProps) {
  const [classes, setClasses] = useState<EduClassRow[]>([]);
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
    if (clsList.length > 0 && !selectedId) {
      setSelectedId(clsList[0].id);
      setRenameValue(clsList[0].name);
    }
  }, [isAdmin, selectedId, supabaseConfigured]);

  const loadClassDetails = useCallback(async (classId: string) => {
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
    const [prog, stats] = await Promise.all([
      listMembersProgress(memberIds),
      listFailedCheckStats(memberIds),
    ]);
    setMatrix(prog);
    setFailedStats(stats);
  }, [isAdmin, supabaseConfigured]);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    if (selectedId) {
      const cls = classes.find((c) => c.id === selectedId);
      if (cls) setRenameValue(cls.name);
      void loadClassDetails(selectedId);
    }
  }, [selectedId, classes, loadClassDetails]);

  const filteredLessons = useMemo(
    () =>
      PING9_LESSONS.filter((l) => (unitFilter === "all" ? true : l.unit === unitFilter))
        .sort((a, b) => a.order - b.order),
    [unitFilter]
  );

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const err = await createEduClass(newClassName);
    if (err) {
      setError(err);
      return;
    }
    setNewClassName("");
    setMessage("새 반을 생성했습니다.");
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
    setMessage("반 이름을 변경했습니다.");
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
    setMessage("반에 학생을 추가했습니다.");
    await loadClassDetails(selectedClass.id);
  }

  async function handleRemoveMember(m: ClassMemberRow) {
    if (!selectedClass) return;
    if (!window.confirm(`${m.displayName} 학생을 이 반에서 제외할까요?`)) return;
    const err = await removeMemberFromClass(selectedClass.id, m.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${m.displayName} 학생을 제외했습니다.`);
    await loadClassDetails(selectedClass.id);
  }

  async function handleResetProgress(m: ClassMemberRow) {
    if (!window.confirm(`${m.displayName} 학생의 Ping9 레슨 진도를 초기화할까요?`)) return;
    const err = await resetMemberProgress(m.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${m.displayName} 학생의 진도를 초기화했습니다.`);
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
    setMessage("담당 교사를 배정했습니다.");
    await loadClassDetails(selectedClass.id);
  }

  async function handleUnassignTeacher(t: TeacherOptionRow) {
    if (!selectedClass) return;
    const err = await unassignTeacherFromClass(selectedClass.id, t.userId);
    if (err) {
      setError(err);
      return;
    }
    setMessage(`${t.name} 교사 배정을 해제했습니다.`);
    await loadClassDetails(selectedClass.id);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">반 관리 · Ping9 진도 매트릭스</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            반(학급) 생성·초대코드·교사/학생 배정과 Ping9 N×M 레슨 진도표 및 막힘 통계를 확인합니다.
          </p>
        </div>
        {selectedClass && (
          <button
            type="button"
            onClick={() => void loadClassDetails(selectedClass.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>진도 새로고침</span>
          </button>
        )}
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

      {/* 반 선택 및 생성 */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedId(cls.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                selectedId === cls.id
                  ? "bg-[var(--primary)] text-white"
                  : "border border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg)]"
              }`}
            >
              {cls.name} <span className="font-mono opacity-75">({cls.joinCode})</span>
            </button>
          ))}
        </div>

        {isAdmin && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
            <form onSubmit={handleCreateClass} className="flex items-center gap-2">
              <input
                type="text"
                value={newClassName}
                onChange={(e) => setNewClassName(e.target.value)}
                placeholder="새 반 이름 (예: 네트워크 1기)"
                className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>반 만들기</span>
              </button>
            </form>

            {selectedClass && (
              <form onSubmit={handleRenameClass} className="flex items-center gap-2">
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  placeholder="선택 반 이름 수정"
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
          {/* 교사 배정 & 학생 멤버 관리 */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {isAdmin && (
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
                <h2 className="font-display text-sm font-bold">담당 교사 배정 ({assignedTeachers.length})</h2>
                <div className="flex items-center gap-2">
                  <select
                    value={pickTeacherId}
                    onChange={(e) => setPickTeacherId(e.target.value)}
                    className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                  >
                    <option value="">승인된 교사 선택...</option>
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
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
              <h2 className="font-display text-sm font-bold">반 학생 멤버 ({members.length})</h2>
              <div className="flex items-center gap-2">
                <select
                  value={pickCandidateId}
                  onChange={(e) => setPickCandidateId(e.target.value)}
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                >
                  <option value="">추가할 승인 학생 선택...</option>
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
                        title="반에서 제외"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Ping9 진도 매트릭스 */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[var(--primary)]" />
                <h2 className="font-display text-base font-bold">Ping9 단원별 진도 매트릭스</h2>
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

            {members.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">이 반에 등록된 학생이 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                      <th className="py-2 pr-3 text-left sticky left-0 bg-[var(--surface)]">학생</th>
                      <th className="py-2 px-2 text-center">총 완료</th>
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
                    {members.map((m) => {
                      const passed = matrix.get(m.userId) ?? new Set<string>();
                      return (
                        <tr key={m.userId}>
                          <td className="py-2 pr-3 font-semibold whitespace-nowrap sticky left-0 bg-[var(--surface)]">
                            {m.displayName}
                          </td>
                          <td className="py-2 px-2 text-center font-mono font-bold text-[var(--patina)]">
                            {passed.size}/{PING9_LESSONS.length}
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
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 막힘(실패) 통계 TOP */}
          <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[var(--primary)]" />
              <h2 className="font-display text-base font-bold">자주 막히는 검증 항목 TOP</h2>
            </div>
            {failedStats.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">최근 실패 기록이 없습니다.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {failedStats.map((st, idx) => (
                  <div
                    key={`${st.lessonId}-${st.checkLabel}-${idx}`}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold truncate">{st.lessonId}</div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate">{st.checkLabel}</div>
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

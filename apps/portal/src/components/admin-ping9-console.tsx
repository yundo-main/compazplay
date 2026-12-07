"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import {
  deleteClassAssignment,
  listAdminClasses,
  listClassAssignments,
  listLessonClasses,
  toggleLessonClass,
  upsertClassAssignment,
  type AssignmentRow,
  type EduClassRow,
  type LessonClassRow,
} from "@/lib/admin-ping9";
import { PING9_LESSONS, PING9_UNIT_LABELS } from "@/lib/ping9-lessons";

interface AdminPing9ConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

export function AdminPing9Console({
  isAdmin,
  supabaseConfigured,
}: AdminPing9ConsoleProps) {
  const [classes, setClasses] = useState<EduClassRow[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [lessonClasses, setLessonClasses] = useState<LessonClassRow[]>([]);
  const [pickLessonId, setPickLessonId] = useState<string>(PING9_LESSONS[0]?.id ?? "");
  const [dueDate, setDueDate] = useState<string>("");
  const [unitFilter, setUnitFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!supabaseConfigured) return;
    const cls = await listAdminClasses();
    setClasses(cls);
    const clsIds = cls.map((c) => c.id);
    const [assigns, lcRes] = await Promise.all([
      listClassAssignments(clsIds),
      isAdmin ? listLessonClasses() : Promise.resolve({ rows: [], error: null }),
    ]);
    setAssignments(assigns);
    if (lcRes.error) setError(lcRes.error);
    setLessonClasses(lcRes.rows);
    if (cls.length > 0 && !selectedClassId) {
      setSelectedClassId(cls[0].id);
    }
  }, [isAdmin, selectedClassId, supabaseConfigured]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const classMap = useMemo(
    () => new Map(classes.map((c) => [c.id, c])),
    [classes]
  );

  const lessonTitleMap = useMemo(
    () => new Map(PING9_LESSONS.map((l) => [l.id, l.title])),
    []
  );

  const lessonClassSet = useMemo(() => {
    const s = new Set<string>();
    for (const row of lessonClasses) {
      s.add(`${row.lessonId}::${row.classId}`);
    }
    return s;
  }, [lessonClasses]);

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PING9_LESSONS.filter((l) => {
      if (unitFilter !== "all" && l.unit !== unitFilter) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) || l.id.toLowerCase().includes(q)
      );
    });
  }, [unitFilter, searchQuery]);

  async function handleCreateAssignment(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedClassId || !pickLessonId) return;
    setError(null);
    const dueIso = dueDate ? new Date(`${dueDate}T23:59:59`).toISOString() : null;
    const err = await upsertClassAssignment(selectedClassId, pickLessonId, dueIso);
    if (err) {
      setError(err);
      return;
    }
    setMessage("과제를 부여했습니다.");
    await loadAll();
  }

  async function handleDeleteAssignment(id: string) {
    const err = await deleteClassAssignment(id);
    if (err) {
      setError(err);
      return;
    }
    setMessage("과제를 삭제했습니다.");
    await loadAll();
  }

  async function handleToggleLessonClass(lessonId: string, classId: string, on: boolean) {
    const err = await toggleLessonClass(lessonId, classId, on);
    if (err) {
      setError(err);
      return;
    }
    await loadAll();
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Ping9 과제 · 레슨 반별 노출</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Ping9 네트워크 실습 레슨(77종)에 대한 반별 과제 발행 및 반별 레슨 공개 여부를 제어합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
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

      {/* 과제 부여 및 목록 */}
      <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
        <h2 className="font-display text-base font-bold">반별 과제 발행 ({assignments.length})</h2>
        <form onSubmit={handleCreateAssignment} className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
          >
            <option value="">반 선택...</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={pickLessonId}
            onChange={(e) => setPickLessonId(e.target.value)}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
          >
            {PING9_LESSONS.map((l) => (
              <option key={l.id} value={l.id}>
                [{l.unit.toUpperCase()}] {l.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pl-8 pr-3 py-2 text-xs"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>과제 부여</span>
          </button>
        </form>

        <div className="space-y-2">
          {assignments.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">부여된 과제가 없습니다.</p>
          ) : (
            assignments.map((a) => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="rounded bg-[var(--primary)]/15 px-2 py-0.5 font-bold text-[var(--primary)]">
                    {classMap.get(a.classId)?.name ?? a.classId}
                  </span>
                  <span className="font-semibold truncate">
                    {lessonTitleMap.get(a.lessonId) ?? a.lessonId}
                  </span>
                  <span className="font-mono text-[11px] text-[var(--fg-muted)]">({a.lessonId})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                    {a.dueAt ? `마감 ${a.dueAt.slice(0, 10)}` : "기한 없음"}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDeleteAssignment(a.id)}
                    className="text-red-500 hover:text-red-400 cursor-pointer"
                    title="과제 삭제"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* 레슨 반별 노출 제어 (관리자 전용) */}
      {isAdmin && (
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold">레슨 반별 노출 제어</h2>
              <p className="text-xs text-[var(--fg-muted)]">
                체크된 반이 없는 레슨은 전체 공개, 하나 이상 체크되면 해당 반에만 노출됩니다.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="레슨 검색"
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pl-8 pr-3 py-1.5 text-xs"
                />
              </div>
              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value)}
                className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
              >
                <option value="all">전체 단원 (77)</option>
                {Object.entries(PING9_UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto max-h-[520px] overflow-y-auto">
            <table className="w-full text-xs border-collapse">
              <thead className="sticky top-0 bg-[var(--surface)] z-10">
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2 pr-3 text-left">레슨</th>
                  {classes.map((c) => (
                    <th key={c.id} className="py-2 px-2 text-center whitespace-nowrap">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredLessons.map((l) => (
                  <tr key={l.id} className="hover:bg-[var(--surface-subtle)]/50">
                    <td className="py-2 pr-3">
                      <div className="font-semibold">{l.title}</div>
                      <div className="font-mono text-[10px] text-[var(--fg-muted)]">
                        {l.unit.toUpperCase()} · {l.id}
                      </div>
                    </td>
                    {classes.map((c) => {
                      const checked = lessonClassSet.has(`${l.id}::${c.id}`);
                      return (
                        <td key={c.id} className="py-2 px-2 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              void handleToggleLessonClass(l.id, c.id, e.target.checked)
                            }
                            aria-label={`${l.title} - ${c.name} 노출`}
                            className="h-4 w-4 accent-[var(--primary)] cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}

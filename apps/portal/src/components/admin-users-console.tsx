"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Pencil, RefreshCw, Search, Shield, Trash2, UserCheck, UserX } from "lucide-react";
import {
  changeUserRole,
  decideStudentRequest,
  decideTeacherRequest,
  getSignupApprovalRequired,
  listAdminUsers,
  listPendingStudentRequests,
  listPendingTeacherRequests,
  setSignupApprovalRequired,
  setUserDisplayName,
  withdrawUserByAdmin,
  type AdminUserRow,
  type PendingRequestRow,
} from "@/lib/admin-ping9";

interface AdminUsersConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

const ROLE_LABELS: Record<AdminUserRow["role"], string> = {
  admin: "관리자",
  teacher: "교사",
  student: "학생",
  unapproved: "미승인",
};

export function AdminUsersConsole({
  isAdmin,
  supabaseConfigured,
}: AdminUsersConsoleProps) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [studentReqs, setStudentReqs] = useState<PendingRequestRow[]>([]);
  const [teacherReqs, setTeacherReqs] = useState<PendingRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | AdminUserRow["role"]>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [approvalRequired, setApprovalRequired] = useState(false);
  const [togglingApproval, setTogglingApproval] = useState(false);

  const loadAll = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const [uRes, sReqs, tReqs, reqApproval] = await Promise.all([
      isAdmin ? listAdminUsers() : Promise.resolve({ users: [], error: null }),
      listPendingStudentRequests(),
      isAdmin ? listPendingTeacherRequests() : Promise.resolve([]),
      getSignupApprovalRequired(),
    ]);
    if (uRes.error) setError(uRes.error);
    setUsers(uRes.users);
    setStudentReqs(sReqs);
    setTeacherReqs(tReqs);
    setApprovalRequired(reqApproval);
    setLoading(false);
  }, [isAdmin, supabaseConfigured]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    });
  }, [users, query, roleFilter]);

  async function handleRoleChange(
    userId: string,
    role: "teacher" | "student" | "admin" | "demote-admin"
  ) {
    if (role === "demote-admin" && !window.confirm("관리자 권한을 해제할까요?")) return;
    const err = await changeUserRole(userId, role);
    if (err) {
      setError(err);
      return;
    }
    setNotice("역할이 변경되었습니다.");
    await loadAll();
  }

  async function handleRename(userId: string) {
    const err = await setUserDisplayName(userId, editingName);
    if (err) {
      setError(err);
      return;
    }
    setEditingId(null);
    setEditingName("");
    setNotice("표시 이름이 수정되었습니다.");
    await loadAll();
  }

  async function handleWithdraw(u: AdminUserRow) {
    if (!window.confirm(`${u.name} (${u.email}) 계정을 탈퇴 처리할까요?`)) return;
    const err = await withdrawUserByAdmin(u.userId);
    if (err) {
      setError(err);
      return;
    }
    setNotice(`${u.name} 계정을 탈퇴 처리했습니다.`);
    await loadAll();
  }

  async function handleDecideStudent(req: PendingRequestRow, approve: boolean) {
    const err = await decideStudentRequest(req.id, approve);
    if (err) {
      setError(err);
      return;
    }
    setNotice(`${req.name} 학생 신청을 ${approve ? "승인" : "거절"}했습니다.`);
    await loadAll();
  }

  async function handleDecideTeacher(req: PendingRequestRow, approve: boolean) {
    const err = await decideTeacherRequest(req.id, approve);
    if (err) {
      setError(err);
      return;
    }
    setNotice(`${req.name} 교사 신청을 ${approve ? "승인" : "거절"}했습니다.`);
    await loadAll();
  }

  async function handleToggleApproval() {
    if (!isAdmin || togglingApproval) return;
    setTogglingApproval(true);
    setError(null);
    setNotice(null);
    const next = !approvalRequired;
    const res = await setSignupApprovalRequired(next);
    setTogglingApproval(false);
    if (res.error) {
      setError(res.error);
      return;
    }
    setApprovalRequired(res.enabled);
    setNotice(
      res.enabled
        ? "전체 사이트 회원가입 승인제가 활성화되었습니다. 미승인 계정은 승인 대기 화면으로 이동합니다."
        : "전체 사이트 회원가입 승인제가 비활성화되었습니다. 모든 로그인 회원이 포털을 이용할 수 있습니다."
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">사용자 · 권한 · 가입 승인</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            Ping9 및 포털 공용 회원의 역할 변경, 표시 이름 수정, 학생·교사 승인, 탈퇴 관리를 수행합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>새로고침</span>
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-[var(--patina)]/40 bg-[var(--patina-soft)] px-4 py-2.5 text-xs text-[var(--patina)]">
          {notice}
        </div>
      )}

      {isAdmin && (
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <h2 className="font-display text-sm font-bold">
                가입 시 관리자 승인 필수 (전체 사이트 적용)
              </h2>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  approvalRequired
                    ? "bg-[var(--patina-soft)] text-[var(--patina)] border border-[var(--patina)]/40"
                    : "bg-[var(--surface-subtle)] text-[var(--fg-muted)] border border-[var(--border)]"
                }`}
              >
                {approvalRequired ? "ON · 승인제 운영 중" : "OFF · 자유 가입"}
              </span>
            </div>
            <p className="text-xs text-[var(--fg-muted)]">
              활성화하면 관리자·교사 및 승인된 학생을 제외한 신규/미승인 회원은 포털과 연결된 모든 학습 사이트 접근이 제한되고 승인 대기 화면으로 이동합니다.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={approvalRequired}
            disabled={togglingApproval || !supabaseConfigured}
            onClick={() => void handleToggleApproval()}
            className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border transition cursor-pointer disabled:opacity-50 ${
              approvalRequired
                ? "border-[var(--patina)] bg-[var(--patina)]"
                : "border-[var(--border-strong)] bg-[var(--surface-subtle)]"
            }`}
          >
            <span className="sr-only">가입 시 관리자 승인 필수 토글</span>
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                approvalRequired ? "translate-x-7" : "translate-x-1"
              }`}
            />
          </button>
        </section>
      )}

      {/* 대기 중인 승인 요청 */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">학생 가입 승인 대기 ({studentReqs.length})</h2>
          </div>
          {studentReqs.length === 0 ? (
            <p className="text-xs text-[var(--fg-muted)]">대기 중인 학생 신청이 없습니다.</p>
          ) : (
            <ul className="space-y-2">
              {studentReqs.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold truncate">{r.name}</div>
                    <div className="text-[11px] text-[var(--fg-muted)] truncate">{r.email}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void handleDecideStudent(r, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--patina)] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>승인</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDecideStudent(r, false)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      <UserX className="w-3 h-3" />
                      <span>거절</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {isAdmin && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <h2 className="font-display text-sm font-bold">교사 권한 신청 대기 ({teacherReqs.length})</h2>
            {teacherReqs.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">대기 중인 교사 신청이 없습니다.</p>
            ) : (
              <ul className="space-y-2">
                {teacherReqs.map((r) => (
                  <li
                    key={r.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{r.name}</div>
                      <div className="text-[11px] text-[var(--fg-muted)] truncate">{r.email}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleDecideTeacher(r, true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                      >
                        <Shield className="w-3 h-3" />
                        <span>승인</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecideTeacher(r, false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                      >
                        <span>거절</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 전체 사용자 목록 (관리자 전용) */}
      {isAdmin && (
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="이름 또는 이메일 검색"
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(["all", "admin", "teacher", "student", "unapproved"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    roleFilter === r
                      ? "bg-[var(--primary)] text-white"
                      : "border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                  }`}
                >
                  {r === "all" ? `전체 (${users.length})` : ROLE_LABELS[r]}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                  <th className="py-2 pr-3 font-semibold">이름</th>
                  <th className="py-2 pr-3 font-semibold">이메일</th>
                  <th className="py-2 pr-3 font-semibold">역할</th>
                  <th className="py-2 font-semibold text-right">권한 / 관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredUsers.map((u) => (
                  <tr key={u.userId} className="hover:bg-[var(--surface-subtle)]/50">
                    <td className="py-2.5 pr-3">
                      {editingId === u.userId ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-xs w-32"
                          />
                          <button
                            type="button"
                            onClick={() => void handleRename(u.userId)}
                            className="rounded-lg bg-[var(--patina)] p-1 text-white cursor-pointer"
                            title="저장"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 font-semibold">
                          <span>{u.name}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(u.userId);
                              setEditingName(u.name);
                            }}
                            className="text-[var(--fg-muted)] hover:text-[var(--primary)] cursor-pointer"
                            title="이름 수정"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[var(--fg-muted)]">
                      {u.email}
                      {u.withdrawAt && (
                        <span className="ml-2 rounded bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-500">
                          탈퇴 유예
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-bold">
                        {ROLE_LABELS[u.role]}
                      </span>
                    </td>
                    <td className="py-2.5 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {u.role !== "teacher" && u.role !== "admin" && (
                          <button
                            type="button"
                            onClick={() => void handleRoleChange(u.userId, "teacher")}
                            className="rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[11px] font-semibold hover:border-[var(--primary)] cursor-pointer"
                          >
                            교사로 승격
                          </button>
                        )}
                        {u.role === "teacher" && (
                          <button
                            type="button"
                            onClick={() => void handleRoleChange(u.userId, "student")}
                            className="rounded-lg border border-[var(--border-strong)] px-2 py-1 text-[11px] font-semibold cursor-pointer"
                          >
                            학생으로
                          </button>
                        )}
                        {u.role !== "admin" ? (
                          <button
                            type="button"
                            onClick={() => void handleRoleChange(u.userId, "admin")}
                            className="rounded-lg border border-[var(--primary)]/50 bg-[var(--primary)]/10 px-2 py-1 text-[11px] font-bold text-[var(--primary)] cursor-pointer"
                          >
                            ★ 관리자
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleRoleChange(u.userId, "demote-admin")}
                            className="rounded-lg border border-red-500/40 px-2 py-1 text-[11px] font-semibold text-red-500 cursor-pointer"
                          >
                            관리자 해제
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleWithdraw(u)}
                          className="rounded-lg border border-red-500/30 p-1 text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="탈퇴 처리"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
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

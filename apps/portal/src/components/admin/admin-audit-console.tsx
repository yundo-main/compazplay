"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Minus,
  ScrollText,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { assignAdminRoleAction } from "@/app/admin/audit/actions";
import {
  ADMIN_AUDIT_ACTION_LABELS,
  getAdminAuditActionLabel,
  type AdminAuditLogRow,
} from "@/lib/admin/audit";
import {
  ADMIN_AREAS,
  ADMIN_ROLE_META,
  ADMIN_ROLE_TIERS,
  canAccessAdminArea,
  type AdminArea,
  type AdminRoleRow,
  type AdminRoleTier,
} from "@/lib/admin/rbac";

interface AdminAuditConsoleProps {
  initialLogs: readonly AdminAuditLogRow[];
  initialRoles: readonly AdminRoleRow[];
  auditMigrationReady: boolean;
  rbacMigrationReady: boolean;
  supabaseConfigured: boolean;
}

type ConsoleTab = "audit" | "rbac";

const ADMIN_AREA_LABELS: Readonly<Record<AdminArea, string>> = {
  dashboard: "관제 홈",
  content: "콘텐츠 CMS",
  realms: "권역 통제",
  users: "회원 · 승인",
  classes: "원정대 · 반",
  trainees: "교육생 관제",
  audit: "감사 · 권한",
  sites: "교육 사이트",
};

const TARGET_TYPE_LABELS: Readonly<Record<string, string>> = {
  cms_content: "CMS 콘텐츠",
  realm_config: "권역 설정",
  realm_unit: "권역 거점",
  admin_role: "관리자 권한",
  portal_site: "교육 사이트",
  user: "회원",
};

function getTargetTypeLabel(targetType: string): string {
  return TARGET_TYPE_LABELS[targetType] ?? targetType;
}

function formatKoreanTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

function shortUuid(value: string | null): string {
  if (!value) return "—";
  if (value.length <= 14) return value;
  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}

export function AdminAuditConsole({
  initialLogs,
  initialRoles,
  auditMigrationReady,
  rbacMigrationReady,
  supabaseConfigured,
}: AdminAuditConsoleProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ConsoleTab>("audit");

  // Audit filter states
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [targetTypeFilter, setTargetTypeFilter] = useState<string>("all");
  const [keyword, setKeyword] = useState<string>("");
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});

  // RBAC states
  const [roles, setRoles] = useState<AdminRoleRow[]>([...initialRoles]);
  const [userIdInput, setUserIdInput] = useState<string>("");
  const [roleInput, setRoleInput] = useState<AdminRoleTier>("content_editor");
  const [noteInput, setNoteInput] = useState<string>("");
  const [formNotice, setFormNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const availableActions = useMemo(() => {
    const set = new Set<string>(Object.keys(ADMIN_AUDIT_ACTION_LABELS));
    for (const log of initialLogs) {
      if (log.action) set.add(log.action);
    }
    return Array.from(set).sort();
  }, [initialLogs]);

  const availableTargetTypes = useMemo(() => {
    const set = new Set<string>(Object.keys(TARGET_TYPE_LABELS));
    for (const log of initialLogs) {
      if (log.target_type) set.add(log.target_type);
    }
    return Array.from(set).sort();
  }, [initialLogs]);

  const filteredLogs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return initialLogs.filter((log) => {
      if (actionFilter !== "all" && log.action !== actionFilter) return false;
      if (targetTypeFilter !== "all" && log.target_type !== targetTypeFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        log.actor_email ?? "",
        log.actor_id ?? "",
        log.action,
        getAdminAuditActionLabel(log.action),
        log.target_type,
        getTargetTypeLabel(log.target_type),
        log.target_key,
        log.summary ?? "",
        JSON.stringify(log.metadata ?? {}),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [initialLogs, actionFilter, targetTypeFilter, keyword]);

  const toggleMetadata = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSelectRoleForEdit = (row: AdminRoleRow) => {
    setUserIdInput(row.user_id);
    setRoleInput(row.role);
    setNoteInput(row.note ?? "");
    setFormNotice(null);
  };

  const handleAssignRole = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormNotice(null);

    const trimmedUserId = userIdInput.trim();
    if (!trimmedUserId) {
      setFormNotice({
        type: "error",
        message: "대상 사용자의 UUID를 입력해 주세요.",
      });
      return;
    }

    if (!supabaseConfigured) {
      setFormNotice({
        type: "error",
        message: "Supabase 환경 변수가 설정되지 않아 역할을 저장할 수 없습니다.",
      });
      return;
    }

    startTransition(async () => {
      const result = await assignAdminRoleAction({
        userId: trimmedUserId,
        role: roleInput,
        note: noteInput.trim() || null,
      });

      if (!result.ok) {
        setFormNotice({
          type: "error",
          message: result.error ?? "관리자 역할 저장에 실패했습니다.",
        });
        return;
      }

      if (result.role) {
        const saved = result.role;
        setRoles((prev) => {
          const others = prev.filter((item) => item.user_id !== saved.user_id);
          return [saved, ...others];
        });
      }

      setFormNotice({
        type: "success",
        message: `${shortUuid(trimmedUserId)} 계정에 '${ADMIN_ROLE_META[roleInput].label}' 역할을 저장하고 감사 로그에 기록했습니다.`,
      });
      setUserIdInput("");
      setNoteInput("");
      router.refresh();
    });
  };

  const migrationPending = !supabaseConfigured || !auditMigrationReady || !rbacMigrationReady;

  return (
    <main
      data-qa="scr-admin-05-audit"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6"
    >
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>AUDIT TRAIL &amp; RBAC</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-[var(--fg)]">
            운영 감사 로그 · 3단계 권한 관리
          </h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            CMS 배포·권역 제어·권한 변경 이력을 불변 로그로 추적하고, 총괄 관리자 · 콘텐츠 편집자 · 강사 3단계 권한을 관리합니다.
          </p>
        </div>

        {/* Workspace Tab Switcher */}
        <div
          role="tablist"
          aria-label="감사 및 권한 관리 탭"
          className="inline-flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-1 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "audit"}
            onClick={() => setActiveTab("audit")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold transition cursor-pointer ${
              activeTab === "audit"
                ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" />
            <span>운영 감사 로그</span>
            <span className="rounded-full bg-black/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
              {initialLogs.length}
            </span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rbac"}
            onClick={() => setActiveTab("rbac")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-semibold transition cursor-pointer ${
              activeTab === "rbac"
                ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>3단계 권한 (RBAC)</span>
            <span className="rounded-full bg-black/15 px-1.5 py-0.5 font-mono text-[10px] tabular-nums">
              {roles.length}
            </span>
          </button>
        </div>
      </header>

      {/* Fallback-First Migration Notice */}
      {migrationPending && (
        <section
          aria-label="마이그레이션 안내"
          className="rounded-2xl border border-[var(--primary)]/50 bg-[var(--primary)]/8 px-4 py-3.5 flex items-start gap-3"
        >
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-[var(--primary)]" />
          <div className="text-xs leading-relaxed space-y-1">
            <div className="font-bold text-[var(--fg)]">
              {!supabaseConfigured
                ? "Supabase 연결 미설정 (Fallback 미리보기 모드)"
                : "020 감사 로그 · RBAC 마이그레이션 대기 중 (Fallback-First 모드)"}
            </div>
            <p className="text-[var(--fg-muted)]">
              {!supabaseConfigured
                ? "환경 변수가 연결되면 운영 감사 로그 기록과 3단계 권한 테이블이 자동으로 활성화됩니다."
                : "공유 Supabase 프로젝트에 020_admin_audit_rbac_additive.sql 마이그레이션이 아직 적용되지 않았습니다. 기존 관리자 기능은 정상 작동하며, 마이그레이션 적용 즉시 감사 로그와 3단계 권한 관리가 활성화됩니다."}
            </p>
          </div>
        </section>
      )}

      {/* TAB 1: Audit Trail */}
      {activeTab === "audit" && (
        <section aria-label="운영 감사 로그" className="space-y-4">
          {/* Filter Bar */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label
                htmlFor="audit-keyword"
                className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
              >
                키워드 검색
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--fg-muted)]" />
                <input
                  id="audit-keyword"
                  type="search"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="수행자 이메일, 대상 키, 요약, 메타데이터 검색..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="w-full sm:w-52">
              <label
                htmlFor="audit-action-filter"
                className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
              >
                작업 유형
              </label>
              <select
                id="audit-action-filter"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--primary)] focus:outline-none"
              >
                <option value="all">전체 작업</option>
                {availableActions.map((action) => (
                  <option key={action} value={action}>
                    {getAdminAuditActionLabel(action)} ({action})
                  </option>
                ))}
              </select>
            </div>

            <div className="w-full sm:w-44">
              <label
                htmlFor="audit-target-filter"
                className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
              >
                대상 구분
              </label>
              <select
                id="audit-target-filter"
                value={targetTypeFilter}
                onChange={(e) => setTargetTypeFilter(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--primary)] focus:outline-none"
              >
                <option value="all">전체 대상</option>
                {availableTargetTypes.map((type) => (
                  <option key={type} value={type}>
                    {getTargetTypeLabel(type)}
                  </option>
                ))}
              </select>
            </div>

            <div className="ml-auto text-[11px] font-mono text-[var(--fg-muted)] tabular-nums">
              표시 {filteredLogs.length} / {initialLogs.length}건
            </div>
          </div>

          {/* Audit Log Table */}
          <div
            data-qa="ui-admin-09-audit-table"
            className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden"
          >
            {filteredLogs.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-1.5">
                <ScrollText className="mx-auto h-6 w-6 text-[var(--fg-muted)]" />
                <p className="text-sm font-semibold text-[var(--fg)]">
                  {initialLogs.length === 0
                    ? "기록된 운영 감사 로그가 아직 없습니다."
                    : "선택한 필터 조건에 일치하는 로그가 없습니다."}
                </p>
                <p className="text-xs text-[var(--fg-muted)]">
                  CMS 초안 저장·배포, 권역 설정 변경, 관리자 권한 부여 시 자동으로 기록됩니다.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-bold text-[var(--fg-muted)]">
                      <th className="px-4 py-3 whitespace-nowrap">시각</th>
                      <th className="px-4 py-3 whitespace-nowrap">수행자</th>
                      <th className="px-4 py-3 whitespace-nowrap">작업</th>
                      <th className="px-4 py-3 whitespace-nowrap">대상</th>
                      <th className="px-4 py-3">요약</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">상세</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredLogs.map((log) => {
                      const hasMetadata =
                        log.metadata && Object.keys(log.metadata).length > 0;
                      const isExpanded = Boolean(expandedLogIds[log.id]);
                      return (
                        <tr
                          key={log.id}
                          className="align-top transition hover:bg-[var(--surface-subtle)]/40"
                        >
                          <td className="px-4 py-3 whitespace-nowrap font-mono text-[11px] tabular-nums text-[var(--fg-muted)]">
                            {formatKoreanTimestamp(log.created_at)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="font-medium text-[var(--fg)]">
                              {log.actor_email || shortUuid(log.actor_id)}
                            </div>
                            {log.actor_email && log.actor_id && (
                              <div className="font-mono text-[10px] text-[var(--fg-muted)]">
                                {shortUuid(log.actor_id)}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
                              {getAdminAuditActionLabel(log.action)}
                            </span>
                            <div className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)]">
                              {log.action}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--fg)]">
                              {getTargetTypeLabel(log.target_type)}
                            </span>
                            <div className="mt-0.5 font-mono text-[10.5px] text-[var(--fg-muted)]">
                              {log.target_key}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-[var(--fg)] min-w-[200px]">
                            <div>{log.summary || "—"}</div>
                            {hasMetadata && isExpanded && (
                              <pre className="mt-2 max-h-48 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 font-mono text-[10.5px] text-[var(--fg-muted)]">
                                {JSON.stringify(log.metadata, null, 2)}
                              </pre>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            {hasMetadata ? (
                              <button
                                type="button"
                                onClick={() => toggleMetadata(log.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="h-3 w-3" />
                                ) : (
                                  <ChevronRight className="h-3 w-3" />
                                )}
                                <span>JSON</span>
                              </button>
                            ) : (
                              <span className="text-[11px] text-[var(--fg-muted)]">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: 3-Tier RBAC Management */}
      {activeTab === "rbac" && (
        <section aria-label="3단계 관리자 권한 관리" className="space-y-6">
          {/* Permission Matrix Card */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4">
            <div className="border-b border-[var(--border)] pb-3">
              <h2 className="font-display text-base font-bold text-[var(--fg)]">
                3단계 권한 매트릭스 (RBAC)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                각 관리자 등급이 접근할 수 있는 관제 영역과 경로 정책을 확인합니다.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {ADMIN_ROLE_TIERS.map((tier) => {
                const meta = ADMIN_ROLE_META[tier];
                return (
                  <div
                    key={tier}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-[var(--fg)]">
                        {meta.label}
                      </span>
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--primary)]">
                        {meta.role}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[var(--fg-muted)] leading-relaxed">
                      {meta.description}
                    </p>
                    <div className="pt-1 font-mono text-[10px] text-[var(--fg-muted)]">
                      경로: {meta.allowedRoutePrefixes.join(", ")}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-bold text-[var(--fg-muted)]">
                    <th className="px-3.5 py-2.5">역할 등급</th>
                    {ADMIN_AREAS.map((area) => (
                      <th
                        key={area}
                        className="px-2.5 py-2.5 text-center whitespace-nowrap"
                      >
                        {ADMIN_AREA_LABELS[area]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {ADMIN_ROLE_TIERS.map((tier) => {
                    const meta = ADMIN_ROLE_META[tier];
                    return (
                      <tr key={tier}>
                        <td className="px-3.5 py-2.5 font-semibold text-[var(--fg)] whitespace-nowrap">
                          {meta.label}
                        </td>
                        {ADMIN_AREAS.map((area) => {
                          const allowed = canAccessAdminArea(tier, area);
                          return (
                            <td key={area} className="px-2.5 py-2.5 text-center">
                              {allowed ? (
                                <span
                                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--patina)]/15 text-[var(--patina)]"
                                  title="접근 허용"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <span
                                  className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                                  title="제한됨"
                                >
                                  <Minus className="h-3 w-3" />
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Assign / Update Role Form */}
          <form
            data-qa="ui-admin-10-rbac-form"
            onSubmit={handleAssignRole}
            className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div className="flex items-center gap-2 border-b border-[var(--border)] pb-3">
              <UserPlus className="h-4 w-4 text-[var(--primary)]" />
              <div>
                <h2 className="font-display text-base font-bold text-[var(--fg)]">
                  관리자 역할 부여 · 변경
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  사용자 UUID를 지정해 3단계 관리자 역할을 부여하거나 갱신합니다. 변경 내역은 감사 로그에 자동 기록됩니다.
                </p>
              </div>
            </div>

            {formNotice && (
              <div
                className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  formNotice.type === "error"
                    ? "border-[var(--danger)] bg-[var(--danger)]/10 text-[var(--danger)]"
                    : "border-[var(--patina)] bg-[var(--patina)]/10 text-[var(--patina)]"
                }`}
              >
                {formNotice.type === "error" ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{formNotice.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label
                  htmlFor="rbac-user-id"
                  className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
                >
                  대상 사용자 UUID *
                </label>
                <input
                  id="rbac-user-id"
                  type="text"
                  required
                  value={userIdInput}
                  onChange={(e) => setUserIdInput(e.target.value)}
                  placeholder="00000000-0000-0000-0000-000000000000"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-mono text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="rbac-role-tier"
                  className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
                >
                  역할 등급 *
                </label>
                <select
                  id="rbac-role-tier"
                  value={roleInput}
                  onChange={(e) => setRoleInput(e.target.value as AdminRoleTier)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] focus:border-[var(--primary)] focus:outline-none"
                >
                  {ADMIN_ROLE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {ADMIN_ROLE_META[tier].label} ({tier})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="rbac-note"
                  className="block text-[11px] font-bold text-[var(--fg-muted)] mb-1"
                >
                  담당 메모 (선택)
                </label>
                <input
                  id="rbac-note"
                  type="text"
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="예: 소프트웨어 대륙 콘텐츠 편집 담당"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending || !supabaseConfigured}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--primary-fg)] transition hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{isPending ? "저장 중..." : "역할 저장"}</span>
              </button>
            </div>
          </form>

          {/* Assigned Roles Table */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden">
            <div className="border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-[var(--fg)]">
                등록된 관리자 역할 목록
              </h2>
              <span className="font-mono text-[11px] text-[var(--fg-muted)] tabular-nums">
                총 {roles.length}명
              </span>
            </div>

            {roles.length === 0 ? (
              <div className="px-6 py-10 text-center space-y-1.5">
                <ShieldCheck className="mx-auto h-6 w-6 text-[var(--fg-muted)]" />
                <p className="text-sm font-semibold text-[var(--fg)]">
                  별도로 등록된 세부 역할(RBAC) 레코드가 없습니다.
                </p>
                <p className="text-xs text-[var(--fg-muted)]">
                  기존 <code className="font-mono">is_admin()</code> 계정은 Fallback-First 정책으로 총괄 관리자 권한이 유지됩니다.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-bold text-[var(--fg-muted)]">
                      <th className="px-4 py-3">사용자 UUID</th>
                      <th className="px-4 py-3 whitespace-nowrap">역할 등급</th>
                      <th className="px-4 py-3">메모</th>
                      <th className="px-4 py-3 whitespace-nowrap">부여자</th>
                      <th className="px-4 py-3 whitespace-nowrap">최근 갱신</th>
                      <th className="px-4 py-3 whitespace-nowrap text-right">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {roles.map((row) => {
                      const meta = ADMIN_ROLE_META[row.role];
                      return (
                        <tr
                          key={row.user_id}
                          className="transition hover:bg-[var(--surface-subtle)]/40"
                        >
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--fg)]">
                            {row.user_id}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                              {meta ? meta.label : row.role}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[var(--fg-muted)]">
                            {row.note || "—"}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                            {shortUuid(row.assigned_by)}
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] tabular-nums text-[var(--fg-muted)] whitespace-nowrap">
                            {formatKoreanTimestamp(row.updated_at)}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-right">
                            <button
                              type="button"
                              onClick={() => handleSelectRoleForEdit(row)}
                              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                            >
                              편집
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </main>
  );
}

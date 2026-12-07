"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompassLogo } from "@/components/compass-logo";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ExternalLink,
  Filter,
  HelpCircle,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  LEVEL_LABELS,
  ROADMAP_STATUS_LABELS,
  STEP_STATUS_LABELS,
  type AdminClassOption,
  type AdminStudentRoadmapRow,
  type AdminUserOption,
  type MergedRoadmapStep,
  type PortalRoadmap,
  type PortalRoadmapStep,
  type RoadmapLevel,
  type StepStatus,
  type StudentRoadmapStatus,
} from "@/lib/roadmap-types";
import {
  EXPLORER_REALMS,
  REALM_ORDER,
  type PortalCertification,
} from "@/lib/explorer-world";
import {
  addCustomStepForStudent,
  addRoadmapStep,
  assignRoadmapToClass,
  assignRoadmapToStudent,
  createRoadmap,
  deleteCustomStudentStep,
  deletePortalCertification,
  deleteRoadmap,
  deleteRoadmapStep,
  deleteStudentRoadmap,
  issuePortalCertification,
  toggleRoadmapActive,
  updateStudentRoadmapSummary,
  updateStudentStepByMentor,
} from "@/app/admin/roadmaps/actions";

interface SiteOption {
  id: string;
  slug: string;
  title: string;
}

interface AdminRoadmapsConsoleProps {
  initialRoadmaps: PortalRoadmap[];
  initialSteps: PortalRoadmapStep[];
  initialStudentRows: AdminStudentRoadmapRow[];
  initialCertifications?: PortalCertification[];
  sites: SiteOption[];
  classes: AdminClassOption[];
  users: AdminUserOption[];
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

type ConsoleTab = "students" | "templates" | "assign" | "certifications";

export function AdminRoadmapsConsole({
  initialRoadmaps,
  initialSteps,
  initialStudentRows,
  initialCertifications = [],
  sites,
  classes,
  users,
  isAdmin,
  supabaseConfigured,
}: AdminRoadmapsConsoleProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ConsoleTab>("students");
  const [roadmaps, setRoadmaps] = useState<PortalRoadmap[]>(initialRoadmaps);
  const [steps, setSteps] = useState<PortalRoadmapStep[]>(initialSteps);
  const [studentRows, setStudentRows] =
    useState<AdminStudentRoadmapRow[]>(initialStudentRows);
  const [certifications, setCertifications] =
    useState<PortalCertification[]>(initialCertifications);

  const [statusMessage, setStatusMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  // Tab 1 filters & expanded state
  const [searchQuery, setSearchQuery] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(
    initialStudentRows[0]?.assignment.id ?? null
  );

  // Tab 2 forms
  const [showRoadmapForm, setShowRoadmapForm] = useState(false);
  const [openStepFormRoadmapId, setOpenStepFormRoadmapId] = useState<string | null>(null);

  useEffect(() => {
    setRoadmaps(initialRoadmaps);
  }, [initialRoadmaps]);

  useEffect(() => {
    setSteps(initialSteps);
  }, [initialSteps]);

  useEffect(() => {
    setStudentRows(initialStudentRows);
  }, [initialStudentRows]);

  useEffect(() => {
    setCertifications(initialCertifications);
  }, [initialCertifications]);

  function handleIssueCertification(formData: FormData) {
    setStatusMessage(null);
    if (!supabaseConfigured) {
      notify(true, "초안 미리보기 모드에서는 공인인증 발급이 시뮬레이션됩니다.");
      return;
    }
    startTransition(async () => {
      const res = await issuePortalCertification(formData);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleDeleteCertification(cert: PortalCertification) {
    if (!window.confirm(`"${cert.title}" 인증 기록을 삭제할까요?`)) return;
    setStatusMessage(null);
    if (!supabaseConfigured) {
      setCertifications((prev) => prev.filter((c) => c.id !== cert.id));
      notify(true, "초안 미리보기에서 인증을 삭제했습니다.");
      return;
    }
    startTransition(async () => {
      const res = await deletePortalCertification(cert.id);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  function notify(ok: boolean, text: string) {
    setStatusMessage({ ok, text });
  }

  const stepsByRoadmap = useMemo(() => {
    const map = new Map<string, PortalRoadmapStep[]>();
    for (const step of steps) {
      const list = map.get(step.roadmap_id) ?? [];
      list.push(step);
      map.set(step.roadmap_id, list);
    }
    return map;
  }, [steps]);

  const filteredStudentRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return studentRows.filter((row) => {
      if (classFilter === "unassigned" && row.assignment.class_id !== null) return false;
      if (
        classFilter !== "all" &&
        classFilter !== "unassigned" &&
        row.assignment.class_id !== classFilter
      ) {
        return false;
      }
      if (onlyAlerts && row.stats.overdue === 0 && row.stats.blocked === 0) {
        return false;
      }
      if (q) {
        const hay = `${row.studentName} ${row.studentEmail} ${row.roadmap.title} ${row.className ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [studentRows, searchQuery, classFilter, onlyAlerts]);

  const summaryMetrics = useMemo(() => {
    const activeTemplates = roadmaps.filter((r) => r.is_active).length;
    const alertCount = studentRows.filter(
      (r) => r.stats.overdue > 0 || r.stats.blocked > 0
    ).length;
    const avgPercent =
      studentRows.length > 0
        ? Math.round(
            studentRows.reduce((acc, r) => acc + r.stats.percent, 0) / studentRows.length
          )
        : 0;
    return {
      totalAssigned: studentRows.length,
      activeTemplates,
      alertCount,
      avgPercent,
    };
  }, [roadmaps, studentRows]);

  // --- Handlers: Templates & Steps ---
  function handleCreateRoadmap(formData: FormData) {
    setStatusMessage(null);
    if (!supabaseConfigured) {
      const slug = String(formData.get("slug") ?? "").trim();
      const title = String(formData.get("title") ?? "").trim();
      if (!slug || !title) return;
      setRoadmaps((prev) => [
        {
          id: `draft-rm-${Date.now()}`,
          slug,
          title,
          description: String(formData.get("description") ?? "") || null,
          level: (formData.get("level") as RoadmapLevel) || "beginner",
          is_active: true,
        },
        ...prev,
      ]);
      setShowRoadmapForm(false);
      notify(true, "초안 미리보기에 새 로드맵을 추가했습니다.");
      return;
    }

    startTransition(async () => {
      const res = await createRoadmap(formData);
      notify(res.ok, res.message);
      if (res.ok) {
        setShowRoadmapForm(false);
        router.refresh();
      }
    });
  }

  function handleToggleRoadmap(rm: PortalRoadmap) {
    setStatusMessage(null);
    const nextActive = !rm.is_active;
    if (!supabaseConfigured) {
      setRoadmaps((prev) =>
        prev.map((item) => (item.id === rm.id ? { ...item, is_active: nextActive } : item))
      );
      notify(true, `${rm.title}: ${nextActive ? "활성(미리보기)" : "숨김(미리보기)"}`);
      return;
    }

    startTransition(async () => {
      const res = await toggleRoadmapActive(rm.id, nextActive);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleDeleteRoadmap(rm: PortalRoadmap) {
    if (!window.confirm(`"${rm.title}" 로드맵과 모든 단계·배정 기록을 삭제할까요?`)) return;
    setStatusMessage(null);
    if (!supabaseConfigured) {
      setRoadmaps((prev) => prev.filter((item) => item.id !== rm.id));
      notify(true, "초안 미리보기에서 로드맵을 삭제했습니다.");
      return;
    }

    startTransition(async () => {
      const res = await deleteRoadmap(rm.id);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  function handleAddStep(formData: FormData) {
    setStatusMessage(null);
    if (!supabaseConfigured) {
      const roadmapId = String(formData.get("roadmap_id") ?? "");
      const title = String(formData.get("title") ?? "").trim();
      if (!roadmapId || !title) return;
      const siteId = String(formData.get("site_id") ?? "") || null;
      const site = sites.find((s) => s.id === siteId) ?? null;
      setSteps((prev) => [
        ...prev,
        {
          id: `draft-step-${Date.now()}`,
          roadmap_id: roadmapId,
          step_order: Number(formData.get("step_order") ?? 10),
          title,
          description: String(formData.get("description") ?? "") || null,
          site_id: siteId,
          site_slug: site?.slug ?? null,
          site_title: site?.title ?? null,
          external_url: String(formData.get("external_url") ?? "") || null,
          linked_lesson_id: String(formData.get("linked_lesson_id") ?? "") || null,
          estimated_hours: formData.get("estimated_hours")
            ? Number(formData.get("estimated_hours"))
            : null,
        },
      ]);
      setOpenStepFormRoadmapId(null);
      notify(true, "초안 미리보기에 단계를 추가했습니다.");
      return;
    }

    startTransition(async () => {
      const res = await addRoadmapStep(formData);
      notify(res.ok, res.message);
      if (res.ok) {
        setOpenStepFormRoadmapId(null);
        router.refresh();
      }
    });
  }

  function handleDeleteStep(step: PortalRoadmapStep) {
    if (!window.confirm(`"${step.title}" 단계를 삭제할까요?`)) return;
    setStatusMessage(null);
    if (!supabaseConfigured) {
      setSteps((prev) => prev.filter((s) => s.id !== step.id));
      notify(true, "초안 미리보기에서 단계를 제거했습니다.");
      return;
    }

    startTransition(async () => {
      const res = await deleteRoadmapStep(step.id);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  // --- Handlers: Assignments ---
  function handleAssignClass(formData: FormData) {
    setStatusMessage(null);
    if (!supabaseConfigured) {
      notify(true, "초안 미리보기 모드에서는 클래스 일괄 배정이 시뮬레이션됩니다.");
      return;
    }

    startTransition(async () => {
      const res = await assignRoadmapToClass(formData);
      notify(res.ok, res.message);
      if (res.ok) {
        router.refresh();
        setActiveTab("students");
      }
    });
  }

  function handleAssignStudent(formData: FormData) {
    setStatusMessage(null);
    if (!supabaseConfigured) {
      notify(true, "초안 미리보기 모드에서는 개별 배정이 시뮬레이션됩니다.");
      return;
    }

    startTransition(async () => {
      const res = await assignRoadmapToStudent(formData);
      notify(res.ok, res.message);
      if (res.ok) {
        router.refresh();
        setActiveTab("students");
      }
    });
  }

  function handleDeleteAssignment(row: AdminStudentRoadmapRow) {
    if (
      !window.confirm(
        `${row.studentName}님의 "${row.roadmap.title}" 배정과 진도 기록을 해제할까요?`
      )
    ) {
      return;
    }
    setStatusMessage(null);
    if (!supabaseConfigured) {
      setStudentRows((prev) => prev.filter((r) => r.assignment.id !== row.assignment.id));
      notify(true, "초안 미리보기에서 배정을 해제했습니다.");
      return;
    }

    startTransition(async () => {
      const res = await deleteStudentRoadmap(row.assignment.id);
      notify(res.ok, res.message);
      if (res.ok) router.refresh();
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header & Section Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/"
            title="compazplay 메인 페이지로 돌아가기"
            aria-label="compazplay 메인 페이지로 돌아가기"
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
              <span>포털로 돌아가기</span>
            </Link>
            <h1 className="font-display text-2xl font-bold tracking-tight mt-0.5 flex items-center gap-2">
              <Compass className="w-5 h-5 text-[var(--primary)]" />
              <span>교육생 학습 로드맵 관리</span>
            </h1>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              트랙 템플릿 구성, 클래스·개별 배정, 교육생별 진도 점검 및 강사 피드백을 관리합니다.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="관리자 섹션 전환"
            className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs"
          >
            <Link
              href="/admin/trainees"
              className="px-3 py-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
            >
              교육생 관제
            </Link>
            <span className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-semibold">
              교육생 로드맵 관리
            </span>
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

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] font-medium text-[var(--fg-muted)]">배정된 교육생 항로</div>
          <div className="font-display text-2xl font-bold mt-1">
            {summaryMetrics.totalAssigned}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">건</span>
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] font-medium text-[var(--fg-muted)]">활성 로드맵 템플릿</div>
          <div className="font-display text-2xl font-bold mt-1">
            {summaryMetrics.activeTemplates}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">개</span>
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] font-medium text-[var(--fg-muted)]">평균 학습 진도율</div>
          <div className="font-display text-2xl font-bold mt-1 text-[var(--patina)]">
            {summaryMetrics.avgPercent}%
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-[11px] font-medium text-[var(--fg-muted)]">지연·질문 점검 필요</div>
          <div
            className={`font-display text-2xl font-bold mt-1 ${
              summaryMetrics.alertCount > 0 ? "text-[var(--danger)]" : "text-[var(--fg)]"
            }`}
          >
            {summaryMetrics.alertCount}
            <span className="text-xs font-normal text-[var(--fg-muted)] ml-1">건</span>
          </div>
        </div>
      </div>

      {/* Status Banner */}
      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            statusMessage.ok
              ? "border-[var(--patina)]/40 bg-[var(--surface)] text-[var(--fg)]"
              : "border-[var(--danger)]/40 bg-[var(--danger)]/5 text-[var(--danger)]"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Inner Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("students")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "students"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>교육생별 진도 현황 ({studentRows.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("templates")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "templates"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>로드맵 템플릿 & 단계 ({roadmaps.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("assign")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "assign"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>클래스·개별 배정</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("certifications")}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
            activeTab === "certifications"
              ? "bg-[var(--primary)] text-[var(--primary-fg)]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          }`}
        >
          <Award className="w-3.5 h-3.5" />
          <span>오프라인 공인인증 발급 ({certifications.length})</span>
        </button>
      </div>

      {/* TAB 1: Student Progress Overview */}
      {activeTab === "students" && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="교육생 이름, 이메일, 로드맵 검색..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs"
              aria-label="클래스 필터"
            >
              <option value="all">전체 클래스</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
              <option value="unassigned">클래스 미지정</option>
            </select>

            <button
              type="button"
              onClick={() => setOnlyAlerts((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                onlyAlerts
                  ? "border-[var(--danger)] bg-[var(--danger)]/10 text-[var(--danger)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>지연·질문만 보기</span>
            </button>
          </div>

          {filteredStudentRows.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2">
              <p className="text-sm font-semibold">표시할 교육생 로드맵이 없습니다.</p>
              <p className="text-xs text-[var(--fg-muted)]">
                검색 조건을 변경하거나 &ldquo;클래스·개별 배정&rdquo; 탭에서 교육생에게 로드맵을 배정해 보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudentRows.map((row) => {
                const isExpanded = expandedRowId === row.assignment.id;
                return (
                  <div
                    key={row.assignment.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                  >
                    <div className="p-4 flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedRowId(isExpanded ? null : row.assignment.id)
                        }
                        className="flex-1 min-w-[240px] text-left cursor-pointer group"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold group-hover:text-[var(--primary)] transition">
                            {row.studentName}
                          </span>
                          {row.studentEmail && (
                            <span className="text-[11px] text-[var(--fg-muted)] font-mono">
                              {row.studentEmail}
                            </span>
                          )}
                          {row.className && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[10px] font-medium">
                              {row.className}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-[var(--bg)] border border-[var(--border)] text-[10px] font-medium text-[var(--fg-muted)]">
                            {ROADMAP_STATUS_LABELS[row.assignment.status]}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--fg-muted)]">
                          <span className="font-medium text-[var(--fg)]">{row.roadmap.title}</span>
                          <span>·</span>
                          <span>{LEVEL_LABELS[row.roadmap.level]}</span>
                          {row.assignment.target_date && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                목표 {row.assignment.target_date}
                              </span>
                            </>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-3">
                        <div className="w-36 sm:w-44">
                          <div className="flex items-center justify-between text-[11px] mb-1">
                            <span className="font-semibold text-[var(--patina)]">
                              {row.stats.percent}%
                            </span>
                            <span className="text-[var(--fg-muted)]">
                              {row.stats.completed}/{row.stats.total} 단계
                            </span>
                          </div>
                          <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--patina)] transition-all"
                              style={{ width: `${row.stats.percent}%` }}
                            />
                          </div>
                        </div>

                        {row.stats.overdue > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--danger)]/10 text-[var(--danger)] text-[10px] font-semibold">
                            <AlertTriangle className="w-3 h-3" />
                            지연 {row.stats.overdue}
                          </span>
                        )}
                        {row.stats.blocked > 0 && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold">
                            <HelpCircle className="w-3 h-3" />
                            질문 {row.stats.blocked}
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRowId(isExpanded ? null : row.assignment.id)
                          }
                          className="p-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                          aria-label={isExpanded ? "상세 접기" : "상세 펼치기"}
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteAssignment(row)}
                          className="p-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-[var(--fg-muted)] cursor-pointer disabled:opacity-50"
                          title="배정 해제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <StudentDetailEditor
                        row={row}
                        supabaseConfigured={supabaseConfigured}
                        isPending={isPending}
                        startTransition={startTransition}
                        onNotify={notify}
                        onRefresh={() => router.refresh()}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Roadmap Templates & Steps */}
      {activeTab === "templates" && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-[var(--fg-muted)]">
              공통 커리큘럼 트랙과 단계별 학습 링크(교육 사이트 / 외부 URL / Ping9 실습 ID)를 관리합니다.
            </p>
            <button
              type="button"
              onClick={() => setShowRoadmapForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showRoadmapForm ? "생성 폼 닫기" : "새 로드맵 생성"}</span>
            </button>
          </div>

          {showRoadmapForm && (
            <form
              action={handleCreateRoadmap}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <div>
                <label className="block text-xs font-medium mb-1">로드맵 제목 *</label>
                <input
                  name="title"
                  required
                  placeholder="예: 리눅스 서버 기초 항로"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Slug (영문 소문자·하이픈) *</label>
                <input
                  name="slug"
                  required
                  placeholder="linux-server-basics"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-mono focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">난이도</label>
                <select
                  name="level"
                  defaultValue="beginner"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                >
                  <option value="beginner">기초</option>
                  <option value="intermediate">중급</option>
                  <option value="advanced">심화</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">설명</label>
                <input
                  name="description"
                  placeholder="교육생에게 안내할 트랙 목표를 입력하세요."
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowRoadmapForm(false)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--border)] text-xs cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  로드맵 저장
                </button>
              </div>
            </form>
          )}

          {roadmaps.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
              아직 등록된 로드맵 템플릿이 없습니다.
            </div>
          ) : (
            <div className="space-y-4">
              {roadmaps.map((rm) => {
                const rmSteps = stepsByRoadmap.get(rm.id) ?? [];
                const nextOrder =
                  rmSteps.length > 0
                    ? Math.max(...rmSteps.map((s) => s.step_order)) + 10
                    : 10;
                const isAddingStep = openStepFormRoadmapId === rm.id;

                return (
                  <div
                    key={rm.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                  >
                    <div className="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-sm font-bold">{rm.title}</h2>
                          <span className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] text-[10px] font-medium">
                            {LEVEL_LABELS[rm.level]}
                          </span>
                          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                            {rm.slug}
                          </span>
                          <span
                            className={`text-[11px] font-semibold ${
                              rm.is_active ? "text-[var(--success)]" : "text-[var(--fg-muted)]"
                            }`}
                          >
                            {rm.is_active ? "● 활성" : "○ 숨김"}
                          </span>
                        </div>
                        {rm.description && (
                          <p className="text-xs text-[var(--fg-muted)] mt-1">{rm.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenStepFormRoadmapId(isAddingStep ? null : rm.id)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)]/20 text-xs font-semibold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>단계 추가</span>
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleRoadmap(rm)}
                          className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer disabled:opacity-50"
                        >
                          {rm.is_active ? "숨기기" : "활성화"}
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteRoadmap(rm)}
                          className="p-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-50"
                          title="로드맵 삭제"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {isAddingStep && (
                      <form
                        action={handleAddStep}
                        className="p-4 bg-[var(--surface-subtle)] border-b border-[var(--border)] grid grid-cols-1 sm:grid-cols-6 gap-3"
                      >
                        <input type="hidden" name="roadmap_id" value={rm.id} />
                        <div className="sm:col-span-1">
                          <label className="block text-[11px] font-medium mb-1">순서</label>
                          <input
                            name="step_order"
                            type="number"
                            defaultValue={nextOrder}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium mb-1">단계 제목 *</label>
                          <input
                            name="title"
                            required
                            placeholder="예: 5단계: 라우팅 테이블 이해"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium mb-1">
                            예상 시간 (시간)
                          </label>
                          <input
                            name="estimated_hours"
                            type="number"
                            step="0.5"
                            min="0.5"
                            placeholder="2.0"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          />
                        </div>
                        <div className="sm:col-span-6">
                          <label className="block text-[11px] font-medium mb-1">단계 설명</label>
                          <input
                            name="description"
                            placeholder="실습 목표 또는 학습 안내"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium mb-1">
                            연결 교육 사이트
                          </label>
                          <select
                            name="site_id"
                            defaultValue=""
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          >
                            <option value="">선택 안 함</option>
                            {sites.map((site) => (
                              <option key={site.id} value={site.id}>
                                {site.title} (/go/{site.slug})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium mb-1">
                            외부 자료 URL (선택)
                          </label>
                          <input
                            name="external_url"
                            type="url"
                            placeholder="https://..."
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-medium mb-1">
                            Ping9 실습 ID (선택)
                          </label>
                          <input
                            name="linked_lesson_id"
                            placeholder="예: n1-first-ping"
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs font-mono"
                          />
                        </div>
                        <div className="sm:col-span-6 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setOpenStepFormRoadmapId(null)}
                            className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs cursor-pointer"
                          >
                            취소
                          </button>
                          <button
                            type="submit"
                            disabled={isPending}
                            className="px-3.5 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            단계 저장
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="divide-y divide-[var(--border)]">
                      {rmSteps.length === 0 ? (
                        <div className="px-5 py-6 text-center text-xs text-[var(--fg-muted)]">
                          아직 등록된 단계가 없습니다. &ldquo;단계 추가&rdquo;를 눌러 커리큘럼을 구성하세요.
                        </div>
                      ) : (
                        rmSteps.map((step) => (
                          <div
                            key={step.id}
                            className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                          >
                            <div className="flex items-start gap-3">
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--fg-muted)]">
                                #{step.step_order}
                              </span>
                              <div>
                                <div className="font-semibold">{step.title}</div>
                                {step.description && (
                                  <div className="text-[var(--fg-muted)] mt-0.5">
                                    {step.description}
                                  </div>
                                )}
                                <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px] text-[var(--fg-muted)]">
                                  {step.site_title && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)]">
                                      사이트: {step.site_title}
                                    </span>
                                  )}
                                  {step.linked_lesson_id && (
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--patina)]/10 text-[var(--patina)] font-mono">
                                      Ping9 연동: {step.linked_lesson_id}
                                    </span>
                                  )}
                                  {step.estimated_hours !== null && (
                                    <span>약 {step.estimated_hours}시간</span>
                                  )}
                                  {step.external_url && (
                                    <a
                                      href={step.external_url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 text-[var(--primary)] hover:underline"
                                    >
                                      <span>자료 링크</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeleteStep(step)}
                              className="p-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-[var(--fg-muted)] cursor-pointer disabled:opacity-50"
                              title="단계 삭제"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: Bulk Class & Individual Assignment */}
      {activeTab === "assign" && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Bulk Class Assignment */}
          <form
            action={handleAssignClass}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[var(--primary)]" />
                <span>클래스 단위 일괄 배정</span>
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                선택한 클래스(`class_members`)에 속한 모든 교육생에게 로드맵을 한 번에 배정합니다.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">대상 클래스 *</label>
              <select
                name="class_id"
                required
                defaultValue=""
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              >
                <option value="" disabled>
                  클래스를 선택하세요
                </option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name} ({cls.join_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">배정할 로드맵 *</label>
              <select
                name="roadmap_id"
                required
                defaultValue={roadmaps[0]?.id ?? ""}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              >
                <option value="" disabled>
                  로드맵을 선택하세요
                </option>
                {roadmaps.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    {rm.title} ({LEVEL_LABELS[rm.level]})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">목표 완주일 (선택)</label>
              <input
                name="target_date"
                type="date"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>

            <p className="text-[11px] text-[var(--fg-muted)] bg-[var(--surface-subtle)] rounded-xl px-3 py-2">
              이미 같은 로드맵이 배정된 교육생은 기존 진도를 보존하고 신규 대상자만 추가합니다.
            </p>

            <button
              type="submit"
              disabled={isPending || classes.length === 0 || roadmaps.length === 0}
              className="w-full py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              클래스 전체에 배정하기
            </button>
          </form>

          {/* Individual Assignment */}
          <form
            action={handleAssignStudent}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <UserPlus className="w-4 h-4 text-[var(--patina)]" />
                <span>개별 교육생 배정</span>
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                특정 교육생에게 맞춤형 로드맵을 개별 배정합니다. 배정 후 개별 보충 단계도 추가할 수 있습니다.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">대상 교육생 *</label>
              <select
                name="user_id"
                required
                defaultValue=""
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              >
                <option value="" disabled>
                  교육생을 선택하세요
                </option>
                {users.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.display_name}
                    {u.email ? ` (${u.email})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">배정할 로드맵 *</label>
              <select
                name="roadmap_id"
                required
                defaultValue={roadmaps[0]?.id ?? ""}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              >
                <option value="" disabled>
                  로드맵을 선택하세요
                </option>
                {roadmaps.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    {rm.title} ({LEVEL_LABELS[rm.level]})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">연결 클래스 (선택)</label>
                <select
                  name="class_id"
                  defaultValue=""
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                >
                  <option value="">지정 안 함</option>
                  {classes.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">목표 완주일 (선택)</label>
                <input
                  name="target_date"
                  type="date"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending || users.length === 0 || roadmaps.length === 0}
              className="w-full py-2.5 rounded-xl bg-[var(--patina)] hover:opacity-90 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              개별 교육생에게 배정하기
            </button>
          </form>
        </section>
      )}

      {/* TAB 4: Official Offline & Stage Certification Issuance */}
      {activeTab === "certifications" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            action={handleIssueCertification}
            className="lg:col-span-5 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-3.5"
          >
            <div>
              <h2 className="text-sm font-bold flex items-center gap-1.5">
                <Award className="w-4 h-4" style={{ color: "#992a22" }} />
                <span>컴파즈플레이 공인인증 · 자격 발급</span>
              </h2>
              <p className="text-xs text-[var(--fg-muted)] mt-1">
                발급 즉시 해당 교육생의 메인 화면 ‘나의 서재’와 세계 탐험 지도에 공식 밀랍 봉인이
                반영됩니다.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">대상 교육생 *</label>
              <select
                name="user_id"
                required
                defaultValue=""
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              >
                <option value="" disabled>
                  교육생을 선택하세요
                </option>
                {users.map((u) => (
                  <option key={u.user_id} value={u.user_id}>
                    {u.display_name}
                    {u.email ? ` (${u.email})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">인증 등급 *</label>
                <select
                  name="cert_tier"
                  defaultValue="offline_official"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                >
                  <option value="offline_official">컴파즈플레이 오프라인 공인인증 (밀랍 봉인)</option>
                  <option value="stage_verified">단계별 온라인 자격 인증 (황동 판각)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">탐험 대륙 *</label>
                <select
                  name="realm_key"
                  defaultValue="network"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                >
                  {REALM_ORDER.map((rk) => (
                    <option key={rk} value={rk}>
                      {EXPLORER_REALMS[rk].name} ({EXPLORER_REALMS[rk].subject})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">인증서 제목 *</label>
              <input
                name="title"
                required
                placeholder="예: 컴파즈플레이 네트워크 실전 공인인증"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">고유 인증 번호 (비우면 자동생성)</label>
                <input
                  name="serial_code"
                  placeholder="예: CP-OFF-2026-0001"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">연결 로드맵 (선택)</label>
                <select
                  name="roadmap_id"
                  defaultValue=""
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                >
                  <option value="">지정 안 함</option>
                  {roadmaps.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">공인 평가관</label>
                <input
                  name="evaluator_name"
                  placeholder="예: 컴파즈플레이 수석 평가관"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">오프라인 평가 장소</label>
                <input
                  name="evaluation_venue"
                  placeholder="예: 서울 오프라인 평가장"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">통과 캡스톤 프로젝트명</label>
              <input
                name="capstone_title"
                placeholder="예: 남극 기지 멀티 VLAN 통신망 설계"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">캡스톤 산출물 URL (선택)</label>
              <input
                name="capstone_url"
                type="url"
                placeholder="https://github.com/..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">평가관 소견 (선택)</label>
              <textarea
                name="mentor_comment"
                rows={2}
                placeholder="현장 실기 및 구술 검증 소견을 기록해 주세요..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || users.length === 0}
              className="w-full py-2.5 rounded-xl text-[#fdfaf3] text-xs font-semibold transition cursor-pointer disabled:opacity-50 hover:opacity-90"
              style={{ backgroundColor: "#992a22" }}
            >
              공식 인증서 발급하기
            </button>
          </form>

          {/* Issued Certifications List */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold">발급된 인증 기록 ({certifications.length})</h2>
              <span className="text-[11px] text-[var(--fg-muted)]">
                최신 발급순
              </span>
            </div>

            {certifications.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-8 text-center text-xs text-[var(--fg-muted)]">
                아직 발급된 인증 기록이 없습니다. 왼쪽 폼에서 오프라인 공인인증이나 단계별 자격을
                발급해 보세요.
              </div>
            ) : (
              <div className="space-y-2.5">
                {certifications.map((cert) => {
                  const userObj = users.find((u) => u.user_id === cert.user_id);
                  const normalizedKey =
                    cert.realm_key === "sql" || cert.realm_key === "python"
                      ? "data"
                      : cert.realm_key;
                  const realm = EXPLORER_REALMS[normalizedKey];
                  const isOffline = cert.cert_tier === "offline_official";
                  return (
                    <div
                      key={cert.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span
                            className="px-2 py-0.5 rounded-full font-semibold"
                            style={
                              isOffline
                                ? { backgroundColor: "#992a22", color: "#fdfaf3" }
                                : { backgroundColor: "var(--brass-soft)", color: "var(--primary)" }
                            }
                          >
                            {isOffline ? "오프라인 공인" : "단계별 자격"}
                          </span>
                          <span className="font-semibold text-[var(--fg)]">
                            {userObj?.display_name ?? cert.user_id.slice(0, 8)}
                          </span>
                          <span className="text-[var(--fg-muted)]">· {realm?.name ?? cert.realm_key}</span>
                          {cert.serial_code && (
                            <span className="font-mono text-[var(--patina)]">{cert.serial_code}</span>
                          )}
                        </div>
                        <div className="text-xs font-bold">{cert.title}</div>
                        <div className="text-[11px] text-[var(--fg-muted)]">
                          발급일 {cert.issued_at.slice(0, 10)}
                          {cert.evaluation_venue ? ` · ${cert.evaluation_venue}` : ""}
                          {cert.evaluator_name ? ` · ${cert.evaluator_name}` : ""}
                        </div>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteCertification(cert)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-[11px] font-medium cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>삭제</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

interface StudentDetailEditorProps {
  row: AdminStudentRoadmapRow;
  supabaseConfigured: boolean;
  isPending: boolean;
  startTransition: (callback: () => void) => void;
  onNotify: (ok: boolean, text: string) => void;
  onRefresh: () => void;
}

function StudentDetailEditor({
  row,
  supabaseConfigured,
  isPending,
  startTransition,
  onNotify,
  onRefresh,
}: StudentDetailEditorProps) {
  const [showCustomForm, setShowCustomForm] = useState(false);

  function handleSaveSummary(formData: FormData) {
    if (!supabaseConfigured) {
      onNotify(true, "초안 미리보기 모드에서는 종합 코멘트 저장이 시뮬레이션됩니다.");
      return;
    }
    startTransition(async () => {
      const res = await updateStudentRoadmapSummary(formData);
      onNotify(res.ok, res.message);
      if (res.ok) onRefresh();
    });
  }

  function handleAddCustomStep(formData: FormData) {
    if (!supabaseConfigured) {
      onNotify(true, "초안 미리보기 모드에서는 개별 보충 단계 추가가 시뮬레이션됩니다.");
      setShowCustomForm(false);
      return;
    }
    startTransition(async () => {
      const res = await addCustomStepForStudent(formData);
      onNotify(res.ok, res.message);
      if (res.ok) {
        setShowCustomForm(false);
        onRefresh();
      }
    });
  }

  return (
    <div className="border-t border-[var(--border)] bg-[var(--bg)]/50 p-4 sm:p-5 space-y-5">
      {/* Mentor Summary & Target Date */}
      <form
        action={handleSaveSummary}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
      >
        <input type="hidden" name="student_roadmap_id" value={row.assignment.id} />
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>교육생 종합 코멘트 & 목표 일정</span>
          </h3>
          <button
            type="submit"
            disabled={isPending}
            className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-[11px] font-semibold cursor-pointer disabled:opacity-50"
          >
            종합 설정 저장
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] text-[var(--fg-muted)] mb-1">배정 상태</label>
            <select
              name="status"
              defaultValue={row.assignment.status}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
            >
              {(Object.keys(ROADMAP_STATUS_LABELS) as StudentRoadmapStatus[]).map((st) => (
                <option key={st} value={st}>
                  {ROADMAP_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[var(--fg-muted)] mb-1">목표 완주일</label>
            <input
              name="target_date"
              type="date"
              defaultValue={row.assignment.target_date ?? ""}
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-[11px] text-[var(--fg-muted)] mb-1">
              강사 종합 가이드 (학생 화면 상단에 표시)
            </label>
            <textarea
              name="mentor_summary"
              rows={2}
              defaultValue={row.assignment.mentor_summary ?? ""}
              placeholder="현재 학습 페이스, 이번 주 집중 포인트 등을 남겨주세요."
              className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
        </div>
      </form>

      {/* Steps Progress & Mentor Feedback */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-bold">
            단계별 진도 점검 & 피드백 ({row.steps.length}단계)
          </h3>
          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--primary)] text-[11px] font-semibold cursor-pointer"
          >
            <Sparkles className="w-3 h-3" />
            <span>{showCustomForm ? "개별 단계 폼 닫기" : "+ 이 교육생 전용 보충 단계 추가"}</span>
          </button>
        </div>

        {showCustomForm && (
          <form
            action={handleAddCustomStep}
            className="rounded-xl border border-[var(--primary)]/30 bg-[var(--surface)] p-4 grid grid-cols-1 sm:grid-cols-6 gap-3"
          >
            <input type="hidden" name="student_roadmap_id" value={row.assignment.id} />
            <input type="hidden" name="user_id" value={row.assignment.user_id} />
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium mb-1">개별 보충 단계 제목 *</label>
              <input
                name="custom_title"
                required
                placeholder="예: 보충: 서브넷팅 문제 5선 복습"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-medium mb-1">정렬 순서</label>
              <input
                name="custom_order"
                type="number"
                defaultValue={900}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium mb-1">마감일 (선택)</label>
              <input
                name="due_date"
                type="date"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium mb-1">안내 설명</label>
              <input
                name="custom_description"
                placeholder="보충 학습 내용 안내"
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11px] font-medium mb-1">참고 자료 URL (선택)</label>
              <input
                name="custom_url"
                type="url"
                placeholder="https://..."
                className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
              />
            </div>
            <div className="sm:col-span-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCustomForm(false)}
                className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                보충 단계 추가
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2">
          {row.steps.map((step) => (
            <MentorStepRow
              key={step.key}
              studentRoadmapId={row.assignment.id}
              userId={row.assignment.user_id}
              step={step}
              supabaseConfigured={supabaseConfigured}
              isPending={isPending}
              startTransition={startTransition}
              onNotify={onNotify}
              onRefresh={onRefresh}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

interface MentorStepRowProps {
  studentRoadmapId: string;
  userId: string;
  step: MergedRoadmapStep;
  supabaseConfigured: boolean;
  isPending: boolean;
  startTransition: (callback: () => void) => void;
  onNotify: (ok: boolean, text: string) => void;
  onRefresh: () => void;
}

function MentorStepRow({
  studentRoadmapId,
  userId,
  step,
  supabaseConfigured,
  isPending,
  startTransition,
  onNotify,
  onRefresh,
}: MentorStepRowProps) {
  const [status, setStatus] = useState<StepStatus>(step.effectiveStatus);
  const [dueDate, setDueDate] = useState<string>(step.dueDate ?? "");
  const [feedback, setFeedback] = useState<string>(step.mentorFeedback ?? "");

  useEffect(() => {
    setStatus(step.effectiveStatus);
    setDueDate(step.dueDate ?? "");
    setFeedback(step.mentorFeedback ?? "");
  }, [step.effectiveStatus, step.dueDate, step.mentorFeedback]);

  function handleSaveStep() {
    if (!supabaseConfigured) {
      onNotify(true, `"${step.title}" 피드백이 초안 미리보기에 반영되었습니다.`);
      return;
    }
    startTransition(async () => {
      const res = await updateStudentStepByMentor({
        studentRoadmapId,
        userId,
        stepId: step.stepId,
        progressId: step.progressId,
        status,
        dueDate: dueDate || null,
        mentorFeedback: feedback || null,
      });
      onNotify(res.ok, res.message);
      if (res.ok) onRefresh();
    });
  }

  function handleDeleteCustom() {
    if (!step.progressId) return;
    if (!window.confirm(`개별 보충 단계 "${step.title}"을(를) 삭제할까요?`)) return;
    if (!supabaseConfigured) {
      onNotify(true, "초안 미리보기에서 보충 단계를 삭제했습니다.");
      return;
    }
    startTransition(async () => {
      const res = await deleteCustomStudentStep(step.progressId!);
      onNotify(res.ok, res.message);
      if (res.ok) onRefresh();
    });
  }

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--fg-muted)]">
            #{step.order}
          </span>
          <span className="font-semibold">{step.title}</span>
          {step.isCustom && (
            <span className="px-1.5 py-0.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] text-[10px] font-semibold">
              개별 보충
            </span>
          )}
          {step.ping9Passed && (
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--patina)]/15 text-[var(--patina)] text-[10px] font-semibold">
              <CheckCircle2 className="w-3 h-3" />
              Ping9 실습 통과
            </span>
          )}
          {step.isOverdue && (
            <span className="px-1.5 py-0.5 rounded-full bg-[var(--danger)]/10 text-[var(--danger)] text-[10px] font-semibold">
              마감 지연
            </span>
          )}
        </div>

        {step.isCustom && step.progressId && (
          <button
            type="button"
            disabled={isPending}
            onClick={handleDeleteCustom}
            className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--danger)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>보충 삭제</span>
          </button>
        )}
      </div>

      {step.studentNote && (
        <div className="rounded-lg bg-[var(--surface-subtle)] px-3 py-2 text-[11px]">
          <span className="font-semibold text-[var(--fg-muted)] mr-1.5">교육생 메모:</span>
          <span>{step.studentNote}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
        <div className="sm:col-span-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as StepStatus)}
            aria-label={`${step.title} 상태`}
            className="w-full px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
          >
            {(Object.keys(STEP_STATUS_LABELS) as StepStatus[]).map((st) => (
              <option key={st} value={st}>
                {STEP_STATUS_LABELS[st]}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            aria-label={`${step.title} 마감일`}
            className="w-full px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs"
          />
        </div>

        <div className="sm:col-span-5">
          <input
            type="text"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            placeholder="강사 피드백 입력..."
            aria-label={`${step.title} 강사 피드백`}
            className="w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
          />
        </div>

        <div className="sm:col-span-2 flex justify-end">
          <button
            type="button"
            disabled={isPending}
            onClick={handleSaveStep}
            className="w-full sm:w-auto px-3 py-1.5 rounded-lg border border-[var(--primary)] bg-[var(--primary)]/10 hover:bg-[var(--primary)] hover:text-[var(--primary-fg)] text-[var(--primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  );
}

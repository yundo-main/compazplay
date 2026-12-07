"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  Globe2,
  List,
  Map as MapIcon,
  MessageSquare,
  PlayCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { ExplorerStudyView } from "@/components/explorer-study-view";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import { RoadmapVoyageMap } from "@/components/roadmap-voyage-map";
import { RoadmapWorldMap } from "@/components/roadmap-world-map";
import { updateMyStepProgress } from "@/app/roadmap/actions";
import {
  EXPLORER_REALMS,
  buildExplorerPreviewData,
  computeStudySummary,
  computeWorldRealmStates,
  matchBundleToRealmKey,
  type PortalCertification,
  type RealmKey,
} from "@/lib/explorer-world";
import {
  LEVEL_LABELS,
  ROADMAP_STATUS_LABELS,
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";

interface StudentRoadmapViewProps {
  initialBundles: StudentRoadmapBundle[];
  initialCertifications?: PortalCertification[];
  userEmail: string;
  canManage: boolean;
  supabaseConfigured: boolean;
}

type ExplorerViewMode = "world" | "detail" | "study" | "list";

const STATUS_OPTIONS: StepStatus[] = ["todo", "in_progress", "completed", "blocked"];

export function StudentRoadmapView({
  initialBundles,
  initialCertifications = [],
  userEmail,
  canManage,
  supabaseConfigured,
}: StudentRoadmapViewProps) {
  const isEmptyAccount = initialBundles.length === 0;
  const previewSeed = useMemo(() => buildExplorerPreviewData(), []);
  const isPreviewMode = !supabaseConfigured;

  const [bundles, setBundles] = useState<StudentRoadmapBundle[]>(
    !supabaseConfigured ? previewSeed.bundles : initialBundles
  );
  const [certifications] = useState<PortalCertification[]>(
    !supabaseConfigured ? previewSeed.certifications : initialCertifications
  );
  const [licensedRealms, setLicensedRealms] = useState<Set<RealmKey>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string>(
    (!supabaseConfigured ? previewSeed.bundles : initialBundles)[0]?.assignment.id ?? ""
  );
  const [selectedRealmKey, setSelectedRealmKey] = useState<RealmKey>(() => {
    const first = (!supabaseConfigured ? previewSeed.bundles : initialBundles)[0];
    return first ? matchBundleToRealmKey(first) : "network";
  });
  const [viewMode, setViewMode] = useState<ExplorerViewMode>("world");
  const [worldFullscreen, setWorldFullscreen] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeBundle =
    bundles.find((b) => b.assignment.id === selectedId) ?? bundles[0] ?? null;

  const realmStates = useMemo(
    () => computeWorldRealmStates(bundles, certifications, licensedRealms),
    [bundles, certifications, licensedRealms]
  );

  const studySummary = useMemo(
    () => computeStudySummary(bundles, certifications, licensedRealms),
    [bundles, certifications, licensedRealms]
  );

  function handleSelectRealm(realmKey: RealmKey) {
    setSelectedRealmKey(realmKey);
    const matching = bundles.find((b) => matchBundleToRealmKey(b) === realmKey);
    if (matching) {
      setSelectedId(matching.assignment.id);
    }
  }

  function handleEnterRealmDetail(realmKey: RealmKey) {
    handleSelectRealm(realmKey);
    const matching = bundles.find((b) => matchBundleToRealmKey(b) === realmKey);
    if (matching) {
      setViewMode("detail");
    } else {
      setFeedbackBanner(
        `${EXPLORER_REALMS[realmKey].name} 과정은 아직 배정되지 않았습니다. 강사 배정 후 대륙 탐사 지도를 이용할 수 있습니다.`
      );
    }
  }

  function handleGrantLicense(realmKey: RealmKey) {
    setLicensedRealms((prev) => {
      const next = new Set(prev);
      next.add(realmKey);
      return next;
    });
    setFeedbackBanner(
      `${EXPLORER_REALMS[realmKey].stageCertTitle} 인증이 반영되었습니다. 나의 서재 기록부에서도 확인할 수 있습니다.`
    );
  }

  function applyLocalUpdate(
    assignmentId: string,
    stepKey: string,
    status: StepStatus,
    note: string
  ) {
    setBundles((prev) =>
      prev.map((bundle) => {
        if (bundle.assignment.id !== assignmentId) return bundle;
        const nextSteps = bundle.steps.map((step) => {
          if (step.key !== stepKey) return step;
          const effectiveStatus: StepStatus = step.ping9Passed ? "completed" : status;
          return {
            ...step,
            status,
            effectiveStatus,
            isOverdue: effectiveStatus === "completed" ? false : step.isOverdue,
            studentNote: note || null,
            completedAt:
              effectiveStatus === "completed"
                ? step.completedAt ?? new Date().toISOString()
                : null,
          };
        });
        const total = nextSteps.length;
        const completed = nextSteps.filter((s) => s.effectiveStatus === "completed").length;
        const inProgress = nextSteps.filter((s) => s.effectiveStatus === "in_progress").length;
        const blocked = nextSteps.filter((s) => s.effectiveStatus === "blocked").length;
        const overdue = nextSteps.filter((s) => s.isOverdue).length;
        const nextStep = nextSteps.find((s) => s.effectiveStatus !== "completed") ?? null;
        return {
          ...bundle,
          steps: nextSteps,
          stats: {
            total,
            completed,
            inProgress,
            blocked,
            overdue,
            percent: total > 0 ? Math.round((completed / total) * 100) : 0,
            nextStep,
          },
        };
      })
    );
  }

  function handleSaveStep(step: MergedRoadmapStep, nextStatus: StepStatus) {
    if (!activeBundle) return;
    const note = noteDrafts[step.key] ?? step.studentNote ?? "";
    setFeedbackBanner(null);

    applyLocalUpdate(activeBundle.assignment.id, step.key, nextStatus, note);

    if (isPreviewMode) {
      setFeedbackBanner(
        "미리보기 모드에 탐험 기록이 반영되었습니다. 과정이 배정되면 계정에 영구 저장됩니다."
      );
      return;
    }

    startTransition(async () => {
      const res = await updateMyStepProgress({
        studentRoadmapId: activeBundle.assignment.id,
        stepId: step.stepId,
        progressId: step.progressId,
        status: nextStatus,
        studentNote: note,
      });
      setFeedbackBanner(res.message);
    });
  }

  return (
    <div className="min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            title="compazplay 메인 페이지로 돌아가기"
            aria-label="compazplay 메인 페이지로 돌아가기"
            className="flex items-center gap-3 min-w-0 rounded-xl transition hover:opacity-85"
          >
            <CompassLogo className="w-9 h-9" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-display text-lg font-bold tracking-wide truncate">
                  compazplay
                </span>
                <span className="hidden sm:inline-flex px-2.5 py-0.5 rounded-full border border-[var(--border)] text-[11px] font-medium bg-[var(--surface-subtle)] text-[var(--fg-muted)]">
                  탐험가의 서재 · 나의 지평선
                </span>
              </div>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>포털 홈</span>
            </Link>

            {canManage && (
              <Link
                href="/admin/roadmaps"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] text-xs font-semibold transition"
              >
                <Settings className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>로드맵 관리</span>
              </Link>
            )}

            <div className="hidden sm:flex items-center gap-2 pl-2.5 ml-1 border-l border-[var(--border)] text-xs">
              <span className="text-[var(--fg-muted)] max-w-[180px] truncate">{userEmail}</span>
            </div>

            {supabaseConfigured && (
              <LogoutConfirmButton
                hasUnsavedChanges={Object.keys(noteDrafts).length > 0}
                onBeforeLogout={async () => {
                  if (isPreviewMode || Object.keys(noteDrafts).length === 0) return;
                  for (const bundle of bundles) {
                    for (const step of bundle.steps) {
                      const draft = noteDrafts[step.key];
                      if (draft === undefined || draft === (step.studentNote ?? "")) continue;
                      await updateMyStepProgress({
                        studentRoadmapId: bundle.assignment.id,
                        stepId: step.stepId,
                        progressId: step.progressId,
                        status: step.effectiveStatus,
                        studentNote: draft,
                      });
                    }
                  }
                }}
              />
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {isEmptyAccount && supabaseConfigured && (
          <div
            className="rounded-2xl border border-[var(--border-strong)] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
            style={{ backgroundColor: "var(--brass-soft)" }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span className="text-[var(--fg)] leading-relaxed">
                <strong className="text-[var(--primary)]">새 탐험가 초기 상태</strong> —
                아직 배정된 개인 로드맵이 없습니다. 열려 있는 컴파즈 대륙을 자유롭게 탐험하거나
                강사의 로드맵 배정을 기다려 주세요.
              </span>
            </div>
            {canManage && (
              <Link
                href="/admin/roadmaps"
                className="shrink-0 px-3 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition"
              >
                로드맵 배정하기
              </Link>
            )}
          </div>
        )}

        {feedbackBanner && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-xs font-medium">
            {feedbackBanner}
          </div>
        )}

        {/* Top Switcher Bar: Assigned Roadmaps + 4 Explorer Views (3D tab hidden) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {bundles.length > 1 ? (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {bundles.map((b) => {
                const selected = activeBundle && b.assignment.id === activeBundle.assignment.id;
                const rKey = matchBundleToRealmKey(b);
                return (
                  <button
                    key={b.assignment.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(b.assignment.id);
                      setSelectedRealmKey(rKey);
                    }}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition whitespace-nowrap cursor-pointer ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {EXPLORER_REALMS[rKey].name} · {b.stats.percent}%
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="text-xs text-[var(--fg-muted)]">
              나의 지평선 세계 지도와 개인 서재에서 성장·인증을 한눈에 확인해 보세요.
            </div>
          )}

          <div
            className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs"
            role="tablist"
            aria-label="탐험 지도 및 서재 보기 전환"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "world"}
              onClick={() => {
                setViewMode("world");
                setWorldFullscreen(true);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                viewMode === "world"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" />
              <span>세계 탐험 지도</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "detail"}
              onClick={() => setViewMode("detail")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                viewMode === "detail"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>대륙 탐사 지도</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "study"}
              onClick={() => setViewMode("study")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                viewMode === "study"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>나의 서재</span>
              {studySummary.offlineCertCount > 0 && (
                <span
                  className="ml-0.5 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] font-bold text-[#fdfaf3]"
                  style={{ backgroundColor: "#992a22" }}
                >
                  {studySummary.offlineCertCount}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                viewMode === "list"
                  ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>단계 리스트</span>
            </button>
          </div>
        </div>

        {/* Active Continent Progress Header (Shown on detail & list views) */}
        {activeBundle && (viewMode === "detail" || viewMode === "list") && (
          <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 sm:p-7 space-y-5 cartographic-grid shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold border border-[var(--border-strong)]"
                    style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
                  >
                    {LEVEL_LABELS[activeBundle.roadmap.level]}
                  </span>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                    style={{ backgroundColor: "var(--patina-soft)", color: "var(--patina)" }}
                  >
                    {ROADMAP_STATUS_LABELS[activeBundle.assignment.status]}
                  </span>
                  {studySummary.offlineCertifications.some(
                    (c) => c.realmKey === matchBundleToRealmKey(activeBundle)
                  ) && (
                    <button
                      type="button"
                      onClick={() => setViewMode("study")}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#fdfaf3] cursor-pointer"
                      style={{ backgroundColor: "#992a22" }}
                    >
                      <Award className="w-3 h-3" />
                      컴파즈플레이 오프라인 공인
                    </button>
                  )}
                  {activeBundle.assignment.target_date && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]">
                      <Calendar className="w-3 h-3" />
                      목표 완료일: {activeBundle.assignment.target_date}
                    </span>
                  )}
                </div>

                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  {activeBundle.roadmap.title}
                </h1>
                {activeBundle.roadmap.description && (
                  <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                    {activeBundle.roadmap.description}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-4 text-right min-w-[150px]">
                <div className="text-xs text-[var(--fg-muted)]">대륙 탐사율</div>
                <div className="font-display text-3xl font-bold tabular-nums text-[var(--primary)] mt-0.5">
                  {activeBundle.stats.percent}%
                </div>
                <div className="text-xs text-[var(--fg-muted)] mt-0.5 tabular-nums">
                  {activeBundle.stats.completed} / {activeBundle.stats.total} 거점 완료
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="h-2.5 w-full rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${activeBundle.stats.percent}%`,
                    backgroundColor:
                      activeBundle.stats.percent === 100 ? "var(--patina)" : "var(--primary)",
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
                <span>
                  {activeBundle.stats.nextStep ? (
                    <>
                      다음 추천 거점:{" "}
                      <strong className="text-[var(--fg)]">
                        {activeBundle.stats.nextStep.title}
                      </strong>
                    </>
                  ) : (
                    <strong className="text-[var(--patina)]">
                      모든 탐험 단계를 완료했습니다! 나의 서재에서 캡스톤 유물을 확인해 보세요.
                    </strong>
                  )}
                </span>
                {activeBundle.stats.overdue > 0 && (
                  <span className="inline-flex items-center gap-1 font-semibold text-[var(--danger)]">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    목표일 초과 {activeBundle.stats.overdue}건
                  </span>
                )}
              </div>
            </div>

            {activeBundle.assignment.mentor_summary && (
              <div
                className="rounded-2xl border border-[var(--border-strong)] p-4 text-xs leading-relaxed"
                style={{ backgroundColor: "var(--brass-soft)" }}
              >
                <div className="font-semibold text-[var(--primary)] mb-1 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  강사 / 멘토 총평
                </div>
                <p className="text-[var(--fg)] whitespace-pre-wrap">
                  {activeBundle.assignment.mentor_summary}
                </p>
              </div>
            )}
          </section>
        )}

        {/* Main View Area */}
        {viewMode === "world" ? (
          <RoadmapWorldMap
            realmStates={realmStates}
            activeRealmKey={selectedRealmKey}
            studyLevelTitle={studySummary.currentLevel.title}
            offlineCertCount={studySummary.offlineCertCount}
            isFullscreen={worldFullscreen}
            onFullscreenChange={setWorldFullscreen}
            onSelectRealm={handleSelectRealm}
            onEnterRealmDetail={handleEnterRealmDetail}
            onOpenStudy={() => setViewMode("study")}
            onGrantLicense={handleGrantLicense}
          />
        ) : viewMode === "study" ? (
          <ExplorerStudyView
            summary={studySummary}
            userEmail={userEmail}
            isPreviewMode={isPreviewMode}
            onEnterRealm={handleEnterRealmDetail}
            onBackToWorld={() => setViewMode("world")}
          />
        ) : viewMode === "detail" && activeBundle ? (
          <RoadmapVoyageMap
            bundle={activeBundle}
            noteDrafts={noteDrafts}
            onNoteDraftChange={(stepKey, value) =>
              setNoteDrafts((prev) => ({ ...prev, [stepKey]: value }))
            }
            onSaveStep={handleSaveStep}
            onBackToWorld={() => setViewMode("world")}
            isPending={isPending}
          />
        ) : activeBundle ? (
          <section className="space-y-4">
            {activeBundle.steps.map((step, index) => {
              const isDone = step.effectiveStatus === "completed";
              const isWorking = step.effectiveStatus === "in_progress";
              const isBlocked = step.effectiveStatus === "blocked";
              const draftNote = noteDrafts[step.key] ?? step.studentNote ?? "";

              return (
                <article
                  key={step.key}
                  className={`rounded-3xl border bg-[var(--surface)] p-5 sm:p-6 transition ${
                    isDone
                      ? "border-[var(--patina)]/45"
                      : step.isOverdue || isBlocked
                        ? "border-[var(--danger)]/45"
                        : isWorking
                          ? "border-[var(--primary)]"
                          : "border-[var(--border)]"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="mt-0.5 shrink-0">
                        {isDone ? (
                          <CheckCircle2 className="w-6 h-6 text-[var(--patina)]" />
                        ) : isWorking ? (
                          <PlayCircle className="w-6 h-6 text-[var(--primary)]" />
                        ) : isBlocked ? (
                          <AlertTriangle className="w-6 h-6 text-[var(--danger)]" />
                        ) : (
                          <Circle className="w-6 h-6 text-[var(--border-strong)]" />
                        )}
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="font-mono text-[var(--fg-muted)]">
                            STEP {String(index + 1).padStart(2, "0")}
                          </span>
                          {step.isCustom && (
                            <span
                              className="px-2 py-0.5 rounded-full font-semibold"
                              style={{
                                backgroundColor: "var(--brass-soft)",
                                color: "var(--primary)",
                              }}
                            >
                              개별 보충 단계
                            </span>
                          )}
                          {step.ping9Passed && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold"
                              style={{
                                backgroundColor: "var(--patina-soft)",
                                color: "var(--patina)",
                              }}
                            >
                              <Sparkles className="w-3 h-3" />
                              Ping9 실습 통과 자동 연동
                            </span>
                          )}
                          {step.estimatedHours && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--fg-muted)]">
                              <Clock className="w-3 h-3" />약 {step.estimatedHours}시간
                            </span>
                          )}
                          {step.dueDate && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border ${
                                step.isOverdue
                                  ? "border-[var(--danger)]/40 text-[var(--danger)] font-semibold"
                                  : "border-[var(--border)] text-[var(--fg-muted)]"
                              }`}
                            >
                              <Calendar className="w-3 h-3" />
                              목표 {step.dueDate}
                              {step.isOverdue ? " (지연)" : ""}
                            </span>
                          )}
                        </div>

                        <h2 className="font-display text-lg font-bold tracking-tight">
                          {step.title}
                        </h2>
                        {step.description && (
                          <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                            {step.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {step.href && (
                      <a
                        href={step.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold shrink-0 transition"
                      >
                        <span>{step.hrefLabel ?? "탐사 이동"}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Status Selector & Explorer Note */}
                  <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-[var(--fg-muted)] mr-1">진도 상태:</span>
                        {STATUS_OPTIONS.map((st) => {
                          const active = step.effectiveStatus === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={isPending}
                              onClick={() => handleSaveStep(step, st)}
                              className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                                active
                                  ? st === "completed"
                                    ? "border-[var(--patina)] bg-[var(--patina)] text-[#fdfaf3]"
                                    : st === "blocked"
                                      ? "border-[var(--danger)] bg-[var(--danger)] text-[#fdfaf3]"
                                      : "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                              }`}
                            >
                              {STEP_STATUS_LABELS[st]}
                            </button>
                          );
                        })}
                      </div>

                      {step.linkedLessonId && (
                        <span className="text-[11px] font-mono text-[var(--fg-muted)]">
                          lesson: {step.linkedLessonId}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={draftNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({ ...prev, [step.key]: e.target.value }))
                        }
                        placeholder="탐험 일지나 막힌 점을 기록해 두세요..."
                        className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
                      />
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleSaveStep(step, step.status)}
                        className="px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
                      >
                        일지 저장
                      </button>
                    </div>

                    {step.mentorFeedback && (
                      <div
                        className="rounded-xl border border-[var(--patina)]/35 px-3.5 py-2.5 text-xs"
                        style={{ backgroundColor: "var(--patina-soft)" }}
                      >
                        <span className="font-semibold text-[var(--patina)] mr-2">
                          강사 피드백:
                        </span>
                        <span className="text-[var(--fg)]">{step.mentorFeedback}</span>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}
      </main>
    </div>
  );
}

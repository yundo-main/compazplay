"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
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
  LogOut,
  Map as MapIcon,
  MessageSquare,
  PlayCircle,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { ExplorerStudyView } from "@/components/explorer-study-view";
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
  AUTH_MODE_LABELS,
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type PortalSite,
  type SiteCategory,
} from "@/lib/portal-types";
import {
  LEVEL_LABELS,
  ROADMAP_STATUS_LABELS,
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";

interface PortalDashboardProps {
  sites: PortalSite[];
  initialBundles: StudentRoadmapBundle[];
  initialCertifications?: PortalCertification[];
  userEmail: string;
  isAdmin: boolean;
  isTeacher?: boolean;
  supabaseConfigured: boolean;
}

type ExplorerViewMode = "world" | "detail" | "study" | "list";

const STATUS_OPTIONS: StepStatus[] = ["todo", "in_progress", "completed", "blocked"];

const CATEGORIES: Array<{ value: "all" | SiteCategory; label: string }> = [
  { value: "all", label: "전체 영역" },
  { value: "course", label: "정규 과정" },
  { value: "lab", label: "실습 랩" },
  { value: "docs", label: "문서·가이드" },
  { value: "tool", label: "학습 도구" },
];

export function PortalDashboard({
  sites,
  initialBundles,
  initialCertifications = [],
  userEmail,
  isAdmin,
  isTeacher = false,
  supabaseConfigured,
}: PortalDashboardProps) {
  const isEmptyAccount = initialBundles.length === 0;
  const previewSeed = useMemo(() => buildExplorerPreviewData(), []);
  const isPreviewMode = !supabaseConfigured || isEmptyAccount;

  const [bundles, setBundles] = useState<StudentRoadmapBundle[]>(
    isEmptyAccount ? previewSeed.bundles : initialBundles
  );
  const [certifications] = useState<PortalCertification[]>(
    isEmptyAccount ? previewSeed.certifications : initialCertifications
  );
  const [licensedRealms, setLicensedRealms] = useState<Set<RealmKey>>(() => new Set());
  const [selectedId, setSelectedId] = useState<string>(
    (isEmptyAccount ? previewSeed.bundles : initialBundles)[0]?.assignment.id ?? ""
  );
  const [selectedRealmKey, setSelectedRealmKey] = useState<RealmKey>(() => {
    const first = (isEmptyAccount ? previewSeed.bundles : initialBundles)[0];
    return first ? matchBundleToRealmKey(first) : "network";
  });
  const [viewMode, setViewMode] = useState<ExplorerViewMode>("world");
  const [worldFullscreen, setWorldFullscreen] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // SSO Site Directory Filters
  const [selectedCategory, setSelectedCategory] = useState<"all" | SiteCategory>("all");
  const [query, setQuery] = useState("");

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

  const activeSites = useMemo(() => sites.filter((s) => s.is_active), [sites]);

  const filteredSites = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return activeSites.filter((site) => {
      if (selectedCategory !== "all" && site.category !== selectedCategory) return false;
      if (!keyword) return true;
      return (
        site.title.toLowerCase().includes(keyword) ||
        (site.description ?? "").toLowerCase().includes(keyword) ||
        (site.badge ?? "").toLowerCase().includes(keyword) ||
        site.slug.toLowerCase().includes(keyword)
      );
    });
  }, [activeSites, selectedCategory, query]);

  const primarySite = activeSites[0];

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
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/92 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            onClick={() => {
              setViewMode("world");
              setWorldFullscreen(false);
              setSelectedCategory("all");
              setQuery("");
              if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
              }
            }}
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
            <a
              href="#education-sites"
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--patina)]" />
              <span>교육 사이트 ({activeSites.length})</span>
            </a>

            {!supabaseConfigured && (
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition"
              >
                로그인 화면
              </Link>
            )}

            {(isAdmin || isTeacher) && (
              <Link
                href="/admin/roadmaps"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] text-xs font-semibold transition"
              >
                <Settings className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>로드맵·인증 관리</span>
              </Link>
            )}

            {isAdmin && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition"
              >
                <span>사이트 관리</span>
              </Link>
            )}

            <div className="hidden lg:flex items-center gap-2 pl-2.5 ml-1 border-l border-[var(--border)] text-xs">
              <span className="text-[var(--fg-muted)] max-w-[170px] truncate">{userEmail}</span>
            </div>

            {supabaseConfigured && (
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-xs font-medium transition cursor-pointer"
                  title="로그아웃"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">로그아웃</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {!supabaseConfigured && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--fg-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-[var(--primary)]">초안 미리보기 모드</strong> —{" "}
              <code>.env.local</code>에 Supabase 키를 연결하면 통합 로그인·권한·인증 DB가 즉시
              활성화됩니다.
            </span>
          </div>
        )}

        {isEmptyAccount && supabaseConfigured && (
          <div
            className="rounded-2xl border border-[var(--border-strong)] px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-3"
            style={{ backgroundColor: "var(--brass-soft)" }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Compass className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <span className="text-[var(--fg)] leading-relaxed">
                <strong className="text-[var(--primary)]">탐험가의 서재 미리보기 모드</strong> —
                배정된 개인 로드맵이 아직 없어 북극 Git · 남극 Ping9 · 오프라인 공인인증 예시로
                보여드립니다. 강사가 과정을 배정하면 내 실제 진도로 자동 전환됩니다.
              </span>
            </div>
            {(isAdmin || isTeacher) && (
              <Link
                href="/admin/roadmaps"
                className="shrink-0 px-3 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition"
              >
                로드맵·인증 배정하기
              </Link>
            )}
          </div>
        )}

        {/* Compact Explorer Identity Hero + Live Growth & SSO Summary */}
        <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 cartographic-grid shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-semibold border border-[var(--border-strong)]"
                  style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>COMPAZPLAY · 탐험가의 서재</span>
                </span>
                <button
                  type="button"
                  onClick={() => setViewMode("study")}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] transition cursor-pointer"
                >
                  <BookOpen className="w-3 h-3 text-[var(--primary)]" />
                  <span>{studySummary.currentLevel.title}</span>
                </button>
                {studySummary.offlineCertCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setViewMode("study")}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold text-[#fdfaf3] cursor-pointer"
                    style={{ backgroundColor: "#992a22" }}
                  >
                    <Award className="w-3 h-3" />
                    <span>오프라인 공인인증 {studySummary.offlineCertCount}건</span>
                  </button>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight leading-snug">
                나의 지평선을 넓히고, 서재에 성장과 공인인증을 기록해 보세요
              </h1>
              <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                북극 Git 보관소와 남극 Ping9 기지를 비롯한 탐험 지도, 개인 서재 캡스톤 유물,
                그리고 연결된 교육 사이트까지 이 메인 화면에서 한 번에 이용할 수 있습니다.
              </p>
            </div>

            {/* Right KPI Strip + Quick Primary SSO Launch */}
            <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("study")}
                className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] px-4 py-3 text-left transition cursor-pointer min-w-[120px]"
              >
                <div className="text-[11px] text-[var(--fg-muted)]">완료 마일스톤</div>
                <div className="font-display text-2xl font-bold tabular-nums text-[var(--primary)] mt-0.5">
                  {studySummary.totalCompletedSteps}
                  <span className="text-xs font-normal text-[var(--fg-muted)]">
                    /{studySummary.totalAssignedSteps || 0}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--patina)] font-medium mt-0.5">
                  단계 인증 {studySummary.stageCertCount}건
                </div>
              </button>

              {primarySite && (
                <a
                  href={primarySite.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-2xl border border-[var(--primary)] bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] px-4 py-3 flex flex-col justify-between min-w-[148px] transition shadow-xs"
                >
                  <div className="text-[11px] opacity-85">대표 실습</div>
                  <div className="font-display text-base font-bold mt-0.5 flex items-center justify-between gap-2">
                    <span className="truncate">{primarySite.title}</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" />
                  </div>
                  <div className="text-[11px] opacity-85 mt-0.5">바로 학습하기</div>
                </a>
              )}
            </div>
          </div>

          {activeSites.length > 0 && (
            <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--fg-muted)] mr-1">
                바로 이동
              </span>
              {activeSites.map((site) => {
                let hostLabel = site.url;
                try {
                  hostLabel = new URL(site.url).hostname;
                } catch {
                  hostLabel = site.url;
                }
                return (
                  <a
                    key={`quick-${site.id}`}
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] hover:border-[var(--primary)] hover:bg-[var(--primary)] hover:text-[var(--primary-fg)] text-xs font-semibold transition"
                  >
                    <span>{site.title}</span>
                    <span className="hidden sm:inline font-mono text-[10px] opacity-75">
                      {hostLabel}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                  </a>
                );
              })}
            </div>
          )}
        </section>

        {feedbackBanner && (
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-xs font-medium">
            {feedbackBanner}
          </div>
        )}

        {/* Primary Explorer View Switcher + Continent Pills */}
        <section className="space-y-5">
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
                세계 탐험 지도 · 대륙 탐사 · 개인 서재 · 단계 리스트를 자유롭게 전환해 보세요.
              </div>
            )}

            <div
              className="inline-flex flex-wrap items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs"
              role="tablist"
              aria-label="메인 탐험 보기 전환"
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

          {/* Active Continent Header (detail & list views) */}
          {activeBundle && (viewMode === "detail" || viewMode === "list") && (
            <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 cartographic-grid shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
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
                    {activeBundle.assignment.target_date && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]">
                        <Calendar className="w-3 h-3" />
                        목표 완료일: {activeBundle.assignment.target_date}
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight">
                    {activeBundle.roadmap.title}
                  </h2>
                  {activeBundle.roadmap.description && (
                    <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                      {activeBundle.roadmap.description}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-right min-w-[138px]">
                  <div className="text-xs text-[var(--fg-muted)]">대륙 탐사율</div>
                  <div className="font-display text-2xl font-bold tabular-nums text-[var(--primary)]">
                    {activeBundle.stats.percent}%
                  </div>
                  <div className="text-xs text-[var(--fg-muted)] tabular-nums">
                    {activeBundle.stats.completed} / {activeBundle.stats.total} 거점
                  </div>
                </div>
              </div>

              {activeBundle.assignment.mentor_summary && (
                <div
                  className="rounded-2xl border border-[var(--border-strong)] p-3.5 text-xs leading-relaxed"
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

          {/* Explorer Main Stage */}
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
            <div className="space-y-3.5">
              {activeBundle.steps.map((step, index) => {
                const isDone = step.effectiveStatus === "completed";
                const isWorking = step.effectiveStatus === "in_progress";
                const isBlocked = step.effectiveStatus === "blocked";
                const draftNote = noteDrafts[step.key] ?? step.studentNote ?? "";

                return (
                  <article
                    key={step.key}
                    className={`rounded-3xl border bg-[var(--surface)] p-5 transition ${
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
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="mt-0.5 shrink-0">
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-[var(--patina)]" />
                          ) : isWorking ? (
                            <PlayCircle className="w-5 h-5 text-[var(--primary)]" />
                          ) : isBlocked ? (
                            <AlertTriangle className="w-5 h-5 text-[var(--danger)]" />
                          ) : (
                            <Circle className="w-5 h-5 text-[var(--border-strong)]" />
                          )}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-mono text-[var(--fg-muted)]">
                              STEP {String(index + 1).padStart(2, "0")}
                            </span>
                            {step.ping9Passed && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-semibold"
                                style={{
                                  backgroundColor: "var(--patina-soft)",
                                  color: "var(--patina)",
                                }}
                              >
                                <Sparkles className="w-3 h-3" />
                                Ping9 실습 자동 연동
                              </span>
                            )}
                            {step.estimatedHours && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border)] text-[var(--fg-muted)]">
                                <Clock className="w-3 h-3" />약 {step.estimatedHours}시간
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base sm:text-lg font-bold">
                            {step.title}
                          </h3>
                          {step.description && (
                            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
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

                    <div className="mt-4 pt-3.5 border-t border-[var(--border)] space-y-2.5">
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
                          className="rounded-xl border border-[var(--patina)]/35 px-3.5 py-2 text-xs"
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
            </div>
          ) : null}
        </section>

        {/* Education Sites Directory Section */}
        <section
          id="education-sites"
          className="pt-4 border-t border-[var(--border)] space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="text-[11px] font-mono tracking-wider text-[var(--fg-muted)] uppercase">
                CONNECTED LABS · {activeSites.length} SITES
              </div>
              <h2 className="font-display text-xl font-bold mt-0.5">교육 사이트 바로가기</h2>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => setSelectedCategory(cat.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition whitespace-nowrap cursor-pointer ${
                        active
                          ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)] shadow-xs"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full sm:w-56">
                <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="교육 사이트 검색..."
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs focus:outline-none focus:border-[var(--primary)]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredSites.length === 0 ? (
              <div className="col-span-full rounded-3xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center text-xs text-[var(--fg-muted)]">
                조건에 맞는 교육 사이트가 없습니다.
              </div>
            ) : (
              filteredSites.map((site) => {
                const isSSO = site.auth_mode === "supabase_sso";
                return (
                  <article
                    key={site.id}
                    className="group rounded-3xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] hover:shadow-md p-5 flex flex-col justify-between gap-5 transition"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] text-[var(--fg-muted)] border border-[var(--border)]">
                            {CATEGORY_LABELS[site.category]}
                          </span>
                          {site.badge && site.badge.trim().toUpperCase() !== "SSO" && (
                            <span
                              className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                              style={{
                                backgroundColor: "var(--brass-soft)",
                                color: "var(--primary)",
                              }}
                            >
                              {site.badge}
                            </span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded-md border border-[var(--border)] text-xs text-[var(--fg-muted)] shrink-0">
                          {VISIBILITY_LABELS[site.visibility]}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold tracking-tight group-hover:text-[var(--primary)] transition">
                          {site.title}
                        </h3>
                        <p className="text-xs text-[var(--fg-muted)] mt-1.5 leading-relaxed">
                          {site.description || site.url}
                        </p>
                        <div className="mt-2 font-mono text-[11px] text-[var(--fg-muted)] truncate">
                          {site.url.replace(/^https?:\/\//, "")}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3.5 border-t border-[var(--border)] flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs ${
                          isSSO ? "text-[var(--patina)] font-semibold" : "text-[var(--fg-muted)]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isSSO ? "bg-[var(--patina)]" : "bg-[var(--fg-muted)]"
                          }`}
                        />
                        {AUTH_MODE_LABELS[site.auth_mode]}
                      </span>

                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-fg)] group-hover:border-[var(--primary)] text-xs font-semibold transition"
                      >
                        <span>바로 이동</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

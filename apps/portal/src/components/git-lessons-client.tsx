"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  GIT_TIER_C_LESSONS,
  GIT_UNIT_META,
  INITIAL_GIT_METRICS,
  getDeterministicChoiceOrder,
  gradeTierCSubmission,
  loadTierCProgress,
  saveTierCProgress,
  type GitMetrics,
  type GitUnitKey,
  type TierCDecisionChoice,
  type TierCGradeResult,
  type TierCLesson,
  type TierCQuizChoice,
  type TierCStep,
  type TierCStepCode,
} from "@/lib/tier-c-lessons";

const MODE_META: Record<
  TierCLesson["mode"],
  { label: string; desc: string }
> = {
  quiz: {
    label: "기초 퀴즈",
    desc: "핵심 개념을 짧은 객관식 문제로 확인하는 입문 단계입니다.",
  },
  decision: {
    label: "전략 판단",
    desc: "실무 상황에서 최적의 Git 전략을 고르고 4대 지표 변화를 확인합니다.",
  },
  debug: {
    label: "디버그 실습",
    desc: "잘못된 Git 명령이나 충돌 파일을 직접 수정해 자동 채점으로 검증합니다.",
  },
  build: {
    label: "원정 빌드",
    desc: "여러 Git 명령을 올바른 순서대로 작성해 전체 워크플로를 완수합니다.",
  },
};

const METRIC_LABELS: ReadonlyArray<{
  key: keyof GitMetrics;
  label: string;
  desc: string;
}> = [
  {
    key: "stability",
    label: "안정성",
    desc: "운영 브랜치 보호, 안전한 복구(revert/stash), 사고 방지 수준을 나타냅니다.",
  },
  {
    key: "collaboration",
    label: "협업",
    desc: "공유 이력 보존, 충돌 합의 해결, 팀원과의 원활한 원격 동기화 역량입니다.",
  },
  {
    key: "traceability",
    label: "추적성",
    desc: "의미 단위 커밋, 명확한 커밋 메시지, 깔끔한 이력 관리 수준입니다.",
  },
  {
    key: "speed",
    label: "속도",
    desc: "불필요한 재작업 없이 안전하고 빠르게 개발·병합·배포를 진행하는 효율입니다.",
  },
];

const GIT_TERM_GLOSSARY: ReadonlyArray<{
  term: string;
  title: string;
  desc: string;
}> = [
  {
    term: "git restore --staged",
    title: "git restore --staged <파일>",
    desc: "작업 디렉터리의 수정 내용은 유지한 채 스테이징 영역(add)에서만 파일을 내립니다.",
  },
  {
    term: "detached HEAD",
    title: "detached HEAD (분리된 HEAD)",
    desc: "브랜치가 아니라 특정 커밋 해시를 직접 가리키는 상태입니다. 새 브랜치를 만들어야 커밋이 유실되지 않습니다.",
  },
  {
    term: "git pull --rebase",
    title: "git pull --rebase",
    desc: "원격 변경을 가져온 뒤 내 로컬 커밋을 그 위에 깔끔하게 재배치해 불필요한 병합 커밋을 줄입니다.",
  },
  {
    term: "reset --hard",
    title: "git reset --hard",
    desc: "커밋 이력과 작업 디렉터리 변경을 모두 지정 시점으로 강제 되돌립니다. 공유 브랜치에서는 금지됩니다.",
  },
  {
    term: "git diff --staged",
    title: "git diff --staged",
    desc: "현재 스테이징 영역에 올라가 다음 커밋에 포함될 정확한 변경 내용을 미리 확인합니다.",
  },
  {
    term: "git branch -d",
    title: "git branch -d <브랜치>",
    desc: "병합이 완료된 브랜치만 안전하게 삭제합니다. (-D는 병합 여부와 무관하게 강제 삭제)",
  },
  {
    term: "git add -p",
    title: "git add -p (패치 스테이징)",
    desc: "파일 내부의 변경 조각(hunk)을 하나씩 보며 필요한 부분만 골라 스테이징합니다.",
  },
  {
    term: ".gitignore",
    title: ".gitignore",
    desc: ".env, 빌드 산출물 등 Git이 추적하지 않아야 할 파일 패턴을 등록하는 규칙 파일입니다.",
  },
  {
    term: "스테이징 영역",
    title: "스테이징 영역 (Staging Area / Index)",
    desc: "작업 디렉터리에서 다음 커밋에 담을 변경만 선별해 올려두는 임시 접수대입니다.",
  },
  {
    term: "작업 디렉터리",
    title: "작업 디렉터리 (Working Directory)",
    desc: "현재 내 컴퓨터에서 실제로 파일을 편집하고 있는 작업 공간입니다.",
  },
  {
    term: "충돌 마커",
    title: "충돌 마커 (<<<<<<< · ======= · >>>>>>>)",
    desc: "두 브랜치가 같은 줄을 다르게 수정했을 때 Git이 파일에 삽입하는 경계 표시입니다. 해결 후 모두 지워야 합니다.",
  },
  {
    term: "git add",
    title: "git add <파일>",
    desc: "작업 디렉터리의 변경 사항을 다음 커밋 후보로 스테이징 영역에 올립니다.",
  },
  {
    term: "git commit",
    title: "git commit -m \"메시지\"",
    desc: "스테이징 영역에 올라간 변경만 하나의 스냅샷으로 로컬 저장소에 영구 기록합니다.",
  },
  {
    term: "git switch",
    title: "git switch [-c] <브랜치>",
    desc: "다른 브랜치로 이동하거나(-c 옵션으로 새 브랜치를 만들며 이동) 할 때 사용합니다.",
  },
  {
    term: "git stash",
    title: "git stash / pop",
    desc: "커밋하기 이른 진행 중 작업을 임시 서랍에 보관하고, 나중에 pop으로 다시 꺼냅니다.",
  },
  {
    term: "revert",
    title: "git revert <커밋>",
    desc: "기존 커밋을 지우지 않고 반대 변경을 담은 새 커밋을 추가해 공유 브랜치에서도 안전하게 되돌립니다.",
  },
  {
    term: "rebase",
    title: "git rebase",
    desc: "내 브랜치의 커밋들을 대상 브랜치 최신 커밋 위로 재배치해 직선형 이력을 만듭니다. 이미 공유된 커밋에는 주의하세요.",
  },
  {
    term: "merge",
    title: "git merge <브랜치>",
    desc: "다른 브랜치의 이력을 현재 브랜치로 통합합니다. 기존 커밋 해시를 보존합니다.",
  },
  {
    term: "HEAD",
    title: "HEAD 포인터",
    desc: "현재 내가 작업 중인 브랜치 또는 커밋 위치를 가리키는 기준 이정표입니다.",
  },
];

const GIT_TERM_MAP = new Map(
  GIT_TERM_GLOSSARY.map((g) => [g.term.toLowerCase(), g])
);

const GIT_TERM_REGEX = new RegExp(
  `(${GIT_TERM_GLOSSARY.map((g) =>
    g.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  ).join("|")})`,
  "gi"
);

function HoverTooltip({
  title,
  description,
  align = "center",
  children,
}: {
  title: string;
  description: string;
  align?: "left" | "center" | "right";
  children: React.ReactNode;
}) {
  const alignCls =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";
  return (
    <span className="group/tip relative inline-flex items-center">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none invisible absolute top-full z-40 mt-2 w-64 rounded-lg border border-[#d4a35a]/65 bg-[#140f0b]/98 p-2.5 text-left opacity-0 shadow-xl transition duration-150 group-hover/tip:visible group-hover/tip:opacity-100 group-focus-within/tip:visible group-focus-within/tip:opacity-100 ${alignCls}`}
      >
        <span className="block font-mono text-[11px] font-bold text-[#f6dfa8]">
          {title}
        </span>
        <span className="mt-1 block text-[11px] font-normal leading-relaxed text-[#e6d6bc]">
          {description}
        </span>
      </span>
    </span>
  );
}

function GitTermText({ text }: { text: string }) {
  const parts = text.split(GIT_TERM_REGEX);
  return (
    <>
      {parts.map((part, idx) => {
        const entry = GIT_TERM_MAP.get(part.toLowerCase());
        if (!entry) return <span key={idx}>{part}</span>;
        return (
          <HoverTooltip
            key={idx}
            title={entry.title}
            description={entry.desc}
            align="center"
          >
            <span
              tabIndex={0}
              className="cursor-help border-b border-dotted border-[#d4a35a]/80 font-medium text-[#f7e2b2] transition hover:text-[#fff3d4]"
            >
              {part}
            </span>
          </HoverTooltip>
        );
      })}
    </>
  );
}

function clampMetric(v: number): number {
  return Math.max(0, Math.min(100, v));
}

/**
 * Progressive UI Complexity Tiers:
 * - Tier 1 (Focus): dialogue / quiz -> clean single-column canvas, no metric clutter, drawer collapsed
 * - Tier 2 (Strategy): decision -> unlocks 4-metric Git strategy HUD & step breadcrumbs
 * - Tier 3 (Workbench): debug / build -> widens to coding/CLI workbench + live check inspector
 */
function resolveUiTier(
  step: TierCStep | undefined,
  lessonMode: TierCLesson["mode"]
): 1 | 2 | 3 {
  if (step?.type === "debug" || step?.type === "build") return 3;
  if (step?.type === "decision" || lessonMode === "decision") return 2;
  return 1;
}

export function GitLessonsClient({ userEmail }: { userEmail: string }) {
  const [activeLessonId, setActiveLessonId] = useState<string>(
    GIT_TIER_C_LESSONS[0]?.id ?? ""
  );
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [xp, setXp] = useState<number>(0);
  const [metrics, setMetrics] = useState<GitMetrics>({
    ...INITIAL_GIT_METRICS,
  });
  const [hydrated, setHydrated] = useState(false);

  // Progressive disclosure controls
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [expandedUnit, setExpandedUnit] = useState<GitUnitKey>("01_basics");

  // Per-lesson runtime state
  const [stepIdx, setStepIdx] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [selectedQuizChoice, setSelectedQuizChoice] =
    useState<TierCQuizChoice | null>(null);
  const [selectedDecisionChoice, setSelectedDecisionChoice] =
    useState<TierCDecisionChoice | null>(null);
  const [preDecisionSnapshot, setPreDecisionSnapshot] = useState<{
    xp: number;
    metrics: GitMetrics;
  } | null>(null);
  const [codeInput, setCodeInput] = useState("");
  const [gradeResult, setGradeResult] = useState<TierCGradeResult | null>(null);
  const [lessonCompletedView, setLessonCompletedView] = useState(false);

  useEffect(() => {
    const saved = loadTierCProgress();
    setCompletedIds(saved.completedIds);
    setXp(saved.xp);
    setMetrics(saved.metrics);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveTierCProgress({ completedIds, xp, metrics });
  }, [hydrated, completedIds, xp, metrics]);

  const activeLessonIndex = useMemo(
    () =>
      Math.max(
        0,
        GIT_TIER_C_LESSONS.findIndex((l) => l.id === activeLessonId)
      ),
    [activeLessonId]
  );

  const activeLesson =
    GIT_TIER_C_LESSONS[activeLessonIndex] ?? GIT_TIER_C_LESSONS[0];
  const activeStep: TierCStep | undefined = activeLesson?.steps[stepIdx];
  const uiTier = resolveUiTier(activeStep, activeLesson?.mode ?? "quiz");

  const selectLesson = (lessonId: string) => {
    const next = GIT_TIER_C_LESSONS.find((l) => l.id === lessonId);
    if (!next) return;
    setActiveLessonId(lessonId);
    setExpandedUnit(next.unit);
    setDrawerOpen(false);
    setStepIdx(0);
    setHintLevel(0);
    setSelectedQuizChoice(null);
    setSelectedDecisionChoice(null);
    setPreDecisionSnapshot(null);
    setGradeResult(null);
    setLessonCompletedView(false);
    const firstCodeStep = next.steps.find(
      (s): s is TierCStepCode => s.type === "debug" || s.type === "build"
    );
    setCodeInput(firstCodeStep ? firstCodeStep.starterCode : "");
  };

  useEffect(() => {
    if (!activeStep) return;
    if (activeStep.type === "debug" || activeStep.type === "build") {
      setCodeInput((prev) => (prev ? prev : activeStep.starterCode));
    }
  }, [activeStep]);

  const markLessonComplete = (lesson: TierCLesson, bonusXp = 0) => {
    if (!completedIds.includes(lesson.id)) {
      setCompletedIds((prev) => [...prev, lesson.id]);
      setXp((prev) => prev + (bonusXp > 0 ? bonusXp : 100));
    }
    setLessonCompletedView(true);
  };

  const advanceStep = () => {
    if (!activeLesson) return;
    setSelectedQuizChoice(null);
    setSelectedDecisionChoice(null);
    setPreDecisionSnapshot(null);
    setGradeResult(null);

    if (stepIdx < activeLesson.steps.length - 1) {
      const nextStep = activeLesson.steps[stepIdx + 1];
      setStepIdx(stepIdx + 1);
      if (nextStep && (nextStep.type === "debug" || nextStep.type === "build")) {
        setCodeInput(nextStep.starterCode);
      }
    } else {
      markLessonComplete(activeLesson, 100);
    }
  };

  const handleChooseDecision = (choice: TierCDecisionChoice) => {
    setPreDecisionSnapshot({ xp, metrics: { ...metrics } });
    setSelectedDecisionChoice(choice);
    setXp((prev) => prev + (choice.xp || 0));
    setMetrics((prev) => ({
      stability: clampMetric(prev.stability + (choice.delta.stability ?? 0)),
      collaboration: clampMetric(
        prev.collaboration + (choice.delta.collaboration ?? 0)
      ),
      traceability: clampMetric(
        prev.traceability + (choice.delta.traceability ?? 0)
      ),
      speed: clampMetric(prev.speed + (choice.delta.speed ?? 0)),
    }));
  };

  const handleRetryDecision = () => {
    if (preDecisionSnapshot) {
      setXp(preDecisionSnapshot.xp);
      setMetrics(preDecisionSnapshot.metrics);
      setPreDecisionSnapshot(null);
    }
    setSelectedDecisionChoice(null);
  };

  const handleRunGrader = () => {
    if (!activeLesson?.checks?.length) return;
    const result = gradeTierCSubmission(codeInput, activeLesson.checks);
    setGradeResult(result);
    if (result.passed && !completedIds.includes(activeLesson.id)) {
      setCompletedIds((prev) => [...prev, activeLesson.id]);
      setXp((prev) => prev + 150);
    }
  };

  const nextLesson =
    activeLessonIndex < GIT_TIER_C_LESSONS.length - 1
      ? GIT_TIER_C_LESSONS[activeLessonIndex + 1]
      : null;

  const orderedQuizIndices = useMemo(() => {
    if (!activeLesson || !activeStep || activeStep.type !== "quiz") return [];
    return getDeterministicChoiceOrder(
      `${activeLesson.id}:${activeStep.step}`,
      activeStep.choices.length
    );
  }, [activeLesson, activeStep]);

  const orderedDecisionIndices = useMemo(() => {
    if (!activeLesson || !activeStep || activeStep.type !== "decision")
      return [];
    return getDeterministicChoiceOrder(
      `${activeLesson.id}:${activeStep.step}`,
      activeStep.choices.length
    );
  }, [activeLesson, activeStep]);

  const stageMaxWidth = uiTier === 3 ? "max-w-4xl" : "max-w-2xl";
  const progressPct = Math.round(
    (completedIds.length / GIT_TIER_C_LESSONS.length) * 100
  );

  return (
    <div className="min-h-screen bg-[#14100c] text-[#f3ead8]">
      {/* Slim Minimal Header — expands progressively by UI tier */}
      <header className="sticky top-0 z-20 border-b border-[#d4a35a]/25 bg-[#19130e]/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Link
              href="/git"
              className="rounded-lg border border-[#d4a35a]/30 bg-[#231b13] px-2.5 py-1 text-xs font-medium text-[#e5d5b7] transition hover:border-[#f4d084]"
            >
              ← 북극 Git
            </Link>
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="rounded-lg border border-[#d4a35a]/40 bg-[#271e15] px-2.5 py-1 text-xs font-semibold text-[#f4d084] transition hover:border-[#f4d084]"
            >
              {drawerOpen
                ? "목록 닫기"
                : `레슨 목록 (${activeLessonIndex + 1}/${GIT_TIER_C_LESSONS.length})`}
            </button>
          </div>

          {/* Slim progress bar (always light) */}
          <div className="hidden flex-1 items-center gap-2.5 px-4 sm:flex">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#2a2118]">
              <div
                className="h-full rounded-full bg-[#d4a35a] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-[#bfa989]">
              {completedIds.length}/{GIT_TIER_C_LESSONS.length}
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/north-pole/workbench"
              className="rounded-lg border border-[#48b0a2]/55 bg-[#122628] px-2.5 py-1 text-xs font-semibold text-[#84ece0] transition hover:border-[#84ece0] hover:bg-[#193538]"
              title="실시간 Git 4영역·DAG 응답식 워크벤치로 이동"
            >
              응답식 워크벤치 ▸
            </Link>
            {uiTier >= 2 && (
              <span className="rounded-md border border-[#d4a35a]/30 bg-[#221a13] px-2 py-0.5 font-mono text-[11px] text-[#f4d084]">
                {xp} XP
              </span>
            )}
            <HoverTooltip
              title={MODE_META[activeLesson.mode].label}
              description={MODE_META[activeLesson.mode].desc}
              align="right"
            >
              <span
                tabIndex={0}
                className="hidden cursor-help border-b border-dotted border-[#d4a35a]/50 text-[11px] text-[#b9a789] md:inline"
              >
                {MODE_META[activeLesson.mode].label}
              </span>
            </HoverTooltip>
          </div>
        </div>

        {/* Tier 2+ Unlock: 4-Metric Strategy Bar (hidden during simple Tier 1 quiz/dialogue) */}
        {uiTier >= 2 && (
          <div className="border-t border-[#d4a35a]/15 bg-[#15100c]">
            <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-[11px]">
              <span className="text-[#b8a586]">
                {uiTier === 3
                  ? "실전 워크벤치 모드 · 명령/파일 직접 검증"
                  : "전략 판단 모드 · 선택이 4대 지표에 반영됩니다"}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {METRIC_LABELS.map((m) => (
                  <HoverTooltip
                    key={m.key}
                    title={`Git ${m.label} 지표 (${metrics[m.key]}/100)`}
                    description={m.desc}
                    align="right"
                  >
                    <span
                      tabIndex={0}
                      className="cursor-help rounded border border-[#d4a35a]/25 bg-[#201811] px-2 py-0.5 transition hover:border-[#f4d084]/70"
                    >
                      <span className="text-[#ad9b7e]">{m.label} </span>
                      <strong className="font-mono text-[#f4d084]">
                        {metrics[m.key]}
                      </strong>
                    </span>
                  </HoverTooltip>
                ))}
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Collapsible Curriculum Drawer (only shown on demand, accordion per unit) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-30 flex bg-black/60 backdrop-blur-[2px]">
          <aside className="flex h-full w-full max-w-xs flex-col border-r border-[#d4a35a]/35 bg-[#19130e] p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <div className="text-sm font-bold text-[#f6dfa8]">
                  북극 Git 17레슨
                </div>
                <div className="text-[11px] text-[#a9987c]">
                  완료 {completedIds.length} / {GIT_TIER_C_LESSONS.length}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-md border border-[#d4a35a]/35 px-2 py-1 text-xs text-[#dfd0b3] hover:border-[#f4d084]"
              >
                닫기
              </button>
            </div>

            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
              {GIT_UNIT_META.map((unit) => {
                const unitLessons = GIT_TIER_C_LESSONS.filter(
                  (l) => l.unit === unit.key
                );
                const unitDone = unitLessons.filter((l) =>
                  completedIds.includes(l.id)
                ).length;
                const isOpen = expandedUnit === unit.key;
                return (
                  <div
                    key={unit.key}
                    className="rounded-lg border border-[#d4a35a]/20 bg-[#211912]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUnit(isOpen ? activeLesson.unit : unit.key)
                      }
                      className="flex w-full items-center justify-between px-3 py-2 text-left"
                    >
                      <span className="text-xs font-bold text-[#f3d9a4]">
                        {unit.title}
                      </span>
                      <span className="font-mono text-[10px] text-[#c7b493]">
                        {unitDone}/{unitLessons.length} {isOpen ? "▾" : "▸"}
                      </span>
                    </button>
                    {isOpen && (
                      <div className="space-y-1 border-t border-[#d4a35a]/15 p-2">
                        {unitLessons.map((lesson) => {
                          const isActive = lesson.id === activeLesson.id;
                          const isDone = completedIds.includes(lesson.id);
                          return (
                            <button
                              key={lesson.id}
                              type="button"
                              onClick={() => selectLesson(lesson.id)}
                              className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                                isActive
                                  ? "bg-[#35271a] font-bold text-[#fff4de]"
                                  : "text-[#d9cab0] hover:bg-[#2a2016]"
                              }`}
                            >
                              <span className="truncate">
                                {lesson.order}. {lesson.title}
                              </span>
                              <span
                                className={`shrink-0 font-mono text-[10px] ${
                                  isDone
                                    ? "text-[#8fe6d4]"
                                    : "text-[#8e7f68]"
                                }`}
                              >
                                {isDone ? "✓" : MODE_META[lesson.mode].label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
          <button
            type="button"
            aria-label="목록 닫기"
            className="flex-1"
            onClick={() => setDrawerOpen(false)}
          />
        </div>
      )}

      {/* Centered Focused Stage (widens naturally only on Tier 3 Debug/Build) */}
      <main
        className={`mx-auto ${stageMaxWidth} px-4 py-8 transition-all duration-300`}
      >
        {activeLesson && (
          <div className="space-y-5">
            {/* Compact Lesson Title + Step Dots */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs text-[#b8a586]">
                <HoverTooltip
                  title={`Lesson ${activeLessonIndex + 1} · ${MODE_META[activeLesson.mode].label}`}
                  description={`${activeLesson.summary} (${MODE_META[activeLesson.mode].desc})`}
                  align="left"
                >
                  <span
                    tabIndex={0}
                    className="cursor-help border-b border-dotted border-[#d4a35a]/55"
                  >
                    Lesson {activeLessonIndex + 1} ·{" "}
                    {MODE_META[activeLesson.mode].label}
                  </span>
                </HoverTooltip>
                <div className="flex items-center gap-1.5">
                  {activeLesson.steps.map((s, idx) => (
                    <HoverTooltip
                      key={s.step}
                      title={`Step ${s.step} · ${s.short}`}
                      description={
                        idx < stepIdx || lessonCompletedView
                          ? "완료한 단계입니다."
                          : idx === stepIdx
                            ? "현재 진행 중인 단계입니다."
                            : "다음으로 진행할 단계입니다."
                      }
                      align="right"
                    >
                      <span
                        tabIndex={0}
                        className={`block h-2 cursor-help rounded-full transition-all ${
                          !lessonCompletedView && idx === stepIdx
                            ? "w-6 bg-[#f4d084]"
                            : idx < stepIdx || lessonCompletedView
                              ? "w-2 bg-[#57a998]"
                              : "w-2 bg-[#382d22]"
                        }`}
                      />
                    </HoverTooltip>
                  ))}
                </div>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-[#faeccb]">
                {activeLesson.title}
              </h1>
            </div>

            {/* Completion Screen */}
            {lessonCompletedView ? (
              <div className="space-y-5 rounded-2xl border border-[#57a998]/50 bg-[#172420] p-6">
                <div className="text-xs font-bold uppercase tracking-wider text-[#8fe6d4]">
                  완료
                </div>
                <p className="text-sm leading-relaxed text-[#f2e8d5]">
                  {activeLesson.codex.keyTakeaway}
                </p>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => selectLesson(activeLesson.id)}
                    className="rounded-lg border border-[#d4a35a]/35 bg-[#231b13] px-3.5 py-2 text-xs font-medium text-[#e5d5b7] hover:border-[#f4d084]"
                  >
                    ↺ 다시 풀기
                  </button>
                  {nextLesson && (
                    <button
                      type="button"
                      onClick={() => selectLesson(nextLesson.id)}
                      className="rounded-lg border border-[#f4d084] bg-[#c99546] px-5 py-2.5 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                    >
                      다음 레슨: {nextLesson.title} ▸
                    </button>
                  )}
                </div>
              </div>
            ) : (
              activeStep && (
                <section className="space-y-5 rounded-2xl border border-[#d4a35a]/30 bg-[#1d1610] p-6 shadow-lg">
                  {/* Dialogue (Tier 1: super clean) */}
                  {activeStep.type === "dialogue" && (
                    <div className="space-y-5">
                      <div className="text-xs font-semibold text-[#d4a35a]">
                        북극 보관관
                      </div>
                      <p className="text-base leading-relaxed text-[#f6ecd9]">
                        <GitTermText text={activeStep.text} />
                      </p>
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={advanceStep}
                          className="rounded-lg border border-[#f4d084] bg-[#c99546] px-5 py-2.5 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                        >
                          계속 ▸
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quiz (Tier 1: clean single-question focus) */}
                  {activeStep.type === "quiz" && (
                    <div className="space-y-4">
                      <p className="text-base font-medium leading-relaxed text-[#f8efde]">
                        <GitTermText text={activeStep.prompt} />
                      </p>
                      <div className="space-y-2.5">
                        {orderedQuizIndices.map((origIdx, displayIdx) => {
                          const choice = activeStep.choices[origIdx];
                          const isPicked = selectedQuizChoice === choice;
                          return (
                            <button
                              key={origIdx}
                              type="button"
                              onClick={() => setSelectedQuizChoice(choice)}
                              className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                                isPicked
                                  ? choice.correct
                                    ? "border-[#57a998] bg-[#192c27] text-[#e6faf5]"
                                    : "border-[#d96b59] bg-[#2e1a16] text-[#ffd7cf]"
                                  : "border-[#d4a35a]/25 bg-[#16110c] text-[#eadbc0] hover:border-[#f4d084]/70 hover:bg-[#271e15]"
                              }`}
                            >
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2a2016] font-mono text-xs font-bold text-[#f4d084]">
                                {displayIdx + 1}
                              </span>
                              <span className="leading-snug">
                                {choice.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {selectedQuizChoice && (
                        <div
                          className={`space-y-3 rounded-xl border p-4 text-xs ${
                            selectedQuizChoice.correct
                              ? "border-[#57a998]/55 bg-[#172823] text-[#d9f7ef]"
                              : "border-[#d96b59]/55 bg-[#2a1814] text-[#ffd7cf]"
                          }`}
                        >
                          <p className="text-sm leading-relaxed">
                            {selectedQuizChoice.response}
                          </p>
                          <div className="flex justify-end gap-2">
                            {!selectedQuizChoice.correct ? (
                              <button
                                type="button"
                                onClick={() => setSelectedQuizChoice(null)}
                                className="rounded-lg border border-[#d4a35a]/45 bg-[#2a2016] px-3.5 py-1.5 font-semibold text-[#f4d084]"
                              >
                                ↺ 다시 고르기
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={advanceStep}
                                className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-2 font-bold text-[#1a130c]"
                              >
                                다음 ▸
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Decision (Tier 2: unlocks 4-metric strategy HUD + spoiler-free choices) */}
                  {activeStep.type === "decision" && (
                    <div className="space-y-4">
                      <p className="text-base font-medium leading-relaxed text-[#f8efde]">
                        <GitTermText text={activeStep.prompt} />
                      </p>

                      {!selectedDecisionChoice ? (
                        <div className="space-y-2.5">
                          {orderedDecisionIndices.map((origIdx, displayIdx) => {
                            const choice = activeStep.choices[origIdx];
                            return (
                              <button
                                key={origIdx}
                                type="button"
                                onClick={() => handleChooseDecision(choice)}
                                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#d4a35a]/25 bg-[#16110c] px-4 py-3 text-left text-sm text-[#eadbc0] transition hover:border-[#f4d084]/75 hover:bg-[#271e15]"
                              >
                                <span className="flex items-center gap-3">
                                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#2a2016] font-mono text-xs font-bold text-[#f4d084]">
                                    {displayIdx + 1}
                                  </span>
                                  <span className="leading-snug">
                                    {choice.label}
                                  </span>
                                </span>
                                <span className="shrink-0 rounded border border-[#d4a35a]/25 bg-[#241c14] px-2 py-0.5 font-mono text-[10px] text-[#cbb898]">
                                  안 {String.fromCharCode(65 + displayIdx)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-3 rounded-xl border border-[#d4a35a]/40 bg-[#16110c] p-4 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded px-2 py-0.5 font-bold ${
                                selectedDecisionChoice.quality === "best"
                                  ? "bg-[#1d3a33] text-[#8fe6d4]"
                                  : selectedDecisionChoice.quality === "partial"
                                    ? "bg-[#3a2d18] text-[#f4d084]"
                                    : "bg-[#3b1d18] text-[#ffb6a8]"
                              }`}
                            >
                              {selectedDecisionChoice.quality === "best"
                                ? "최적의 수"
                                : selectedDecisionChoice.quality === "partial"
                                  ? "부분 타협"
                                  : "위험한 선택"}
                            </span>
                            <span className="rounded bg-[#271f16] px-2 py-0.5 text-[#f0dec0]">
                              {selectedDecisionChoice.tag}
                            </span>
                            {METRIC_LABELS.map((m) => {
                              const d =
                                selectedDecisionChoice.delta[m.key] ?? 0;
                              if (!d) return null;
                              return (
                                <span
                                  key={m.key}
                                  className={`rounded px-2 py-0.5 font-mono ${
                                    d > 0
                                      ? "bg-[#1a312b] text-[#8fe6d4]"
                                      : "bg-[#361c17] text-[#ffb6a8]"
                                  }`}
                                >
                                  {m.label} {d > 0 ? `+${d}` : d}
                                </span>
                              );
                            })}
                          </div>
                          <p className="text-sm leading-relaxed text-[#f2e6cf]">
                            {selectedDecisionChoice.response}
                          </p>
                          <div className="flex justify-end gap-2">
                            {selectedDecisionChoice.quality !== "best" && (
                              <button
                                type="button"
                                onClick={handleRetryDecision}
                                className="rounded-lg border border-[#d4a35a]/55 bg-[#2a2016] px-3.5 py-1.5 font-semibold text-[#f4d084]"
                              >
                                ↺ 다시 판단하기
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={advanceStep}
                              className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-2 font-bold text-[#1a130c]"
                            >
                              다음 ▸
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Debug / Build (Tier 3: expands into full coding/CLI workbench) */}
                  {(activeStep.type === "debug" ||
                    activeStep.type === "build") && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#f4d084]">
                          {activeStep.short}
                        </span>
                        <span className="rounded border border-[#d4a35a]/30 bg-[#15100c] px-2 py-0.5 font-mono text-[11px] text-[#cbb898]">
                          {activeStep.inputKind === "file"
                            ? activeStep.fileName ?? "파일 편집"
                            : "Git CLI"}
                        </span>
                      </div>

                      <p className="text-sm leading-relaxed text-[#f5ebd8]">
                        <GitTermText text={activeStep.text} />
                      </p>

                      {activeStep.callout && (
                        <div
                          className={`rounded-lg border px-3 py-2 text-xs ${
                            activeStep.callout.kind === "warn" ||
                            activeStep.callout.kind === "danger"
                              ? "border-[#d96b59]/45 bg-[#2a1814] text-[#ffd4cb]"
                              : "border-[#d4a35a]/30 bg-[#17120d] text-[#dfd0b3]"
                          }`}
                        >
                          {activeStep.callout.text}
                        </div>
                      )}

                      <textarea
                        value={codeInput}
                        onChange={(e) => setCodeInput(e.target.value)}
                        rows={8}
                        spellCheck={false}
                        className="w-full rounded-xl border border-[#d4a35a]/40 bg-[#110d09] p-3.5 font-mono text-xs leading-relaxed text-[#f5ebd8] outline-none focus:border-[#f4d084]"
                        placeholder={
                          activeStep.inputKind === "file"
                            ? "파일 내용을 수정하세요..."
                            : "Git 명령을 한 줄씩 입력하세요..."
                        }
                      />

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCodeInput(activeStep.starterCode);
                            setGradeResult(null);
                          }}
                          className="rounded-lg border border-[#d4a35a]/30 bg-[#251d15] px-3 py-1.5 text-xs text-[#d8c7a9] hover:border-[#d4a35a]"
                        >
                          초기화
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleRunGrader}
                            className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-2 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                          >
                            채점 실행
                          </button>
                          {gradeResult?.passed && (
                            <button
                              type="button"
                              onClick={advanceStep}
                              className="rounded-lg border border-[#57a998] bg-[#21453c] px-4 py-2 text-xs font-bold text-[#d9f7ef]"
                            >
                              완료 ▸
                            </button>
                          )}
                        </div>
                      </div>

                      {gradeResult && (
                        <div
                          className={`space-y-2 rounded-xl border p-3.5 text-xs ${
                            gradeResult.passed
                              ? "border-[#57a998]/55 bg-[#162722]"
                              : "border-[#d96b59]/50 bg-[#2a1713]"
                          }`}
                        >
                          <div className="font-bold">
                            {gradeResult.passed
                              ? "모든 검증 통과!"
                              : `${gradeResult.passedCount}/${gradeResult.totalCount} 통과 — 아래 항목을 확인하세요`}
                          </div>
                          <ul className="space-y-1">
                            {gradeResult.outcomes.map((o) => (
                              <li
                                key={o.index}
                                className={`flex items-start gap-2 ${
                                  o.passed
                                    ? "text-[#a9e8da]"
                                    : "text-[#ffd2c9]"
                                }`}
                              >
                                <span className="font-mono font-bold">
                                  {o.passed ? "✓" : "✕"}
                                </span>
                                <span>{o.message}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Subtle On-Demand Progressive Hint Trigger (unobtrusive at bottom) */}
                  <div className="border-t border-[#d4a35a]/15 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        setHintLevel((prev) =>
                          prev < activeLesson.hints.length ? prev + 1 : 0
                        )
                      }
                      className="text-xs text-[#b8a586] underline-offset-4 hover:text-[#f4d084] hover:underline"
                    >
                      {hintLevel === 0
                        ? "막히셨나요? 1단계 힌트 보기"
                        : hintLevel < activeLesson.hints.length
                          ? `다음 힌트 더 보기 (${hintLevel}/${activeLesson.hints.length})`
                          : "힌트 접기"}
                    </button>
                    {hintLevel > 0 && (
                      <div className="mt-2 space-y-1 rounded-lg bg-[#16110c] p-3 text-xs text-[#e6d5b8]">
                        {activeLesson.hints.slice(0, hintLevel).map((h, i) => (
                          <p key={i} className="leading-relaxed">
                            {h}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )
            )}
          </div>
        )}
      </main>
    </div>
  );
}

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

const MODE_LABELS: Record<TierCLesson["mode"], string> = {
  quiz: "기초 퀴즈",
  decision: "전략 판단",
  debug: "디버그 실습",
  build: "원정 빌드",
};

const METRIC_LABELS: ReadonlyArray<{ key: keyof GitMetrics; label: string }> = [
  { key: "stability", label: "안정성" },
  { key: "collaboration", label: "협업" },
  { key: "traceability", label: "추적성" },
  { key: "speed", label: "속도" },
];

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
            {uiTier >= 2 && (
              <span className="rounded-md border border-[#d4a35a]/30 bg-[#221a13] px-2 py-0.5 font-mono text-[11px] text-[#f4d084]">
                {xp} XP
              </span>
            )}
            <span
              className="hidden text-[11px] text-[#9f8f75] md:inline"
              title={userEmail}
            >
              {MODE_LABELS[activeLesson.mode]}
            </span>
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
                  <span
                    key={m.key}
                    className="rounded border border-[#d4a35a]/25 bg-[#201811] px-2 py-0.5"
                  >
                    <span className="text-[#ad9b7e]">{m.label} </span>
                    <strong className="font-mono text-[#f4d084]">
                      {metrics[m.key]}
                    </strong>
                  </span>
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
                                {isDone ? "✓" : MODE_LABELS[lesson.mode]}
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
                <span>
                  Lesson {activeLessonIndex + 1} ·{" "}
                  {MODE_LABELS[activeLesson.mode]}
                </span>
                <div className="flex items-center gap-1.5">
                  {activeLesson.steps.map((s, idx) => (
                    <span
                      key={s.step}
                      className={`h-2 rounded-full transition-all ${
                        !lessonCompletedView && idx === stepIdx
                          ? "w-6 bg-[#f4d084]"
                          : idx < stepIdx || lessonCompletedView
                            ? "w-2 bg-[#57a998]"
                            : "w-2 bg-[#382d22]"
                      }`}
                    />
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
                        {activeStep.text}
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
                        {activeStep.prompt}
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
                        {activeStep.prompt}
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
                        {activeStep.text}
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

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
  type TierCDecisionChoice,
  type TierCGradeResult,
  type TierCLesson,
  type TierCQuizChoice,
  type TierCStep,
  type TierCStepCode,
} from "@/lib/tier-c-lessons";

const MODE_LABELS: Record<TierCLesson["mode"], string> = {
  quiz: "퀴즈",
  decision: "의사결정",
  debug: "디버그 실습",
  build: "원정 빌드",
};

const LEVEL_LABELS: Record<TierCLesson["level"], string> = {
  beginner: "입문",
  intermediate: "중급",
  advanced: "심화",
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

export function GitLessonsClient({ userEmail }: { userEmail: string }) {
  const [activeLessonId, setActiveLessonId] = useState<string>(
    GIT_TIER_C_LESSONS[0]?.id ?? ""
  );
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [xp, setXp] = useState<number>(0);
  const [metrics, setMetrics] = useState<GitMetrics>({ ...INITIAL_GIT_METRICS });
  const [hydrated, setHydrated] = useState(false);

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

  const activeLesson = useMemo(
    () =>
      GIT_TIER_C_LESSONS.find((l) => l.id === activeLessonId) ??
      GIT_TIER_C_LESSONS[0],
    [activeLessonId]
  );

  const activeStep: TierCStep | undefined = activeLesson?.steps[stepIdx];

  const selectLesson = (lessonId: string) => {
    const next = GIT_TIER_C_LESSONS.find((l) => l.id === lessonId);
    if (!next) return;
    setActiveLessonId(lessonId);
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

  const handleChooseQuiz = (choice: TierCQuizChoice) => {
    setSelectedQuizChoice(choice);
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
    if (result.passed) {
      if (!completedIds.includes(activeLesson.id)) {
        setCompletedIds((prev) => [...prev, activeLesson.id]);
        setXp((prev) => prev + 150);
      }
    }
  };

  const nextLesson = useMemo(() => {
    const idx = GIT_TIER_C_LESSONS.findIndex((l) => l.id === activeLesson?.id);
    if (idx === -1 || idx >= GIT_TIER_C_LESSONS.length - 1) return null;
    return GIT_TIER_C_LESSONS[idx + 1];
  }, [activeLesson]);

  const progressPct = Math.round(
    (completedIds.length / GIT_TIER_C_LESSONS.length) * 100
  );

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

  return (
    <div className="min-h-screen bg-[#14100c] text-[#f3ead8]">
      {/* Top Antique Brass Header */}
      <header className="sticky top-0 z-20 border-b border-[#d4a35a]/30 bg-[#1a140e]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/north-pole"
              className="rounded-lg border border-[#d4a35a]/40 bg-[#261d15] px-3 py-1.5 text-xs font-semibold text-[#f4d084] transition hover:border-[#f4d084]"
            >
              ← 북극 시뮬레이터
            </Link>
            <Link
              href="/git"
              className="rounded-lg border border-[#d4a35a]/25 bg-[#201811] px-3 py-1.5 text-xs font-medium text-[#d8c7a9] transition hover:border-[#d4a35a]/60"
            >
              Git SLG 아카데미
            </Link>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-[#f6dfa8] sm:text-base">
                북극 Git 보관소 · Tier C 인터랙티브 레슨 (17문항)
              </h1>
              <p className="text-[11px] text-[#b9a88c]">
                {userEmail} · 완료 {completedIds.length}/
                {GIT_TIER_C_LESSONS.length} ({progressPct}%) · 누적 명성 {xp} XP
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {METRIC_LABELS.map((m) => (
              <div
                key={m.key}
                className="flex items-center gap-1.5 rounded-md border border-[#d4a35a]/25 bg-[#221a13] px-2.5 py-1 text-xs"
              >
                <span className="text-[#b9a88c]">{m.label}</span>
                <span className="font-mono font-bold text-[#f4d084]">
                  {metrics[m.key]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </header>

      {/* Main 2-Column Workspace */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-5 lg:grid-cols-[310px_minmax(0,1fr)]">
        {/* Left Sidebar: 5 Units / 17 Lessons */}
        <aside className="flex flex-col gap-3 rounded-xl border border-[#d4a35a]/30 bg-[#1b150f] p-3.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#f4d084]">
                북극 서고 커리큘럼
              </span>
              <span className="font-mono text-[#c5b394]">
                {completedIds.length} / {GIT_TIER_C_LESSONS.length}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#2a2118]">
              <div
                className="h-full rounded-full bg-[#d4a35a] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 overflow-y-auto pr-0.5 lg:max-h-[calc(100vh-170px)]">
            {GIT_UNIT_META.map((unit) => {
              const unitLessons = GIT_TIER_C_LESSONS.filter(
                (l) => l.unit === unit.key
              );
              const unitDone = unitLessons.filter((l) =>
                completedIds.includes(l.id)
              ).length;
              return (
                <div
                  key={unit.key}
                  className="rounded-lg border border-[#d4a35a]/20 bg-[#221a13] p-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[#f3d9a4]">
                        {unit.title}
                      </div>
                      <div className="text-[10.5px] text-[#a7977c]">
                        {unit.subtitle}
                      </div>
                    </div>
                    <span className="rounded bg-[#17120d] px-1.5 py-0.5 font-mono text-[10px] text-[#d4a35a]">
                      {unitDone}/{unitLessons.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    {unitLessons.map((lesson) => {
                      const isActive = lesson.id === activeLesson?.id;
                      const isDone = completedIds.includes(lesson.id);
                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => selectLesson(lesson.id)}
                          className={`flex items-start justify-between gap-2 rounded-md border px-2.5 py-2 text-left text-xs transition ${
                            isActive
                              ? "border-[#f4d084] bg-[#33261a] text-[#fff4de]"
                              : "border-transparent bg-[#1a140e] text-[#d9cab0] hover:border-[#d4a35a]/40 hover:bg-[#271e15]"
                          }`}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">
                              {lesson.order}. {lesson.title}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-[10px] text-[#a9987c]">
                              <span>{MODE_LABELS[lesson.mode]}</span>
                              <span>·</span>
                              <span>{LEVEL_LABELS[lesson.level]}</span>
                              <span>·</span>
                              <span>{lesson.minutes}분</span>
                            </span>
                          </span>
                          <span
                            className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                              isDone
                                ? "bg-[#1f3b34] text-[#8fe6d4]"
                                : "bg-[#2a2118] text-[#9b8c74]"
                            }`}
                          >
                            {isDone ? "완료" : "대기"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Interactive Stage */}
        {activeLesson && (
          <section className="flex flex-col gap-4 rounded-xl border border-[#d4a35a]/35 bg-[#1b150f] p-5">
            {/* Lesson Header & Goals */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#d4a35a]/20 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded border border-[#d4a35a]/50 bg-[#2b2116] px-2 py-0.5 font-semibold text-[#f4d084]">
                    {MODE_LABELS[activeLesson.mode]}
                  </span>
                  <span className="rounded border border-[#d4a35a]/25 bg-[#221a13] px-2 py-0.5 text-[#cbb99b]">
                    {LEVEL_LABELS[activeLesson.level]} · 약 {activeLesson.minutes}분
                  </span>
                  {activeLesson.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-[#261e16] px-2 py-0.5 text-[#b5a385]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <h2 className="text-lg font-bold text-[#faeccb]">
                  {activeLesson.title}
                </h2>
                <p className="text-xs leading-relaxed text-[#cbbba0]">
                  {activeLesson.summary}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setHintLevel((prev) =>
                      prev < activeLesson.hints.length ? prev + 1 : 0
                    )
                  }
                  className="rounded-lg border border-[#d4a35a]/45 bg-[#292017] px-3 py-1.5 text-xs font-semibold text-[#f4d084] transition hover:bg-[#35291d]"
                >
                  {hintLevel === 0
                    ? "힌트 보기 (1/3)"
                    : hintLevel < activeLesson.hints.length
                      ? `다음 힌트 (${hintLevel + 1}/${activeLesson.hints.length})`
                      : "힌트 접기"}
                </button>
              </div>
            </div>

            {/* Stepper + Goals */}
            <div className="flex flex-wrap items-center gap-2">
              {activeLesson.steps.map((s, idx) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => {
                    setStepIdx(idx);
                    setLessonCompletedView(false);
                    setSelectedQuizChoice(null);
                    setSelectedDecisionChoice(null);
                    setGradeResult(null);
                    if (s.type === "debug" || s.type === "build") {
                      setCodeInput(s.starterCode);
                    }
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition ${
                    !lessonCompletedView && idx === stepIdx
                      ? "border-[#f4d084] bg-[#33261a] text-[#fff4de]"
                      : "border-[#d4a35a]/20 bg-[#221a13] text-[#b8a78b] hover:border-[#d4a35a]/50"
                  }`}
                >
                  Step {s.step}. {s.short}
                </button>
              ))}
            </div>

            {/* Progressive 3-Stage Hints */}
            {hintLevel > 0 && (
              <div className="space-y-1.5 rounded-lg border border-[#d4a35a]/40 bg-[#241c13] p-3.5 text-xs text-[#f0dec0]">
                <div className="font-bold text-[#f4d084]">
                  북극 보관관의 단계별 힌트 ({hintLevel}/
                  {activeLesson.hints.length})
                </div>
                {activeLesson.hints.slice(0, hintLevel).map((h, i) => (
                  <p key={i} className="leading-relaxed text-[#e6d5b8]">
                    {h}
                  </p>
                ))}
              </div>
            )}

            {/* Completion View */}
            {lessonCompletedView ? (
              <div className="space-y-4 rounded-xl border border-[#57a998]/55 bg-[#16231f] p-5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#8fe6d4]">
                  Lesson Cleared
                </div>
                <h3 className="text-base font-bold text-[#f7eedc]">
                  「{activeLesson.title}」 완료!
                </h3>
                <div className="rounded-lg border border-[#d4a35a]/30 bg-[#1c1610] p-3.5">
                  <div className="mb-1 text-[11px] font-bold text-[#f4d084]">
                    핵심 도감 요약 (Codex Takeaway)
                  </div>
                  <p className="text-xs leading-relaxed text-[#ede0c8]">
                    {activeLesson.codex.keyTakeaway}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => selectLesson(activeLesson.id)}
                    className="rounded-lg border border-[#d4a35a]/40 bg-[#271e15] px-3.5 py-2 text-xs font-semibold text-[#e9d8ba] hover:border-[#f4d084]"
                  >
                    ↺ 처음부터 다시 풀기
                  </button>
                  {nextLesson && (
                    <button
                      type="button"
                      onClick={() => selectLesson(nextLesson.id)}
                      className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-2 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                    >
                      다음 레슨: {nextLesson.title} ▸
                    </button>
                  )}
                </div>
              </div>
            ) : (
              activeStep && (
                <div className="space-y-4 rounded-xl border border-[#d4a35a]/25 bg-[#221a13] p-5">
                  {/* Dialogue Step */}
                  {activeStep.type === "dialogue" && (
                    <div className="space-y-4">
                      <div className="text-xs font-bold text-[#f4d084]">
                        북극 보관관 · {activeStep.short}
                      </div>
                      <p className="text-sm leading-relaxed text-[#f5ebd8]">
                        {activeStep.text}
                      </p>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={advanceStep}
                          className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-2 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                        >
                          계속 ▸
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Quiz Step */}
                  {activeStep.type === "quiz" && (
                    <div className="space-y-4">
                      <div className="text-xs font-bold text-[#f4d084]">
                        개념 퀴즈 · {activeStep.short}
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-[#f7eedc]">
                        {activeStep.prompt}
                      </p>
                      <div className="space-y-2">
                        {orderedQuizIndices.map((origIdx, displayIdx) => {
                          const choice = activeStep.choices[origIdx];
                          const isPicked = selectedQuizChoice === choice;
                          return (
                            <button
                              key={origIdx}
                              type="button"
                              onClick={() => handleChooseQuiz(choice)}
                              className={`flex w-full items-center gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs transition ${
                                isPicked
                                  ? choice.correct
                                    ? "border-[#57a998] bg-[#192c27] text-[#e6faf5]"
                                    : "border-[#d96b59] bg-[#2e1a16] text-[#ffd7cf]"
                                  : "border-[#d4a35a]/25 bg-[#18120d] text-[#eadbc0] hover:border-[#f4d084]/70 hover:bg-[#2b2117]"
                              }`}
                            >
                              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#2a2016] font-mono text-[11px] font-bold text-[#f4d084]">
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
                          className={`space-y-3 rounded-lg border p-3.5 text-xs ${
                            selectedQuizChoice.correct
                              ? "border-[#57a998]/60 bg-[#172823] text-[#d9f7ef]"
                              : "border-[#d96b59]/60 bg-[#2a1814] text-[#ffd7cf]"
                          }`}
                        >
                          <div className="font-bold">
                            {selectedQuizChoice.correct
                              ? "정답입니다"
                              : "다시 생각해 보세요"}
                          </div>
                          <p className="leading-relaxed">
                            {selectedQuizChoice.response}
                          </p>
                          <div className="flex justify-end gap-2">
                            {!selectedQuizChoice.correct && (
                              <button
                                type="button"
                                onClick={() => setSelectedQuizChoice(null)}
                                className="rounded-md border border-[#d4a35a]/45 bg-[#2a2016] px-3 py-1.5 font-semibold text-[#f4d084]"
                              >
                                ↺ 다시 고르기
                              </button>
                            )}
                            {selectedQuizChoice.correct && (
                              <button
                                type="button"
                                onClick={advanceStep}
                                className="rounded-md border border-[#f4d084] bg-[#c99546] px-4 py-1.5 font-bold text-[#1a130c]"
                              >
                                다음 단계 ▸
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Decision Step (Spoiler-Free + Shuffled + Retry on Non-Best) */}
                  {activeStep.type === "decision" && (
                    <div className="space-y-4">
                      <div className="text-xs font-bold text-[#f4d084]">
                        전략 의사결정 · {activeStep.short}
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-[#f7eedc]">
                        {activeStep.prompt}
                      </p>

                      {!selectedDecisionChoice ? (
                        <div className="space-y-2">
                          {orderedDecisionIndices.map((origIdx, displayIdx) => {
                            const choice = activeStep.choices[origIdx];
                            return (
                              <button
                                key={origIdx}
                                type="button"
                                onClick={() => handleChooseDecision(choice)}
                                className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#d4a35a]/25 bg-[#18120d] px-3.5 py-3 text-left text-xs text-[#eadbc0] transition hover:border-[#f4d084]/75 hover:bg-[#2b2117]"
                              >
                                <span className="flex items-center gap-3">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-[#2a2016] font-mono text-[11px] font-bold text-[#f4d084]">
                                    {displayIdx + 1}
                                  </span>
                                  <span className="leading-snug">
                                    {choice.label}
                                  </span>
                                </span>
                                <span className="shrink-0 rounded border border-[#d4a35a]/30 bg-[#251d15] px-2 py-0.5 font-mono text-[10px] text-[#cbb898]">
                                  전략안 {String.fromCharCode(65 + displayIdx)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="space-y-3 rounded-lg border border-[#d4a35a]/45 bg-[#19130e] p-4 text-xs">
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
                            <span className="rounded border border-[#d4a35a]/30 bg-[#271f16] px-2 py-0.5 text-[#f0dec0]">
                              {selectedDecisionChoice.tag}
                            </span>
                            <span className="rounded bg-[#282015] px-2 py-0.5 font-mono text-[#f4d084]">
                              +{selectedDecisionChoice.xp} XP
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
                          <p className="leading-relaxed text-[#f2e6cf]">
                            {selectedDecisionChoice.response}
                          </p>
                          <div className="flex justify-end gap-2">
                            {selectedDecisionChoice.quality !== "best" && (
                              <button
                                type="button"
                                onClick={handleRetryDecision}
                                className="rounded-md border border-[#d4a35a]/60 bg-[#2c2116] px-3 py-1.5 font-semibold text-[#f4d084] hover:bg-[#3a2c1d]"
                              >
                                ↺ 다시 판단하기
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={advanceStep}
                              className="rounded-md border border-[#f4d084] bg-[#c99546] px-4 py-1.5 font-bold text-[#1a130c]"
                            >
                              다음 단계 ▸
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Debug / Build Tier C Practice Step */}
                  {(activeStep.type === "debug" ||
                    activeStep.type === "build") && (
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-bold text-[#f4d084]">
                          {activeStep.type === "debug"
                            ? "디버그 실습"
                            : "원정 빌드"}{" "}
                          · {activeStep.short}
                        </div>
                        <span className="rounded border border-[#d4a35a]/30 bg-[#18120d] px-2 py-0.5 font-mono text-[11px] text-[#cbb898]">
                          {activeStep.inputKind === "file"
                            ? `파일 편집 · ${activeStep.fileName ?? "file"}`
                            : "Git CLI 명령어 입력"}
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
                              ? "border-[#d96b59]/50 bg-[#2b1915] text-[#ffd4cb]"
                              : "border-[#d4a35a]/35 bg-[#1b150f] text-[#dfd0b3]"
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
                        className="w-full rounded-lg border border-[#d4a35a]/40 bg-[#120e0a] p-3 font-mono text-xs leading-relaxed text-[#f5ebd8] outline-none focus:border-[#f4d084]"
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
                          className="rounded-lg border border-[#d4a35a]/35 bg-[#261e16] px-3 py-1.5 text-xs font-medium text-[#d8c7a9] hover:border-[#d4a35a]"
                        >
                          초기 코드로 복원
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleRunGrader}
                            className="rounded-lg border border-[#f4d084] bg-[#c99546] px-4 py-1.5 text-xs font-bold text-[#1a130c] hover:bg-[#dfa957]"
                          >
                            채점 실행
                          </button>
                          {gradeResult?.passed && (
                            <button
                              type="button"
                              onClick={advanceStep}
                              className="rounded-lg border border-[#57a998] bg-[#21453c] px-4 py-1.5 text-xs font-bold text-[#d9f7ef] hover:bg-[#29564b]"
                            >
                              완료 및 요약 보기 ▸
                            </button>
                          )}
                        </div>
                      </div>

                      {gradeResult && (
                        <div
                          className={`space-y-2 rounded-lg border p-3.5 text-xs ${
                            gradeResult.passed
                              ? "border-[#57a998]/60 bg-[#162722]"
                              : "border-[#d96b59]/55 bg-[#2a1713]"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span
                              className={
                                gradeResult.passed
                                  ? "text-[#8fe6d4]"
                                  : "text-[#ffb6a8]"
                              }
                            >
                              {gradeResult.passed
                                ? "모든 채점 항목 통과!"
                                : `채점 보완 필요 (${gradeResult.passedCount}/${gradeResult.totalCount} 통과)`}
                            </span>
                            <span className="font-mono text-[11px] text-[#cbb898]">
                              {gradeResult.passedCount}/{gradeResult.totalCount}
                            </span>
                          </div>
                          <ul className="space-y-1">
                            {gradeResult.outcomes.map((o) => (
                              <li
                                key={o.index}
                                className={`flex items-start gap-2 ${
                                  o.passed ? "text-[#a9e8da]" : "text-[#ffd2c9]"
                                }`}
                              >
                                <span className="font-mono font-bold">
                                  {o.passed ? "[PASS]" : "[FAIL]"}
                                </span>
                                <span>{o.message}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            )}
          </section>
        )}
      </main>
    </div>
  );
}

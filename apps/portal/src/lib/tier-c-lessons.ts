import lesson0101 from "../data/lessons/git/01-01-three-areas-quiz.json" with { type: "json" };
import lesson0102 from "../data/lessons/git/01-02-commit-unit-decision.json" with { type: "json" };
import lesson0103 from "../data/lessons/git/01-03-add-all-debug.json" with { type: "json" };
import lesson0201 from "../data/lessons/git/02-01-branch-quiz.json" with { type: "json" };
import lesson0202 from "../data/lessons/git/02-02-branch-strategy-decision.json" with { type: "json" };
import lesson0203 from "../data/lessons/git/02-03-detached-head-debug.json" with { type: "json" };
import lesson0301 from "../data/lessons/git/03-01-conflict-quiz.json" with { type: "json" };
import lesson0302 from "../data/lessons/git/03-02-merge-vs-rebase-decision.json" with { type: "json" };
import lesson0303 from "../data/lessons/git/03-03-conflict-marker-debug.json" with { type: "json" };
import lesson0304 from "../data/lessons/git/03-04-feature-merge-build.json" with { type: "json" };
import lesson0401 from "../data/lessons/git/04-01-remote-quiz.json" with { type: "json" };
import lesson0402 from "../data/lessons/git/04-02-push-rejected-decision.json" with { type: "json" };
import lesson0403 from "../data/lessons/git/04-03-force-push-debug.json" with { type: "json" };
import lesson0501 from "../data/lessons/git/05-01-undo-quiz.json" with { type: "json" };
import lesson0502 from "../data/lessons/git/05-02-undo-shared-decision.json" with { type: "json" };
import lesson0503 from "../data/lessons/git/05-03-reset-hard-debug.json" with { type: "json" };
import lesson0504 from "../data/lessons/git/05-04-hotfix-revert-build.json" with { type: "json" };

export type GitUnitKey =
  | "01_basics"
  | "02_branch"
  | "03_merge"
  | "04_remote"
  | "05_undo";

export type TierCLessonMode = "quiz" | "decision" | "debug" | "build";
export type TierCLessonLevel = "beginner" | "intermediate" | "advanced";

export interface GitMetrics {
  stability: number;
  collaboration: number;
  traceability: number;
  speed: number;
}

export interface TierCQuizChoice {
  readonly label: string;
  readonly correct: boolean;
  readonly response: string;
}

export interface TierCDecisionChoice {
  readonly label: string;
  readonly tag: string;
  readonly quality: "best" | "partial" | "risky";
  readonly delta: Partial<GitMetrics>;
  readonly xp: number;
  readonly responseSpeakerId?: string;
  readonly response: string;
}

export interface TierCCallout {
  readonly kind: "info" | "warn" | "danger";
  readonly text: string;
}

export interface TierCStepDialogue {
  readonly step: number;
  readonly type: "dialogue";
  readonly speakerId: string;
  readonly short: string;
  readonly text: string;
}

export interface TierCStepQuiz {
  readonly step: number;
  readonly type: "quiz";
  readonly speakerId: string;
  readonly short: string;
  readonly prompt: string;
  readonly choices: readonly TierCQuizChoice[];
}

export interface TierCStepDecision {
  readonly step: number;
  readonly type: "decision";
  readonly speakerId: string;
  readonly short: string;
  readonly prompt: string;
  readonly choices: readonly TierCDecisionChoice[];
}

export interface TierCStepCode {
  readonly step: number;
  readonly type: "debug" | "build";
  readonly speakerId: string;
  readonly short: string;
  readonly inputKind: "cli" | "file";
  readonly fileName?: string;
  readonly text: string;
  readonly starterCode: string;
  readonly callout?: TierCCallout;
}

export type TierCStep =
  | TierCStepDialogue
  | TierCStepQuiz
  | TierCStepDecision
  | TierCStepCode;

export interface TierCCheckRegex {
  readonly kind: "regex_present" | "regex_absent";
  readonly pattern: string;
  readonly message: string;
}

export interface TierCCheckSequence {
  readonly kind: "command_sequence";
  readonly patterns: readonly string[];
  readonly message: string;
}

export type TierCCheck = TierCCheckRegex | TierCCheckSequence;

export interface TierCLesson {
  readonly schemaVersion: number;
  readonly id: string;
  readonly planetKey: string;
  readonly realmKey: string;
  readonly unit: GitUnitKey;
  readonly order: number;
  readonly title: string;
  readonly summary: string;
  readonly level: TierCLessonLevel;
  readonly mode: TierCLessonMode;
  readonly minutes: number;
  readonly mentorId: string;
  readonly mascotId: string;
  readonly tags: readonly string[];
  readonly goals: readonly { readonly text: string; readonly step: number }[];
  readonly hints: readonly string[];
  readonly steps: readonly TierCStep[];
  readonly checks?: readonly TierCCheck[];
  readonly codex: {
    readonly keyTakeaway: string;
    readonly guideUrl: string;
  };
}

export interface TierCCheckOutcome {
  readonly index: number;
  readonly kind: TierCCheck["kind"];
  readonly passed: boolean;
  readonly message: string;
}

export interface TierCGradeResult {
  readonly passed: boolean;
  readonly passedCount: number;
  readonly totalCount: number;
  readonly failedCount: number;
  readonly normalizedLines: readonly string[];
  readonly outcomes: readonly TierCCheckOutcome[];
  readonly failedMessages: readonly string[];
}

export interface GitUnitMeta {
  readonly key: GitUnitKey;
  readonly order: number;
  readonly title: string;
  readonly subtitle: string;
}

export const GIT_UNIT_META: readonly GitUnitMeta[] = [
  {
    key: "01_basics",
    order: 1,
    title: "01. 보관소의 기초",
    subtitle: "세 영역 · 커밋 단위 · .gitignore",
  },
  {
    key: "02_branch",
    order: 2,
    title: "02. 브랜치와 항로",
    subtitle: "HEAD · 브랜치 전략 · detached HEAD",
  },
  {
    key: "03_merge",
    order: 3,
    title: "03. 병합과 충돌 해결",
    subtitle: "충돌 마커 · merge vs rebase · 기능 병합",
  },
  {
    key: "04_remote",
    order: 4,
    title: "04. 원격 서고 교신",
    subtitle: "fetch/pull/push · 거절 대응 · 강제 푸시 방지",
  },
  {
    key: "05_undo",
    order: 5,
    title: "05. 기록 되감기와 복구",
    subtitle: "restore/reset/revert · 긴급 회항 원정",
  },
];

export const GIT_TIER_C_LESSONS: readonly TierCLesson[] = [
  lesson0101,
  lesson0102,
  lesson0103,
  lesson0201,
  lesson0202,
  lesson0203,
  lesson0301,
  lesson0302,
  lesson0303,
  lesson0304,
  lesson0401,
  lesson0402,
  lesson0403,
  lesson0501,
  lesson0502,
  lesson0503,
  lesson0504,
] as unknown as readonly TierCLesson[];

export const INITIAL_GIT_METRICS: GitMetrics = {
  stability: 60,
  collaboration: 60,
  traceability: 60,
  speed: 60,
};

/**
 * Tier C input normalization (sim-spec.md Section 3):
 * 1. Remove blank lines and lines starting with `#`
 * 2. Collapse consecutive horizontal whitespace to a single space and trim each line
 */
export function normalizeTierCInput(raw: string): {
  readonly lines: readonly string[];
  readonly text: string;
} {
  const lines = String(raw || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
  return {
    lines,
    text: lines.join("\n"),
  };
}

function matchCommandSequence(
  lines: readonly string[],
  patterns: readonly string[]
): boolean {
  let i = 0;
  for (const p of patterns) {
    const re = new RegExp(p);
    while (i < lines.length && !re.test(lines[i])) {
      i += 1;
    }
    if (i >= lines.length) return false;
    i += 1;
  }
  return true;
}

/**
 * Evaluates a learner's CLI or file submission against Tier C checks.
 */
export function gradeTierCSubmission(
  rawInput: string,
  checks: readonly TierCCheck[]
): TierCGradeResult {
  const { lines, text } = normalizeTierCInput(rawInput);
  const outcomes: TierCCheckOutcome[] = checks.map((check, index) => {
    let passed = false;
    if (check.kind === "regex_present") {
      const re = new RegExp(check.pattern, "m");
      passed = re.test(text);
    } else if (check.kind === "regex_absent") {
      const re = new RegExp(check.pattern, "m");
      passed = !re.test(text);
    } else if (check.kind === "command_sequence") {
      passed = matchCommandSequence(lines, check.patterns);
    }
    return {
      index,
      kind: check.kind,
      passed,
      message: check.message,
    };
  });

  const passedCount = outcomes.filter((o) => o.passed).length;
  const failedMessages = outcomes.filter((o) => !o.passed).map((o) => o.message);

  return {
    passed: passedCount === outcomes.length && outcomes.length > 0,
    passedCount,
    totalCount: outcomes.length,
    failedCount: outcomes.length - passedCount,
    normalizedLines: lines,
    outcomes,
    failedMessages,
  };
}

/**
 * Deterministic Fisher-Yates index order per lesson+step seed so choice buttons
 * are never predictably locked to index 0 while remaining stable across renders.
 */
export function getDeterministicChoiceOrder(
  seed: string,
  length: number
): number[] {
  const indices = Array.from({ length }, (_, i) => i);
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  let state = hash >>> 0;
  for (let i = indices.length - 1; i > 0; i -= 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export interface TierCProgressState {
  completedIds: string[];
  xp: number;
  metrics: GitMetrics;
}

const PROGRESS_STORAGE_KEY = "compaz_git_tier_c_progress_v1";

export function loadTierCProgress(): TierCProgressState {
  if (typeof window === "undefined") {
    return { completedIds: [], xp: 0, metrics: { ...INITIAL_GIT_METRICS } };
  }
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) {
      return { completedIds: [], xp: 0, metrics: { ...INITIAL_GIT_METRICS } };
    }
    const parsed = JSON.parse(raw) as Partial<TierCProgressState>;
    const validIds = new Set(GIT_TIER_C_LESSONS.map((l) => l.id));
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is string => typeof id === "string" && validIds.has(id))
      : [];
    return {
      completedIds,
      xp: typeof parsed.xp === "number" && Number.isFinite(parsed.xp) ? parsed.xp : 0,
      metrics: {
        stability: parsed.metrics?.stability ?? INITIAL_GIT_METRICS.stability,
        collaboration: parsed.metrics?.collaboration ?? INITIAL_GIT_METRICS.collaboration,
        traceability: parsed.metrics?.traceability ?? INITIAL_GIT_METRICS.traceability,
        speed: parsed.metrics?.speed ?? INITIAL_GIT_METRICS.speed,
      },
    };
  } catch {
    return { completedIds: [], xp: 0, metrics: { ...INITIAL_GIT_METRICS } };
  }
}

export function saveTierCProgress(next: TierCProgressState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

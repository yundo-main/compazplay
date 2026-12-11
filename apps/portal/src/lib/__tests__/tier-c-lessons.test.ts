import assert from "node:assert/strict";
import test from "node:test";
import {
  GIT_TIER_C_LESSONS,
  GIT_UNIT_META,
  getDeterministicChoiceOrder,
  gradeTierCSubmission,
  normalizeTierCInput,
  type TierCStepCode,
} from "../tier-c-lessons.ts";

test("GIT_TIER_C_LESSONS loads all 17 Studio Claude lessons across 5 units", () => {
  assert.equal(GIT_TIER_C_LESSONS.length, 17);
  assert.equal(GIT_UNIT_META.length, 5);

  const ids = new Set(GIT_TIER_C_LESSONS.map((l) => l.id));
  assert.equal(ids.size, 17);

  for (const lesson of GIT_TIER_C_LESSONS) {
    assert.equal(lesson.schemaVersion, 1);
    assert.equal(lesson.realmKey, "git");
    assert.ok(lesson.title.length > 0);
    assert.ok(lesson.hints.length >= 3, `${lesson.id} should have 3-stage hints`);
    assert.ok(lesson.steps.length >= 2, `${lesson.id} should have steps`);
    assert.ok(lesson.codex?.keyTakeaway.length > 0);

    for (const step of lesson.steps) {
      if (step.type === "quiz") {
        const correctCount = step.choices.filter((c) => c.correct).length;
        assert.equal(correctCount, 1, `${lesson.id} step ${step.step} must have exactly 1 correct answer`);
      }
      if (step.type === "decision") {
        const bestCount = step.choices.filter((c) => c.quality === "best").length;
        assert.equal(bestCount, 1, `${lesson.id} step ${step.step} must have exactly 1 best choice`);
      }
    }
  }
});

test("normalizeTierCInput strips blank/# comments and collapses whitespace", () => {
  const res = normalizeTierCInput(`
    # comment line
      git   add   src/login.js  

    # another comment
    git   commit   -m   "feat: add login"
  `);
  assert.deepEqual(res.lines, [
    "git add src/login.js",
    'git commit -m "feat: add login"',
  ]);
});

test("All 7 debug/build lessons pass sim-spec.md reference answers and fail starterCode", () => {
  const cases: Array<{
    id: string;
    expectedStarterFailures: number;
    solution: string;
    equivalent?: string;
    invalidForce?: string;
  }> = [
    {
      id: "git-01-add-all-debug",
      expectedStarterFailures: 4,
      solution: [
        "git restore --staged .env",
        'echo ".env" >> .gitignore',
        "git add .gitignore src/login.js",
        'git commit -m "feat: add login"',
      ].join("\n"),
    },
    {
      id: "git-02-detached-head-debug",
      expectedStarterFailures: 2,
      solution: [
        "git checkout 3f2a1c9",
        'git commit -am "fix: lighthouse coords"',
        "git switch -c fix/lighthouse",
        "git switch main",
      ].join("\n"),
    },
    {
      id: "git-03-conflict-marker-debug",
      expectedStarterFailures: 2,
      solution: [
        'const PORT_NAME = "북극 Git 보관소 부두";',
        "const DOCK_COUNT = 8;",
      ].join("\n"),
    },
    {
      id: "git-03-feature-merge-build",
      expectedStarterFailures: 1,
      solution: [
        "git switch -c feature/dock",
        "git add src/port.js",
        'git commit -m "feat: add dock"',
        "git switch main",
        "git merge feature/dock",
        "git branch -d feature/dock",
      ].join("\n"),
    },
    {
      id: "git-04-force-push-debug",
      expectedStarterFailures: 3,
      solution: [
        'git commit -m "feat: beacon signal"',
        "git pull --rebase origin main",
        "git push origin main",
      ].join("\n"),
      equivalent: [
        'git commit -m "feat: beacon signal"',
        "git fetch origin",
        "git rebase origin/main",
        "git push origin main",
      ].join("\n"),
      invalidForce: [
        'git commit -m "feat: beacon signal"',
        "git push --force-with-lease origin main",
      ].join("\n"),
    },
    {
      id: "git-05-reset-hard-debug",
      expectedStarterFailures: 4,
      solution: ["git revert a1b2c3d", "git push origin main"].join("\n"),
      equivalent: ["git revert --no-edit a1b2c3d", "git push origin main"].join("\n"),
    },
    {
      id: "git-05-hotfix-revert-build",
      expectedStarterFailures: 1,
      solution: [
        "git stash",
        "git switch main",
        "git pull origin main",
        "git revert 9e8f7a6",
        "git push origin main",
        "git switch feature/map",
        "git stash pop",
      ].join("\n"),
      equivalent: [
        'git stash push -m "wip map"',
        "git checkout main",
        "git pull origin main",
        "git revert --no-edit 9e8f7a6",
        "git push origin main",
        "git checkout feature/map",
        "git stash apply",
      ].join("\n"),
    },
  ];

  for (const tc of cases) {
    const lesson = GIT_TIER_C_LESSONS.find((l) => l.id === tc.id);
    assert.ok(lesson, `Lesson ${tc.id} must exist`);
    assert.ok(lesson.checks && lesson.checks.length > 0, `Lesson ${tc.id} must have checks`);

    const codeStep = lesson.steps.find(
      (s): s is TierCStepCode => s.type === "debug" || s.type === "build"
    );
    assert.ok(codeStep, `Lesson ${tc.id} must have a debug/build step`);

    const starterRes = gradeTierCSubmission(codeStep.starterCode, lesson.checks);
    assert.equal(starterRes.passed, false, `${tc.id} starterCode must fail`);
    assert.equal(
      starterRes.failedCount,
      tc.expectedStarterFailures,
      `${tc.id} starterCode failedCount mismatch (got ${starterRes.failedCount}: ${starterRes.failedMessages.join(" | ")})`
    );

    const solRes = gradeTierCSubmission(tc.solution, lesson.checks);
    assert.equal(
      solRes.passed,
      true,
      `${tc.id} solution must pass (failed: ${solRes.failedMessages.join(" | ")})`
    );

    if (tc.equivalent) {
      const eqRes = gradeTierCSubmission(tc.equivalent, lesson.checks);
      assert.equal(
        eqRes.passed,
        true,
        `${tc.id} equivalent solution must pass (failed: ${eqRes.failedMessages.join(" | ")})`
      );
    }

    if (tc.invalidForce) {
      const forceRes = gradeTierCSubmission(tc.invalidForce, lesson.checks);
      assert.equal(forceRes.passed, false, `${tc.id} force-with-lease must be rejected`);
    }
  }
});

test("getDeterministicChoiceOrder produces valid permutations and distributes positions", () => {
  const order1 = getDeterministicChoiceOrder("git-01-commit-unit-decision:2", 3);
  const order2 = getDeterministicChoiceOrder("git-01-commit-unit-decision:2", 3);
  assert.deepEqual(order1, order2);
  assert.deepEqual([...order1].sort(), [0, 1, 2]);
});

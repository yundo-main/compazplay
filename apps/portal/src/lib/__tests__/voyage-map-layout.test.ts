import test from "node:test";
import assert from "node:assert/strict";
import { buildVoyageMapLayout, formatShortPortLabel } from "../voyage-map-layout.ts";
import type { MergedRoadmapStep } from "../roadmap-types.ts";

function makeStep(overrides: Partial<MergedRoadmapStep> & { key: string; title: string }): MergedRoadmapStep {
  return {
    isCustom: false,
    stepId: overrides.key,
    progressId: null,
    order: 10,
    description: null,
    href: null,
    hrefLabel: null,
    isInternalGo: false,
    linkedLessonId: null,
    ping9Passed: false,
    estimatedHours: 2,
    status: "todo",
    effectiveStatus: "todo",
    dueDate: null,
    isOverdue: false,
    studentNote: null,
    mentorFeedback: null,
    completedAt: null,
    ...overrides,
  };
}

test("formatShortPortLabel strips step prefix and truncates cleanly", () => {
  assert.equal(formatShortPortLabel("1단계: 첫 번째 Ping 통신 이해", 1), "첫 번째 Ping 통…");
  assert.equal(formatShortPortLabel("보충: 서브넷 복습", 2), "서브넷 복습");
  assert.equal(formatShortPortLabel("2단계: ARP 탐색", 2), "ARP 탐색");
});

test("buildVoyageMapLayout lays out 4 main steps + 1 custom atoll and anchors ship at active step", () => {
  const steps: MergedRoadmapStep[] = [
    makeStep({ key: "s1", order: 10, title: "1단계: Ping 통신", status: "completed", effectiveStatus: "completed" }),
    makeStep({ key: "s2", order: 20, title: "2단계: 서브넷 마스크", status: "in_progress", effectiveStatus: "in_progress" }),
    makeStep({ key: "s3", order: 30, title: "3단계: ARP 탐색", status: "todo", effectiveStatus: "todo" }),
    makeStep({ key: "s4", order: 40, title: "4단계: VLAN 분리", status: "todo", effectiveStatus: "todo" }),
    makeStep({ key: "c1", order: 900, title: "보충: 서브넷 문제", isCustom: true, stepId: null, progressId: "p-c1", status: "blocked", effectiveStatus: "blocked" }),
  ];

  const layout = buildVoyageMapLayout(steps);
  assert.equal(layout.ports.length, 5);
  assert.equal(layout.routes.length, 4); // 3 main legs + 1 custom branch
  assert.equal(layout.customAtollCenters.length, 1);
  assert.equal(layout.eastContinentActive, false);
  assert.equal(layout.shipPort?.step.key, "s2");
  assert.equal(layout.routes[0].state, "active");
  assert.equal(layout.routes[3].isBranch, true);
});

test("buildVoyageMapLayout activates east continent when roadmap has 7+ steps", () => {
  const steps: MergedRoadmapStep[] = Array.from({ length: 8 }, (_, i) =>
    makeStep({
      key: `s${i + 1}`,
      order: (i + 1) * 10,
      title: `${i + 1}단계: 항로 ${i + 1}`,
      status: i < 2 ? "completed" : "todo",
      effectiveStatus: i < 2 ? "completed" : "todo",
    })
  );

  const layout = buildVoyageMapLayout(steps);
  assert.equal(layout.ports.length, 8);
  assert.equal(layout.routes.length, 7);
  assert.equal(layout.eastContinentActive, true);
  assert.equal(layout.shipPort?.step.key, "s3");
  assert.equal(layout.routes[0].state, "completed");
  assert.equal(layout.routes[1].state, "active");
});

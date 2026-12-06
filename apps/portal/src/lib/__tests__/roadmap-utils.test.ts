import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateRoadmapStats,
  customStudentStepSchema,
  mergeRoadmapSteps,
  roadmapInputSchema,
  roadmapStepInputSchema,
} from "../roadmap-utils.ts";
import type { PortalRoadmapStep, PortalStudentStepProgress } from "../roadmap-types.ts";

const sampleSteps: PortalRoadmapStep[] = [
  {
    id: "step-1",
    roadmap_id: "rm-1",
    step_order: 10,
    title: "1단계: Ping 기초",
    description: "ICMP 확인",
    site_id: "site-1",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n1-first-ping",
    estimated_hours: 1.5,
  },
  {
    id: "step-2",
    roadmap_id: "rm-1",
    step_order: 20,
    title: "2단계: ARP",
    description: "이웃 탐색",
    site_id: "site-1",
    site_slug: "ping9-edu",
    site_title: "Ping9 Edu",
    external_url: null,
    linked_lesson_id: "n2-arp-neighbor",
    estimated_hours: 2.0,
  },
];

test("mergeRoadmapSteps merges Ping9 progress, custom steps, and overdue state", () => {
  const progressRows: PortalStudentStepProgress[] = [
    {
      id: "prog-2",
      student_roadmap_id: "sr-1",
      user_id: "u-1",
      step_id: "step-2",
      custom_title: null,
      custom_description: null,
      custom_url: null,
      custom_order: null,
      status: "in_progress",
      due_date: "2026-12-01",
      student_note: "ARP 테이블 확인 중",
      mentor_feedback: "ip neigh 명령도 같이 보세요",
      completed_at: null,
    },
    {
      id: "prog-custom",
      student_roadmap_id: "sr-1",
      user_id: "u-1",
      step_id: null,
      custom_title: "보충: 서브넷 계산 연습",
      custom_description: "추가 과제",
      custom_url: "https://ping9.compazplay.com",
      custom_order: 15,
      status: "todo",
      due_date: "2026-12-10",
      student_note: null,
      mentor_feedback: "주말 전 완료 목표",
      completed_at: null,
    },
  ];

  const merged = mergeRoadmapSteps(
    sampleSteps,
    progressRows,
    new Set(["n1-first-ping"]),
    "2026-12-05"
  );

  assert.equal(merged.length, 3);
  assert.deepEqual(
    merged.map((s) => s.order),
    [10, 15, 20]
  );

  // Step 1 auto-completed via Ping9 progress
  assert.equal(merged[0].ping9Passed, true);
  assert.equal(merged[0].effectiveStatus, "completed");
  assert.equal(merged[0].href, "/go/ping9-edu");

  // Custom step inserted at order 15
  assert.equal(merged[1].isCustom, true);
  assert.equal(merged[1].isOverdue, false);

  // Step 2 overdue (2026-12-01 < 2026-12-05)
  assert.equal(merged[2].isOverdue, true);
  assert.equal(merged[2].mentorFeedback, "ip neigh 명령도 같이 보세요");

  const stats = calculateRoadmapStats(merged);
  assert.equal(stats.total, 3);
  assert.equal(stats.completed, 1);
  assert.equal(stats.inProgress, 1);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.percent, 33);
  assert.equal(stats.nextStep?.key, "custom-prog-custom");
});

test("roadmap schemas validate slugs, safe URLs, and dates", () => {
  assert.equal(
    roadmapInputSchema.safeParse({
      slug: "ai-security-track",
      title: "AI 보안 트랙",
      level: "intermediate",
    }).success,
    true
  );

  assert.equal(
    roadmapInputSchema.safeParse({
      slug: "Bad Slug!",
      title: "AI 보안",
    }).success,
    false
  );

  assert.equal(
    roadmapStepInputSchema.safeParse({
      roadmap_id: "11111111-1111-4111-8111-111111111111",
      title: "잘못된 링크",
      external_url: "javascript:alert(1)",
    }).success,
    false
  );

  assert.equal(
    customStudentStepSchema.safeParse({
      student_roadmap_id: "11111111-1111-4111-8111-111111111111",
      user_id: "22222222-2222-4222-8222-222222222222",
      custom_title: "심화 과제",
      custom_url: "https://ping9.compazplay.com",
      due_date: "2026-12-20",
    }).success,
    true
  );
});

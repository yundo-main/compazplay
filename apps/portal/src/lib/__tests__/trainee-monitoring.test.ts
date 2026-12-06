import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDraftMonitoringData,
  buildTraineeMonitoringRows,
  classifyPing9LessonSector,
  computeMonitoringSummary,
  serializeTraineesCsv,
} from "../trainee-monitoring.ts";
import {
  COMPAZ_CHARACTERS,
  COMPAZ_HUB,
  COMPAZ_WORLD,
  getCharacterById,
} from "@compazplay/registry";

test("classifyPing9LessonSector maps Ping9 lesson IDs to the 6 Antarctic sectors", () => {
  assert.equal(classifyPing9LessonSector("n1-echo-reply"), "basics");
  assert.equal(classifyPing9LessonSector("n2-arp-neighbor"), "basics");
  assert.equal(classifyPing9LessonSector("n3-vlan-split"), "switch");
  assert.equal(classifyPing9LessonSector("n4-intervlan-routing"), "switch");
  assert.equal(classifyPing9LessonSector("n5-subnet-quad"), "routing");
  assert.equal(classifyPing9LessonSector("q1-ipclass-basics"), "routing");
  assert.equal(classifyPing9LessonSector("n8-dns-byname"), "services");
  assert.equal(classifyPing9LessonSector("n11-firewall-rules"), "security");
  assert.equal(classifyPing9LessonSector("os-layers-why"), "layers");
  assert.equal(classifyPing9LessonSector("p-app-http"), "layers");
});

test("buildTraineeMonitoringRows detects overdue assignments, stuck lessons, and inactive status", () => {
  const { rows } = buildDraftMonitoringData();
  assert.equal(rows.length, 3);

  const overdueTrainee = rows.find((r) => r.userId === "u2");
  assert.ok(overdueTrainee);
  assert.equal(overdueTrainee.status, "overdue");
  assert.equal(overdueTrainee.assignmentOverdue, 1);
  assert.equal(overdueTrainee.stuckLessons.length, 1);
  assert.equal(overdueTrainee.stuckLessons[0]?.lessonId, "n3-vlan-split");
  assert.equal(overdueTrainee.stuckLessons[0]?.failCount, 3);
  assert.equal(
    overdueTrainee.stuckLessons[0]?.topFailedChecks[0],
    "트렁크 포트 허용 VLAN 불일치"
  );

  const inactiveTrainee = rows.find((r) => r.userId === "u3");
  assert.ok(inactiveTrainee);
  assert.equal(inactiveTrainee.status, "inactive");

  const activeTrainee = rows.find((r) => r.userId === "u1");
  assert.ok(activeTrainee);
  assert.equal(activeTrainee.status, "active");
  assert.equal(activeTrainee.ping9PassedCount, 4);

  const summary = computeMonitoringSummary(rows);
  assert.equal(summary.totalTrainees, 3);
  assert.equal(summary.overdueCount, 1);
  assert.equal(summary.inactiveCount, 1);
  assert.equal(summary.attentionCount, 2);

  const csv = serializeTraineesCsv(rows);
  assert.match(csv, /^\uFEFF이름,이메일,소속 반/);
  assert.match(csv, /이패킷/);
  assert.match(csv, /과제 지연/);
});

test("buildTraineeMonitoringRows marks stuck when >=3 failures on unpassed lesson and no overdue", () => {
  const now = Date.parse("2026-12-07T00:00:00Z");
  const rows = buildTraineeMonitoringRows(
    {
      users: [{ user_id: "s1", display_name: "정체학생", email: "s1@test.com", role: "student" }],
      classes: [],
      classMembers: [],
      assignments: [],
      progress: [],
      attempts: [
        {
          user_id: "s1",
          lesson_id: "n6-router-gateway",
          ok: false,
          failed_checks: [{ label: "기본 게이트웨이 누락" }],
          created_at: "2026-12-06T12:00:00Z",
        },
        {
          user_id: "s1",
          lesson_id: "n6-router-gateway",
          ok: false,
          failed_checks: [{ label: "기본 게이트웨이 누락" }],
          created_at: "2026-12-06T12:05:00Z",
        },
        {
          user_id: "s1",
          lesson_id: "n6-router-gateway",
          ok: false,
          failed_checks: [{ label: "기본 게이트웨이 누락" }],
          created_at: "2026-12-06T12:10:00Z",
        },
      ],
      accessLogs: [],
    },
    now
  );
  assert.equal(rows[0]?.status, "stuck");
  assert.equal(rows[0]?.stuckLessons[0]?.topFailedChecks[0], "기본 게이트웨이 누락");
});

test("CompaZ World, Astrolabe Ring, Shelter hub & character registry export all core lore", () => {
  assert.equal(COMPAZ_WORLD.name, "컴파즈");
  assert.equal(COMPAZ_WORLD.englishName, "CompaZ");
  assert.equal(COMPAZ_HUB.name, "컴파즈 쉘터");
  assert.equal(COMPAZ_HUB.outerRingName, "아스트롤라베 환성");
  assert.equal(COMPAZ_CHARACTERS.length >= 11, true);
  assert.equal(getCharacterById("orion")?.role, "컴파즈 쉘터 수석 안내관");
  assert.equal(getCharacterById("hangyeol")?.realmKey, "network");
  assert.equal(getCharacterById("pingu")?.realmKey, "network");
});

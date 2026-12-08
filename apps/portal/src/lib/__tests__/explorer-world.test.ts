import test from "node:test";
import assert from "node:assert/strict";
import {
  EXPLORER_REALMS,
  REALM_ORDER,
  REALM_REGIONS,
  REALM_REGION_BY_KEY,
  REALM_LANDFORMS,
  REALM_LANDFORM_BY_KEY,
  getRealmLandform,
  buildExplorerPreviewData,
  buildFractalCoastPath,
  computeStudySummary,
  computeWorldRealmStates,
  matchBundleToRealmKey,
  type PortalCertification,
} from "../explorer-world.ts";
import {
  COMPAZ_GUILDS,
  COMPAZ_LANGLIA,
  COMPAZ_SEAS,
  COMPAZ_WARP_GATE,
} from "@compazplay/registry";
import { REALM_GEO_SPECS, WORLD_SEA_GEO_LABELS } from "../globe-projection.ts";
import { DRAFT_ROADMAP, DRAFT_ROADMAP_STEPS, type StudentRoadmapBundle } from "../roadmap-types.ts";
import { calculateRoadmapStats, mergeRoadmapSteps } from "../roadmap-utils.ts";

function makePing9Bundle(completedCount: number): StudentRoadmapBundle {
  const progress = DRAFT_ROADMAP_STEPS.slice(0, completedCount).map((s, idx) => ({
    id: `p-${idx}`,
    student_roadmap_id: "sr-ping9",
    user_id: "u1",
    step_id: s.id,
    custom_title: null,
    custom_description: null,
    custom_url: null,
    custom_order: null,
    status: "completed" as const,
    due_date: null,
    student_note: null,
    mentor_feedback: null,
    completed_at: "2026-12-01T00:00:00Z",
  }));
  const steps = mergeRoadmapSteps(DRAFT_ROADMAP_STEPS, progress, new Set());
  return {
    assignment: {
      id: "sr-ping9",
      user_id: "u1",
      roadmap_id: DRAFT_ROADMAP.id,
      class_id: null,
      status: completedCount === steps.length ? "completed" : "active",
      target_date: null,
      mentor_summary: null,
    },
    roadmap: DRAFT_ROADMAP,
    steps,
    stats: calculateRoadmapStats(steps),
  };
}

test("buildFractalCoastPath produces deterministic closed SVG path", () => {
  const pts: Array<[number, number]> = [
    [100, 100],
    [200, 100],
    [200, 200],
    [100, 200],
  ];
  const a = buildFractalCoastPath(pts, 999, 2, 0.2);
  const b = buildFractalCoastPath(pts, 999, 2, 0.2);
  assert.equal(a, b);
  assert.ok(a.startsWith("M "));
  assert.ok(a.endsWith(" Z"));
});

test("matchBundleToRealmKey assigns Ping9 roadmaps to Antarctica network realm", () => {
  const ping9 = makePing9Bundle(1);
  assert.equal(matchBundleToRealmKey(ping9), "network");

  assert.equal(
    matchBundleToRealmKey({
      roadmap: {
        id: "r-sql",
        slug: "sql-core",
        title: "SQL 쿼리 기초",
        description: null,
        level: "beginner",
        is_active: true,
      },
      steps: [],
    }),
    "data"
  );

  assert.equal(
    matchBundleToRealmKey({
      roadmap: {
        id: "r-git",
        slug: "git-basics",
        title: "Git 사용법과 브랜치 협업",
        description: null,
        level: "beginner",
        is_active: true,
      },
      steps: [],
    }),
    "git"
  );

  assert.equal(
    matchBundleToRealmKey({
      roadmap: {
        id: "r-linux",
        slug: "linux-shellia-lab",
        title: "쉘리아 대륙 리눅스 쉘 실습",
        description: null,
        level: "beginner",
        is_active: true,
      },
      steps: [],
    }),
    "linux"
  );

  assert.equal(
    matchBundleToRealmKey({
      roadmap: {
        id: "r-agent",
        slug: "ai-agent-engineering",
        title: "AI 에이전트 엔지니어링",
        description: null,
        level: "advanced",
        is_active: true,
      },
      steps: [],
    }),
    "agent"
  );
});

test("computeWorldRealmStates illuminates assigned Ping9 Antarctica and shrouds unrelated continents", () => {
  const ping9 = makePing9Bundle(1);
  const states = computeWorldRealmStates([ping9]);
  const byKey = new Map(states.map((s) => [s.realm.key, s]));

  assert.equal(byKey.get("network")?.visibility, "assigned");
  assert.equal(byKey.get("network")?.realm.isIce, true);
  // sweng has network as prereq -> gated
  assert.equal(byKey.get("sweng")?.visibility, "gated");
  // unrelated realms stay shrouded under Fog-of-War
  assert.equal(byKey.get("data")?.visibility, "shrouded");
  assert.equal(byKey.get("ml")?.visibility, "shrouded");
  assert.equal(byKey.get("agent")?.visibility, "shrouded");
});

test("computeStudySummary progresses through study levels Lv.1 -> Lv.5 with offline certification", () => {
  // Lv.1 (0 completed)
  const lv1 = computeStudySummary([makePing9Bundle(0)]);
  assert.equal(lv1.currentLevel.level, 1);
  assert.equal(lv1.books.length, 0);

  // Lv.2 (1 completed step)
  const lv2 = computeStudySummary([makePing9Bundle(1)]);
  assert.equal(lv2.currentLevel.level, 2);
  assert.equal(lv2.books.length, 1);

  // Lv.3 (2 completed steps -> stage_verified earned)
  const lv3 = computeStudySummary([makePing9Bundle(2)]);
  assert.equal(lv3.currentLevel.level, 3);
  assert.equal(lv3.stageCertCount, 1);

  // Lv.4 (all 4 steps completed -> capstone completed)
  const lv4 = computeStudySummary([makePing9Bundle(4)]);
  assert.equal(lv4.currentLevel.level, 4);
  assert.equal(lv4.completedRealmsCount, 1);

  // Lv.5 (official Compazplay offline certification earned)
  const offlineCert: PortalCertification = {
    id: "cert-1",
    user_id: "u1",
    roadmap_id: DRAFT_ROADMAP.id,
    realm_key: "network",
    cert_tier: "offline_official",
    title: "컴파즈플레이 네트워크 실전 공인인증",
    serial_code: "CP-OFF-2026-0001",
    capstone_title: "남극 기지 VLAN 설계",
    capstone_url: null,
    evaluator_name: "수석 평가관",
    evaluation_venue: "서울 오프라인 평가장",
    mentor_comment: "우수 통과",
    issued_at: "2026-12-05T00:00:00Z",
  };
  const lv5 = computeStudySummary([makePing9Bundle(2)], [offlineCert]);
  assert.equal(lv5.currentLevel.level, 5);
  assert.equal(lv5.offlineCertCount, 1);
});

test("buildExplorerPreviewData includes Antarctica Ping9, Arctic Git milestones, and an offline official seal", () => {
  const preview = buildExplorerPreviewData();
  assert.equal(preview.bundles.length, 3);
  const gitBundle = preview.bundles.find((b) => matchBundleToRealmKey(b) === "git");
  assert.ok(gitBundle);
  assert.equal(gitBundle.steps.length, 4);
  const summary = computeStudySummary(preview.bundles, preview.certifications);
  assert.equal(summary.currentLevel.level, 5);
  assert.equal(summary.offlineCertCount, 1);
  assert.ok(summary.capstones.some((c) => c.realmKey === "git"));
});

test("16 realms cover 5 guild seas + Langlia planet (AI guild) and 3D globe specs", () => {
  assert.equal(REALM_ORDER.length, 16);
  assert.equal(REALM_REGIONS.length, 7); // all (Binaria Ocean) + 5 guild seas + Langlia planet
  assert.equal(REALM_REGION_BY_KEY.data, "logica");
  assert.equal(REALM_REGION_BY_KEY.ml, "langlia");
  assert.equal(REALM_REGION_BY_KEY.agent, "langlia");
  for (const key of REALM_ORDER) {
    assert.ok(EXPLORER_REALMS[key], `Missing EXPLORER_REALMS.${key}`);
    assert.ok(REALM_REGION_BY_KEY[key], `Missing REALM_REGION_BY_KEY.${key}`);
    assert.ok(REALM_GEO_SPECS[key], `Missing REALM_GEO_SPECS.${key}`);
  }
  assert.equal(EXPLORER_REALMS.sweng.name, "청사진 군도");
  assert.ok(EXPLORER_REALMS.agent.subject.includes("LangChain"));
  assert.ok(EXPLORER_REALMS.agent.subject.includes("LangGraph"));
  assert.equal(
    matchBundleToRealmKey({
      roadmap: { ...DRAFT_ROADMAP, slug: "docker-compose", title: "Docker 컨테이너 입문", description: "" },
      steps: [],
    }),
    "docker"
  );
  assert.equal(
    matchBundleToRealmKey({
      roadmap: { ...DRAFT_ROADMAP, slug: "k8s-core", title: "Kubernetes 오케스트레이션", description: "" },
      steps: [],
    }),
    "kubernetes"
  );
  assert.equal(
    matchBundleToRealmKey({
      roadmap: { ...DRAFT_ROADMAP, slug: "langgraph-agent", title: "LangGraph 멀티 에이전트", description: "" },
      steps: [],
    }),
    "agent"
  );
});

test("every realm has a landform and peninsulas point to a continent parent", () => {
  for (const key of REALM_ORDER) {
    const assign = REALM_LANDFORM_BY_KEY[key];
    assert.ok(assign, `Missing landform for ${key}`);
    assert.ok(REALM_LANDFORMS[assign.landform]);
    if (assign.landform === "peninsula") {
      assert.ok(assign.parent, `Peninsula ${key} needs a parent`);
      assert.equal(REALM_LANDFORM_BY_KEY[assign.parent!].landform, "continent");
    }
  }
  assert.equal(getRealmLandform("linux").label, "대륙");
  assert.equal(getRealmLandform("virtualization").label, "반도");
  assert.equal(getRealmLandform("docker").label, "섬");
  assert.equal(getRealmLandform("sweng").label, "군도");
  assert.equal(getRealmLandform("agent").label, "신대륙");
});

test("6 guilds, Logica Sea, Warp Gate, and Langlia Planet registry match storyboard SSOT", () => {
  assert.equal(COMPAZ_GUILDS.length, 6);
  const dataGuild = COMPAZ_GUILDS.find((g) => g.key === "data");
  const aiGuild = COMPAZ_GUILDS.find((g) => g.key === "ai");
  assert.ok(dataGuild);
  assert.ok(aiGuild);
  assert.deepEqual(dataGuild.realmKeys, ["data"]);
  assert.deepEqual(aiGuild.realmKeys, ["ml", "agent"]);

  const logicaSea = COMPAZ_SEAS.find((s) => s.key === "logica");
  assert.ok(logicaSea);
  assert.equal(logicaSea.guildKey, "data");
  assert.equal(COMPAZ_SEAS.some((s) => s.key === "langlia"), false);

  assert.equal(COMPAZ_WARP_GATE.path, "/langlia");
  assert.equal(COMPAZ_LANGLIA.guildKey, "ai");
  assert.deepEqual(COMPAZ_LANGLIA.realmKeys, ["ml", "agent"]);

  assert.ok(WORLD_SEA_GEO_LABELS.some((s) => s.id === "logica" && s.label === "로지카 해"));
  assert.equal(WORLD_SEA_GEO_LABELS.some((s) => s.id === "langlia"), false);
});

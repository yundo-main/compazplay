import test from "node:test";
import assert from "node:assert/strict";
import {
  awardScoutFragments,
  completeScoutDuel,
  computePerMemberAverage,
  computeScoutTier,
  computeSeaPioneers,
  createScoutDuel,
  createScoutParty,
  fetchExpeditionScoutLeague,
  isEligibleScoutParty,
  joinScoutParty,
  leaveScoutParty,
  postScoutNote,
  SCOUT_FRAGMENT_RULES,
  SCOUT_MAX_MEMBERS,
  SCOUT_MIN_MEMBERS,
  SCOUT_SEA_KEYS,
  SCOUT_TIERS,
  type ScoutPartySummary,
} from "../scouts.ts";

function makeParty(
  overrides: Partial<ScoutPartySummary> & { id: string; name: string }
): ScoutPartySummary {
  const memberCount = overrides.memberCount ?? 4;
  const totalFragments = overrides.totalFragments ?? 0;
  const avgFragments =
    overrides.avgFragments ?? computePerMemberAverage(totalFragments, memberCount);
  return {
    id: overrides.id,
    classId: overrides.classId ?? "cls-1",
    name: overrides.name,
    bannerColor: overrides.bannerColor ?? "#b8873c",
    bannerCrest: overrides.bannerCrest ?? "compass",
    motto: overrides.motto ?? "",
    leaderId: overrides.leaderId ?? "u-1",
    leaderName: overrides.leaderName ?? "정찰대장",
    memberCount,
    totalFragments,
    avgFragments,
    tier: overrides.tier ?? computeScoutTier(avgFragments),
    eligible: overrides.eligible ?? isEligibleScoutParty(memberCount),
    seaFragments: overrides.seaFragments ?? {},
    members: overrides.members ?? [],
    isMember: overrides.isMember ?? false,
    isLeader: overrides.isLeader ?? false,
    createdAt: overrides.createdAt ?? null,
  };
}

test("scout domain constants match storyboard 11-scouts.md definitions", () => {
  assert.equal(SCOUT_MIN_MEMBERS, 3);
  assert.equal(SCOUT_MAX_MEMBERS, 6);
  assert.deepEqual(
    SCOUT_TIERS.map((t) => t.id),
    ["team", "party", "vanguard"]
  );
  assert.deepEqual(
    SCOUT_TIERS.map((t) => t.label),
    ["정찰조", "정찰대", "선봉대"]
  );
  assert.equal(SCOUT_FRAGMENT_RULES.length, 4);
  assert.deepEqual(
    SCOUT_SEA_KEYS.map((s) => s.key),
    ["secura", "hexaris", "asciia", "boolia", "logica", "langlia"]
  );
});

test("computePerMemberAverage rounds to 1 decimal place and returns 0 for non-positive memberCount", () => {
  assert.equal(computePerMemberAverage(100, 3), 33.3);
  assert.equal(computePerMemberAverage(101, 3), 33.7);
  assert.equal(computePerMemberAverage(120, 4), 30);
  assert.equal(computePerMemberAverage(50, 0), 0);
  assert.equal(computePerMemberAverage(50, -2), 0);
  assert.equal(computePerMemberAverage(-10, 4), 0);
  assert.equal(computePerMemberAverage(Number.NaN, 4), 0);
});

test("computeScoutTier classifies team (0~39), party (40~99), and vanguard (100+)", () => {
  assert.equal(computeScoutTier(0).id, "team");
  assert.equal(computeScoutTier(39.9).id, "team");
  assert.equal(computeScoutTier(40).id, "party");
  assert.equal(computeScoutTier(99.9).id, "party");
  assert.equal(computeScoutTier(100).id, "vanguard");
  assert.equal(computeScoutTier(245.5).id, "vanguard");
  assert.equal(computeScoutTier(-5).id, "team");
});

test("isEligibleScoutParty enforces 3~6 integer members", () => {
  assert.equal(isEligibleScoutParty(0), false);
  assert.equal(isEligibleScoutParty(2), false);
  assert.equal(isEligibleScoutParty(3), true);
  assert.equal(isEligibleScoutParty(4), true);
  assert.equal(isEligibleScoutParty(6), true);
  assert.equal(isEligibleScoutParty(7), false);
  assert.equal(isEligibleScoutParty(3.5), false);
});

test("computeSeaPioneers selects top party per sea (>=1 fragment) and keeps 0-fragment seas fogged", () => {
  const alpha = makeParty({
    id: "p-alpha",
    name: "알파 정찰대",
    memberCount: 4,
    totalFragments: 200,
    seaFragments: { secura: 60, hexaris: 25, langlia: 10 },
  });
  const beta = makeParty({
    id: "p-beta",
    name: "베타 선봉대",
    memberCount: 3,
    totalFragments: 330,
    seaFragments: { secura: 60, asciia: 45 },
  });

  const pioneers = computeSeaPioneers([alpha, beta]);
  assert.equal(pioneers.length, 6);

  const byKey = new Map(pioneers.map((e) => [e.seaKey, e]));

  // secura: tie at 60 fragments -> beta wins by higher avgFragments (110 vs 50)
  assert.equal(byKey.get("secura")?.fogCleared, true);
  assert.equal(byKey.get("secura")?.pioneerParty?.id, "p-beta");
  assert.equal(byKey.get("secura")?.fragments, 60);

  // hexaris: alpha leads with 25
  assert.equal(byKey.get("hexaris")?.fogCleared, true);
  assert.equal(byKey.get("hexaris")?.pioneerParty?.id, "p-alpha");

  // asciia: beta leads with 45
  assert.equal(byKey.get("asciia")?.fogCleared, true);
  assert.equal(byKey.get("asciia")?.pioneerParty?.id, "p-beta");

  // boolia & logica: no fragments -> remains fogged
  assert.equal(byKey.get("boolia")?.fogCleared, false);
  assert.equal(byKey.get("boolia")?.pioneerParty, null);
  assert.equal(byKey.get("logica")?.fogCleared, false);

  // langlia: alpha leads with 10
  assert.equal(byKey.get("langlia")?.fogCleared, true);
  assert.equal(byKey.get("langlia")?.pioneerParty?.id, "p-alpha");
});

test("Supabase scout helpers gracefully fallback when Supabase env is unconfigured", async () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    const league = await fetchExpeditionScoutLeague("cls-1");
    assert.equal(league.fallbackMode, "unconfigured");
    assert.equal(league.error, null);
    assert.deepEqual(league.parties, []);
    assert.equal(league.seaPioneers.length, 6);
    assert.equal(
      league.seaPioneers.every((s) => !s.fogCleared),
      true
    );

    const shortName = await createScoutParty({ classId: "cls-1", name: "a" });
    assert.equal(shortName.ok, false);

    const unconfCreate = await createScoutParty({
      classId: "cls-1",
      name: "북극성 정찰대",
    });
    assert.equal(unconfCreate.ok, false);
    assert.ok(unconfCreate.error?.includes("미리보기"));

    const unconfJoin = await joinScoutParty("party-1");
    assert.equal(unconfJoin.ok, false);

    const unconfLeave = await leaveScoutParty("party-1");
    assert.equal(unconfLeave.ok, false);

    const unconfNote = await postScoutNote({
      partyId: "party-1",
      noteType: "answer",
      title: "라우팅 풀이",
      content: "정적 경로 우선순위를 확인해 보세요.",
    });
    assert.equal(unconfNote.ok, false);

    const unconfAward = await awardScoutFragments({
      classId: "cls-1",
      partyId: "party-1",
      points: 15,
      source: "quest",
      seaKey: "secura",
    });
    assert.equal(unconfAward.ok, false);

    const samePartyDuel = await createScoutDuel({
      classId: "cls-1",
      challengerPartyId: "p-1",
      opponentPartyId: "p-1",
      questSetName: "의뢰 세트 A",
      wagerFragments: 20,
    });
    assert.equal(samePartyDuel.ok, false);

    const unconfDuel = await createScoutDuel({
      classId: "cls-1",
      challengerPartyId: "p-1",
      opponentPartyId: "p-2",
      questSetName: "의뢰 세트 A",
      wagerFragments: 20,
    });
    assert.equal(unconfDuel.ok, false);

    const unconfComplete = await completeScoutDuel("duel-1", "p-1");
    assert.equal(unconfComplete.ok, false);
  } finally {
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey !== undefined)
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  }
});

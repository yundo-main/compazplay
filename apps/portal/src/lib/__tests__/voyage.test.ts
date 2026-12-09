import test from "node:test";
import assert from "node:assert/strict";
import {
  computeRekcahCrew,
  extractMasteredGuildKeys,
  FIRST_VOYAGE_SCENES,
  FIRST_VOYAGE_STORAGE_KEY,
  getCrewMemberByGuildKey,
  getCrewMemberByPlanetKey,
  getVoyageScenes,
  getVoyageTarget,
  REKCAH_CREW_ROSTER,
  SHORT_VOYAGE_SCENES,
  VOYAGE_PLANET_TARGETS,
  type VoyagePlanetKey,
} from "../voyage.ts";
import { EARTH_POLAR_BASES } from "../nearfield-expedition.ts";

test("VOYAGE_PLANET_TARGETS defines all 6 guild planets with valid guildmasters, constellations, continents, and arrival URLs", () => {
  const expectedKeys: VoyagePlanetKey[] = [
    "secura",
    "hexaris",
    "asciia",
    "boolia",
    "logica",
    "langlia",
  ];
  assert.equal(VOYAGE_PLANET_TARGETS.length, 6);
  assert.deepEqual(
    VOYAGE_PLANET_TARGETS.map((t) => t.key),
    expectedKeys,
  );

  for (const target of VOYAGE_PLANET_TARGETS) {
    assert.ok(target.planetName.length > 0);
    assert.ok(target.constellationName.length > 0);
    assert.ok(target.guildName.length > 0);
    assert.ok(target.guildMaster.length > 0);
    assert.ok(target.welcomeQuote.length > 10);
    assert.ok(target.continents.length >= 1);
    assert.ok(target.stars.length >= 4);
  }

  assert.equal(getVoyageTarget("secura")?.arrivalUrl, "/planets/secura");
  assert.equal(getVoyageTarget("hexaris")?.arrivalUrl, "/planets/hexaris");
  assert.equal(getVoyageTarget("asciia")?.arrivalUrl, "/planets/asciia");
  assert.equal(getVoyageTarget("boolia")?.arrivalUrl, "/planets/boolia");
  assert.equal(getVoyageTarget("logica")?.arrivalUrl, "/planets/logica");
  assert.equal(getVoyageTarget("langlia")?.arrivalUrl, "/planets/langlia");

  assert.equal(getVoyageTarget("secura")?.guildMaster, "사이퍼");
  assert.equal(getVoyageTarget("hexaris")?.guildMaster, "헬름");
  assert.equal(getVoyageTarget("asciia")?.guildMaster, "마르카");
  assert.equal(getVoyageTarget("boolia")?.guildMaster, "아르킴");
  assert.equal(getVoyageTarget("logica")?.guildMaster, "케플러");
  assert.equal(getVoyageTarget("langlia")?.guildMaster, "아리아");

  assert.equal(getVoyageTarget("unknown-planet"), null);
  assert.equal(getVoyageTarget(null), null);
  assert.equal(getVoyageTarget(undefined), null);
});

test("FIRST_VOYAGE_SCENES has 6 scenes and SHORT_VOYAGE_SCENES has 3 scenes with accurate branching", () => {
  assert.equal(FIRST_VOYAGE_STORAGE_KEY, "compaz_rekcah_first_voyage_done");

  assert.equal(FIRST_VOYAGE_SCENES.length, 6);
  assert.deepEqual(
    FIRST_VOYAGE_SCENES.map((s) => s.id),
    [
      "expedition-complete",
      "boarding",
      "departure",
      "constellation",
      "warp-gate",
      "arrival",
    ],
  );

  // Scene 2 must feature Pingu's signature line & Pully's ice sled per 12-voyage.md
  const boardingScene = FIRST_VOYAGE_SCENES[1]!;
  assert.match(boardingScene.companionLine ?? "", /삐약! 저도 갈래요!/);
  assert.match(boardingScene.description, /얼음 썰매/);

  assert.equal(SHORT_VOYAGE_SCENES.length, 3);
  assert.deepEqual(
    SHORT_VOYAGE_SCENES.map((s) => s.id),
    ["constellation", "warp-gate", "arrival"],
  );
  assert.deepEqual(
    SHORT_VOYAGE_SCENES.map((s) => s.step),
    [1, 2, 3],
  );

  assert.equal(getVoyageScenes(false).length, 6);
  assert.equal(getVoyageScenes(true).length, 3);
  assert.equal(getVoyageScenes(false), FIRST_VOYAGE_SCENES);
  assert.equal(getVoyageScenes(true), SHORT_VOYAGE_SCENES);
});

test("EARTH_POLAR_BASES links North Pole Git (/git) and South Pole Ping9 (ping9.compazplay.com)", () => {
  assert.equal(EARTH_POLAR_BASES.length, 2);
  const north = EARTH_POLAR_BASES.find((b) => b.id === "north-pole-git");
  const south = EARTH_POLAR_BASES.find((b) => b.id === "south-pole-ping9");
  assert.equal(north?.href, "/git");
  assert.equal(north?.external, false);
  assert.equal(south?.href, "https://ping9.compazplay.com");
  assert.equal(south?.external, true);
});

test("VOYAGE_PLANET_TARGETS defines all 6 planet mascots with standardized transparent PNG paths and storyboard greetings", () => {
  const expectedMascots: Record<
    VoyagePlanetKey,
    { id: string; name: string; image: string }
  > = {
    secura: {
      id: "shelby",
      name: "쉘비",
      image: "/images/mascots/mascot-shelby.png",
    },
    hexaris: {
      id: "hexy",
      name: "헥시",
      image: "/images/mascots/mascot-hexy.png",
    },
    asciia: {
      id: "styley",
      name: "스타일리",
      image: "/images/mascots/mascot-styley.png",
    },
    boolia: {
      id: "stacky",
      name: "스태키",
      image: "/images/mascots/mascot-stacky.png",
    },
    logica: {
      id: "query",
      name: "쿼리",
      image: "/images/mascots/mascot-query.png",
    },
    langlia: {
      id: "llama",
      name: "라마",
      image: "/images/mascots/mascot-llama.png",
    },
  };

  for (const target of VOYAGE_PLANET_TARGETS) {
    const expected = expectedMascots[target.key];
    assert.equal(target.mascot.id, expected.id);
    assert.equal(target.mascot.name, expected.name);
    assert.equal(target.mascot.image, expected.image);
    assert.ok(target.mascot.species.length > 0);
    assert.ok(target.mascot.greeting.length > 10);
  }
});

test("REKCAH_CREW_ROSTER defines all 8 partners with valid unlock sources, mascot paths, and boarding lines", () => {
  assert.equal(REKCAH_CREW_ROSTER.length, 8);
  assert.deepEqual(
    REKCAH_CREW_ROSTER.map((m) => m.id),
    ["pingu", "pully", "shelby", "hexy", "styley", "stacky", "query", "llama"],
  );
  assert.deepEqual(
    REKCAH_CREW_ROSTER.map((m) => m.unlockSource),
    ["earth", "earth", "security", "infra", "frontend", "fullstack", "data", "ai"],
  );

  for (const member of REKCAH_CREW_ROSTER) {
    assert.equal(member.image, `/images/mascots/mascot-${member.id}.png`);
    assert.ok(member.name.length > 0);
    assert.ok(member.species.length > 0);
    assert.ok(member.planetName.length > 0);
    assert.ok(member.boardingLine.length > 10);
  }

  assert.equal(getCrewMemberByPlanetKey("secura")?.id, "shelby");
  assert.equal(getCrewMemberByPlanetKey("langlia")?.id, "llama");
  assert.equal(getCrewMemberByGuildKey("infra")?.id, "hexy");
  assert.equal(getCrewMemberByGuildKey("data")?.id, "query");
  assert.equal(getCrewMemberByGuildKey("unknown"), null);
});

test("computeRekcahCrew progresses from 0/8 -> 2/8 (earth) -> 3/8 (+1 planet) -> 8/8 full crew", () => {
  const empty = computeRekcahCrew({
    earthCompleted: false,
    masteredGuildKeys: [],
  });
  assert.equal(empty.boardedCount, 0);
  assert.equal(empty.totalCount, 8);
  assert.equal(empty.waitingCrew.length, 8);
  assert.equal(empty.isFullCrew, false);

  const afterEarth = computeRekcahCrew({
    earthCompleted: true,
    masteredGuildKeys: [],
  });
  assert.equal(afterEarth.boardedCount, 2);
  assert.deepEqual(
    afterEarth.boardedCrew.map((m) => m.id),
    ["pingu", "pully"],
  );
  assert.equal(afterEarth.waitingCrew.length, 6);
  assert.equal(afterEarth.isFullCrew, false);

  const afterOnePlanet = computeRekcahCrew({
    earthCompleted: true,
    masteredGuildKeys: ["security"],
  });
  assert.equal(afterOnePlanet.boardedCount, 3);
  assert.deepEqual(
    afterOnePlanet.boardedCrew.map((m) => m.id),
    ["pingu", "pully", "shelby"],
  );
  assert.equal(afterOnePlanet.isFullCrew, false);

  const fullCrew = computeRekcahCrew({
    earthCompleted: true,
    masteredGuildKeys: ["security", "infra", "frontend", "fullstack", "data", "ai"],
  });
  assert.equal(fullCrew.boardedCount, 8);
  assert.equal(fullCrew.totalCount, 8);
  assert.equal(fullCrew.waitingCrew.length, 0);
  assert.equal(fullCrew.isFullCrew, true);

  assert.deepEqual(
    extractMasteredGuildKeys({
      memberships: {
        security: { rank: "artisan" },
        infra: { rank: "journeyman" },
        ai: { rank: "artisan" },
        invalid: { rank: "artisan" },
      },
    }),
    ["security", "ai"],
  );
});

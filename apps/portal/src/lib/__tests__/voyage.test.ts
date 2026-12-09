import test from "node:test";
import assert from "node:assert/strict";
import {
  FIRST_VOYAGE_SCENES,
  FIRST_VOYAGE_STORAGE_KEY,
  getVoyageScenes,
  getVoyageTarget,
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
  assert.equal(getVoyageTarget("langlia")?.arrivalUrl, "/langlia");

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

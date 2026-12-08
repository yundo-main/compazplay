import test from "node:test";
import assert from "node:assert/strict";
import {
  ARTISAN_EXAM_BANK,
  ARTISAN_EXAM_PASSING_SCORE,
  ARTISAN_EXAM_QUESTIONS_PER_GUILD,
  computeExplorerRank,
  EXPLORER_RANKS,
  getArtisanExamQuestions,
  getGuildQuestsByGuild,
  gradeArtisanExam,
  GUILD_DIRECTORY,
  GUILD_QUEST_CATALOG,
  GUILD_RANKS,
  type GuildHallKey,
} from "../guild-hall.ts";

test("EXPLORER_RANKS defines 5 tiers in exact storyboard order", () => {
  assert.equal(EXPLORER_RANKS.length, 5);
  assert.deepEqual(
    EXPLORER_RANKS.map((r) => r.key),
    ["wanderer", "traveler", "explorer", "pioneer", "cartographer"],
  );
  assert.deepEqual(
    EXPLORER_RANKS.map((r) => r.name),
    ["나그네", "여행자", "탐험가", "개척자", "지도 제작자"],
  );
});

test("GUILD_RANKS defines 3 guild certification tiers (견습 · 기능공 · 장인)", () => {
  assert.equal(GUILD_RANKS.length, 3);
  assert.deepEqual(
    GUILD_RANKS.map((r) => r.key),
    ["apprentice", "journeyman", "artisan"],
  );
  assert.deepEqual(
    GUILD_RANKS.map((r) => r.name),
    ["견습", "기능공", "장인"],
  );
});

test("computeExplorerRank accurately evaluates all 5 explorer rank tiers", () => {
  // Tier 1: wanderer
  assert.equal(
    computeExplorerRank({
      earthCertEarned: false,
      completedGuildQuests: 0,
      artisanGuildsCount: 0,
    }),
    "wanderer",
  );

  // Tier 2: traveler (earth cert earned or 1 quest)
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 0,
      artisanGuildsCount: 0,
    }),
    "traveler",
  );
  assert.equal(
    computeExplorerRank({
      earthCertEarned: false,
      completedGuildQuests: 1,
      artisanGuildsCount: 0,
    }),
    "traveler",
  );

  // Tier 3: explorer (2~3 completed guild quests)
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 2,
      artisanGuildsCount: 0,
    }),
    "explorer",
  );
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 3,
      artisanGuildsCount: 0,
    }),
    "explorer",
  );

  // Tier 4: pioneer (4+ quests or 1+ artisan cert)
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 4,
      artisanGuildsCount: 0,
    }),
    "pioneer",
  );
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 1,
      artisanGuildsCount: 1,
    }),
    "pioneer",
  );
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 5,
      artisanGuildsCount: 3,
    }),
    "pioneer",
  );

  // Tier 5: cartographer (3+ artisan certs AND 6+ completed quests)
  assert.equal(
    computeExplorerRank({
      earthCertEarned: true,
      completedGuildQuests: 6,
      artisanGuildsCount: 3,
    }),
    "cartographer",
  );
});

test("6 guilds have complete catalog: 12 unique quests (2 per guild) and 30 unique exam questions (5 per guild)", () => {
  const expectedGuilds: GuildHallKey[] = [
    "security",
    "infra",
    "frontend",
    "fullstack",
    "data",
    "ai",
  ];
  assert.equal(GUILD_DIRECTORY.length, 6);
  assert.deepEqual(
    GUILD_DIRECTORY.map((g) => g.key),
    expectedGuilds,
  );

  // 12 unique quests, 2 per guild
  assert.equal(GUILD_QUEST_CATALOG.length, 12);
  const questSlugs = new Set(GUILD_QUEST_CATALOG.map((q) => q.slug));
  assert.equal(questSlugs.size, 12);

  // 30 unique exam questions, 5 per guild
  assert.equal(ARTISAN_EXAM_BANK.length, 30);
  const questionIds = new Set(ARTISAN_EXAM_BANK.map((q) => q.id));
  assert.equal(questionIds.size, 30);

  for (const guildKey of expectedGuilds) {
    const quests = getGuildQuestsByGuild(guildKey);
    assert.equal(quests.length, 2, `${guildKey} should have 2 quests`);
    for (const q of quests) {
      assert.ok(q.title.length > 0);
      assert.ok(q.summary.length > 0);
      assert.ok(q.deliverable.length > 0);
      assert.ok(q.continentName.length > 0);
    }

    const questions = getArtisanExamQuestions(guildKey);
    assert.equal(
      questions.length,
      ARTISAN_EXAM_QUESTIONS_PER_GUILD,
      `${guildKey} should have 5 exam questions`,
    );
    for (const q of questions) {
      assert.equal(q.choices.length, 4);
      assert.ok(q.correctIndex >= 0 && q.correctIndex <= 3);
      assert.ok(q.explanation.length > 0);
    }
  }
});

test("gradeArtisanExam passes at 4/5 (80%) or 5/5 (100%) and fails at 3/5 (60%) or below", () => {
  const guildKey: GuildHallKey = "security";
  const questions = getArtisanExamQuestions(guildKey);
  const allCorrect = questions.map((q) => q.correctIndex);

  // 5/5 -> pass (100%)
  const perfect = gradeArtisanExam(guildKey, allCorrect);
  assert.equal(perfect.total, 5);
  assert.equal(perfect.correctCount, 5);
  assert.equal(perfect.scorePercent, 100);
  assert.equal(perfect.passed, true);
  assert.equal(perfect.passingCount, ARTISAN_EXAM_PASSING_SCORE);
  assert.equal(perfect.details.every((d) => d.isCorrect), true);

  // 4/5 -> pass (80%) using Record<questionId, index>
  const fourCorrectRecord: Record<string, number> = {};
  questions.forEach((q, idx) => {
    fourCorrectRecord[q.id] = idx === 0 ? ((q.correctIndex + 1) % 4) : q.correctIndex;
  });
  const fourOfFive = gradeArtisanExam(guildKey, fourCorrectRecord);
  assert.equal(fourOfFive.correctCount, 4);
  assert.equal(fourOfFive.scorePercent, 80);
  assert.equal(fourOfFive.passed, true);
  assert.equal(fourOfFive.details[0]?.isCorrect, false);

  // 3/5 -> fail (60%)
  const threeCorrect = questions.map((q, idx) =>
    idx < 2 ? ((q.correctIndex + 1) % 4) : q.correctIndex,
  );
  const threeOfFive = gradeArtisanExam(guildKey, threeCorrect);
  assert.equal(threeOfFive.correctCount, 3);
  assert.equal(threeOfFive.scorePercent, 60);
  assert.equal(threeOfFive.passed, false);

  // Empty answers -> 0/5 fail
  const empty = gradeArtisanExam(guildKey, {});
  assert.equal(empty.correctCount, 0);
  assert.equal(empty.scorePercent, 0);
  assert.equal(empty.passed, false);
});

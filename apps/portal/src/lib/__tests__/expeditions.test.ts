import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDefaultExpeditionProfile,
  DEFAULT_BANNER_COLOR,
  DEFAULT_BANNER_CREST,
  EXPEDITION_BANNER_COLORS,
  EXPEDITION_CRESTS,
  EXPEDITION_GOAL_CRESTS,
  fetchExpeditionProfiles,
  fetchMyExpeditions,
  getBannerColorPreset,
  getCrestPreset,
  getGoalCrestPreset,
  joinExpeditionByCode,
  normalizeMusterCode,
  sanitizeBannerColor,
  sanitizeBannerCrest,
  sanitizeGoalCrests,
  saveExpeditionProfile,
} from "../expeditions.ts";

test("normalizeMusterCode trims, lowercases, and keeps only ASCII alphanumerics", () => {
  assert.equal(normalizeMusterCode("  AB-12 3C  "), "ab123c");
  assert.equal(normalizeMusterCode("K7M9_P2!"), "k7m9p2");
  assert.equal(normalizeMusterCode("집결-Code 2026"), "code2026");
  assert.equal(normalizeMusterCode("   ---   "), "");
});

test("EXPEDITION_CRESTS defines all 6 required heraldic crests", () => {
  assert.equal(EXPEDITION_CRESTS.length, 6);
  const ids = EXPEDITION_CRESTS.map((c) => c.id);
  assert.deepEqual(ids, [
    "compass",
    "astrolabe",
    "anchor",
    "shield",
    "star",
    "quill",
  ]);
  for (const crest of EXPEDITION_CRESTS) {
    assert.ok(crest.label.length > 0);
    assert.equal(crest.iconKey, crest.id);
    assert.ok(crest.symbol.length > 0);
    assert.ok(crest.description.length > 5);
  }
  assert.equal(getCrestPreset("astrolabe").label, "혼천의");
});

test("EXPEDITION_BANNER_COLORS defines all 6 medieval banner colors with exact hexes", () => {
  assert.equal(EXPEDITION_BANNER_COLORS.length, 6);
  const hexes = EXPEDITION_BANNER_COLORS.map((c) => c.hex.toLowerCase());
  assert.deepEqual(hexes, [
    "#b8873c",
    "#2e7d6b",
    "#2b4c7e",
    "#8c3b3b",
    "#5a6e3a",
    "#5d4270",
  ]);
  assert.equal(getBannerColorPreset("#2E7D6B").label, "파티나");
  assert.equal(getBannerColorPreset("#000000").hex, DEFAULT_BANNER_COLOR);
});

test("EXPEDITION_GOAL_CRESTS defines dawn, voyage, and constellation crests", () => {
  assert.equal(EXPEDITION_GOAL_CRESTS.length, 3);
  assert.deepEqual(
    EXPEDITION_GOAL_CRESTS.map((g) => g.id),
    ["dawn", "voyage", "constellation"]
  );
  assert.equal(getGoalCrestPreset("dawn")?.label, "여명의 문장");
  assert.equal(getGoalCrestPreset("voyage")?.label, "항해의 문장");
  assert.equal(getGoalCrestPreset("constellation")?.label, "성좌의 문장");
});

test("sanitizers reject invalid values and deduplicate goal crests", () => {
  assert.equal(sanitizeBannerCrest("anchor"), "anchor");
  assert.equal(sanitizeBannerCrest("neon-laser"), DEFAULT_BANNER_CREST);
  assert.equal(sanitizeBannerColor("#8C3B3B"), "#8c3b3b");
  assert.equal(sanitizeBannerColor("#ff00ff"), DEFAULT_BANNER_COLOR);
  assert.deepEqual(
    sanitizeGoalCrests(["dawn", "invalid", "voyage", "dawn", 123]),
    ["dawn", "voyage"]
  );

  const def = buildDefaultExpeditionProfile("cls-1");
  assert.equal(def.classId, "cls-1");
  assert.equal(def.bannerColor, DEFAULT_BANNER_COLOR);
  assert.equal(def.bannerCrest, DEFAULT_BANNER_CREST);
  assert.deepEqual(def.goalCrests, []);
});

test("Supabase expedition helpers gracefully fallback when Supabase env is unconfigured", async () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const prevKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  try {
    const mine = await fetchMyExpeditions();
    assert.deepEqual(mine.expeditions, []);
    assert.equal(mine.fallbackMode, "unconfigured");
    assert.equal(mine.error, null);

    const shortJoin = await joinExpeditionByCode("ab");
    assert.equal(shortJoin.ok, false);
    assert.ok(shortJoin.error?.includes("4자"));

    const unconfJoin = await joinExpeditionByCode("ab12cd");
    assert.equal(unconfJoin.ok, false);
    assert.ok(unconfJoin.error?.includes("미리보기"));

    const profiles = await fetchExpeditionProfiles(["cls-1"]);
    assert.equal(profiles.size, 0);

    const saved = await saveExpeditionProfile("cls-1", {
      bannerColor: "#2e7d6b",
      bannerCrest: "anchor",
      motto: "끝까지 함께",
      goalCrests: ["dawn"],
    });
    assert.equal(saved.ok, false);
  } finally {
    if (prevUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    if (prevKey !== undefined)
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = prevKey;
  }
});

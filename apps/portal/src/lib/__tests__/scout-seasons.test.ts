import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeSeasonAwardBadge,
  isMissingScoutSeasonError,
  loadScoutSeasons,
  resolveAwardBadgeInfo,
  SCOUT_AWARD_BADGES,
  settleScoutSeason,
} from "../scout-seasons.ts";

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

test("computeSeasonAwardBadge maps ranks 1, 2, 3, and 4+ cleanly with zero emojis", () => {
  const first = computeSeasonAwardBadge(1);
  assert.equal(first.code, "gold_compass");
  assert.equal(first.label, "황금 나침반");
  assert.equal(first.rankLabel, "1위");

  const second = computeSeasonAwardBadge(2);
  assert.equal(second.code, "silver_astrolabe");
  assert.equal(second.label, "은빛 아스트롤라베");
  assert.equal(second.rankLabel, "2위");

  const third = computeSeasonAwardBadge(3);
  assert.equal(third.code, "bronze_sextant");
  assert.equal(third.label, "청동 육분의");
  assert.equal(third.rankLabel, "3위");

  const fourth = computeSeasonAwardBadge(4);
  assert.equal(fourth.code, "vanguard_ribbon");
  assert.equal(fourth.label, "원정 완주 리본");

  // Non-positive or invalid ranks fall back safely to vanguard_ribbon
  assert.equal(computeSeasonAwardBadge(0).code, "vanguard_ribbon");
  assert.equal(computeSeasonAwardBadge(-3).code, "vanguard_ribbon");
  assert.equal(computeSeasonAwardBadge(Number.NaN).code, "vanguard_ribbon");

  for (const badge of Object.values(SCOUT_AWARD_BADGES)) {
    assert.equal(EMOJI_REGEX.test(badge.label), false);
    assert.equal(EMOJI_REGEX.test(badge.description), false);
  }

  assert.equal(resolveAwardBadgeInfo("gold_compass", 3).code, "gold_compass");
  assert.equal(resolveAwardBadgeInfo("unknown_badge", 2).code, "silver_astrolabe");
});

test("isMissingScoutSeasonError detects 42P01, 42883, PGRST205, PGRST202, and schema cache errors", () => {
  assert.equal(isMissingScoutSeasonError({ code: "42P01", message: "relation does not exist" }), true);
  assert.equal(isMissingScoutSeasonError({ code: "42883", message: "function does not exist" }), true);
  assert.equal(isMissingScoutSeasonError({ code: "PGRST205", message: "schema cache" }), true);
  assert.equal(isMissingScoutSeasonError({ code: "PGRST202", message: "Could not find the function" }), true);
  assert.equal(isMissingScoutSeasonError({ code: "23505", message: "duplicate key value" }), false);
  assert.equal(isMissingScoutSeasonError(null), false);
});

test("loadScoutSeasons falls back gracefully when migration 022 is missing (42P01)", async () => {
  const mockSupabase = {
    from() {
      return {
        select() {
          return {
            order: async () => ({
              data: null,
              error: {
                code: "42P01",
                message: 'relation "public.portal_scout_seasons" does not exist',
              },
            }),
          };
        },
      };
    },
  } as unknown as SupabaseClient;

  const result = await loadScoutSeasons(mockSupabase);
  assert.equal(result.migrationRequired, true);
  assert.equal(result.error, null);
  assert.deepEqual(result.seasons, []);
});

test("loadScoutSeasons hydrates seasons and attaches sorted awards with badge metadata", async () => {
  const mockSupabase = {
    from(table: string) {
      if (table === "portal_scout_seasons") {
        return {
          select() {
            return {
              order: async () => ({
                data: [
                  {
                    id: "season-1",
                    season_key: "2026-S1",
                    title: "2026 시즌 1 · 비나리아 원정 리그",
                    status: "settled",
                    starts_at: "2026-03-01T00:00:00Z",
                    ends_at: "2026-06-30T23:59:59Z",
                    settled_at: "2026-07-01T00:00:00Z",
                    settled_by: "admin-1",
                    created_at: "2026-03-01T00:00:00Z",
                  },
                ],
                error: null,
              }),
            };
          },
        };
      }
      if (table === "portal_scout_season_awards") {
        return {
          select() {
            return {
              in() {
                return {
                  order: async () => ({
                    data: [
                      {
                        id: "award-1",
                        season_id: "season-1",
                        party_id: "party-alpha",
                        class_id: "class-1",
                        rank: 1,
                        avg_score: "142.50",
                        award_badge: "gold_compass",
                        created_at: "2026-07-01T00:00:00Z",
                      },
                      {
                        id: "award-2",
                        season_id: "season-1",
                        party_id: "party-beta",
                        class_id: "class-1",
                        rank: 2,
                        avg_score: 118.25,
                        award_badge: "silver_astrolabe",
                        created_at: "2026-07-01T00:00:00Z",
                      },
                    ],
                    error: null,
                  }),
                };
              },
            };
          },
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
  } as unknown as SupabaseClient;

  const result = await loadScoutSeasons(mockSupabase);
  assert.equal(result.migrationRequired, false);
  assert.equal(result.error, null);
  assert.equal(result.seasons.length, 1);
  assert.equal(result.seasons[0].seasonKey, "2026-S1");
  assert.equal(result.seasons[0].awards.length, 2);
  assert.equal(result.seasons[0].awards[0].avgScore, 142.5);
  assert.equal(result.seasons[0].awards[0].badgeInfo.code, "gold_compass");
  assert.equal(result.seasons[0].awards[1].badgeInfo.code, "silver_astrolabe");
});

test("settleScoutSeason validates input, handles 42883/42P01 fallback, and parses RPC summary", async () => {
  const emptyResult = await settleScoutSeason({} as SupabaseClient, "   ");
  assert.equal(emptyResult.ok, false);
  assert.equal(emptyResult.migrationRequired, false);
  assert.ok(emptyResult.error);

  const missingRpcMock = {
    rpc: async () => ({
      data: null,
      error: {
        code: "42P01",
        message: 'relation "public.portal_scout_seasons" does not exist',
      },
    }),
  } as unknown as SupabaseClient;

  const fallbackResult = await settleScoutSeason(missingRpcMock, "2026-S1");
  assert.equal(fallbackResult.ok, false);
  assert.equal(fallbackResult.migrationRequired, true);
  assert.equal(fallbackResult.summary, null);

  let capturedArgs: Record<string, unknown> | null = null;
  const successMock = {
    rpc: async (_fn: string, args: Record<string, unknown>) => {
      capturedArgs = args;
      return {
        data: {
          season_id: "season-1",
          season_key: "2026-S1",
          title: "2026 시즌 1 · 비나리아 원정 리그",
          status: "settled",
          settled_at: "2026-07-01T00:00:00Z",
          settled_by: "admin-1",
          award_count: 3,
          class_count: 1,
        },
        error: null,
      };
    },
  } as unknown as SupabaseClient;

  const okResult = await settleScoutSeason(successMock, " 2026-S1 ");
  assert.deepEqual(capturedArgs, { p_season_key: "2026-S1" });
  assert.equal(okResult.ok, true);
  assert.equal(okResult.migrationRequired, false);
  assert.equal(okResult.error, null);
  assert.equal(okResult.summary?.seasonKey, "2026-S1");
  assert.equal(okResult.summary?.awardCount, 3);
  assert.equal(okResult.summary?.classCount, 1);
  assert.equal(okResult.summary?.status, "settled");
});

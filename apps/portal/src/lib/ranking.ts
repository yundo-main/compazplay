"use client";

import { createClient } from "@/lib/supabase/client";
import type { GuildKey } from "@compazplay/registry";

export interface IndividualRankEntry {
  readonly rankPosition: number;
  readonly userId: string;
  readonly displayName: string;
  readonly rankCode: string;
  readonly primaryGuild: GuildKey | null;
  readonly sanctuaryTier: string;
  readonly sanctuaryStars: number;
  readonly isGrandmaster: boolean;
  readonly lessonCount: number;
  readonly roadmapStepCount: number;
  readonly totalScore: number;
}

export interface GuildRankEntry {
  readonly rankPosition: number;
  readonly guildKey: GuildKey;
  readonly memberCount: number;
  readonly certifiedCount: number;
  readonly totalScore: number;
  readonly avgScore: number;
  readonly topMemberName: string | null;
}

export interface GuildMemberRankEntry {
  readonly rankPosition: number;
  readonly userId: string;
  readonly displayName: string;
  readonly sanctuaryTier: string;
  readonly sanctuaryStars: number;
  readonly isGrandmaster: boolean;
  readonly memberScore: number;
}

const VALID_GUILD_KEYS = new Set<GuildKey>([
  "infra",
  "security",
  "frontend",
  "fullstack",
  "data",
  "ai",
]);

/** 구 DB 레코드("data-ai")를 포함해 안전하게 6대 길드 키로 정규화합니다. */
export function normalizeGuildKey(raw: unknown): GuildKey | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  if (s === "data-ai") return "data";
  return VALID_GUILD_KEYS.has(s as GuildKey) ? (s as GuildKey) : null;
}

export const RANK_CODE_LABELS: Record<string, string> = {
  wanderer: "나그네",
  traveler: "여행자",
  explorer: "탐험가",
  pioneer: "개척자",
  cartographer: "지도 제작자",
};

export function formatGuildCertLabel(
  tier: string,
  stars: number,
  isGrandmaster: boolean
): string {
  if (isGrandmaster) return "그랜드마스터";
  if (tier === "master") return `마스터 ★${Math.max(1, Math.min(3, stars || 1))}`;
  if (tier === "artisan") return "장인";
  if (tier === "member") return "정회원";
  return "견습";
}

export async function fetchIndividualLeaderboard(limit = 50): Promise<{
  items: IndividualRankEntry[];
  myUserId: string | null;
  error: string | null;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data, error } = await supabase.rpc("get_individual_leaderboard", {
    limit_count: limit,
  });
  if (error) {
    return { items: [], myUserId: user?.id ?? null, error: error.message };
  }
  const items = ((data as Array<Record<string, unknown>> | null) ?? []).map((r) => ({
    rankPosition: Number(r.rank_position ?? 0),
    userId: String(r.user_id),
    displayName: String(r.display_name ?? "탐험가"),
    rankCode: String(r.rank_code ?? "wanderer"),
    primaryGuild: normalizeGuildKey(r.primary_guild),
    sanctuaryTier: String(r.sanctuary_tier ?? "novice"),
    sanctuaryStars: Number(r.sanctuary_stars ?? 0),
    isGrandmaster: Boolean(r.is_grandmaster),
    lessonCount: Number(r.lesson_count ?? 0),
    roadmapStepCount: Number(r.roadmap_step_count ?? 0),
    totalScore: Number(r.total_score ?? 0),
  }));
  return { items, myUserId: user?.id ?? null, error: null };
}

export async function fetchGuildLeaderboard(): Promise<{
  items: GuildRankEntry[];
  error: string | null;
}> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_guild_leaderboard");
  if (error) {
    return { items: [], error: error.message };
  }
  const items = ((data as Array<Record<string, unknown>> | null) ?? [])
    .map((r) => {
      const guildKey = normalizeGuildKey(r.guild_key);
      if (!guildKey) return null;
      return {
        rankPosition: Number(r.rank_position ?? 0),
        guildKey,
        memberCount: Number(r.member_count ?? 0),
        certifiedCount: Number(r.certified_count ?? 0),
        totalScore: Number(r.total_score ?? 0),
        avgScore: Number(r.avg_score ?? 0),
        topMemberName: r.top_member_name ? String(r.top_member_name) : null,
      };
    })
    .filter((item): item is GuildRankEntry => item !== null);
  return { items, error: null };
}

export async function fetchGuildMemberLeaderboard(
  guildKey: GuildKey,
  limit = 30
): Promise<GuildMemberRankEntry[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_guild_member_leaderboard", {
    target_guild: guildKey,
    limit_count: limit,
  });
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    rankPosition: Number(r.rank_position ?? 0),
    userId: String(r.user_id),
    displayName: String(r.display_name ?? "탐험가"),
    sanctuaryTier: String(r.sanctuary_tier ?? "novice"),
    sanctuaryStars: Number(r.sanctuary_stars ?? 0),
    isGrandmaster: Boolean(r.is_grandmaster),
    memberScore: Number(r.member_score ?? 0),
  }));
}

export async function joinCompazGuild(guildKey: GuildKey): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc("join_compaz_guild", {
    target_guild: guildKey,
  });
  return error ? error.message : null;
}

export async function adminUpdateGuildCertification(params: {
  userId: string;
  guildKey: GuildKey;
  sanctuaryTier: "novice" | "member" | "artisan" | "master";
  sanctuaryStars: number;
  isGrandmaster: boolean;
  bonusScore?: number;
}): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error: guildErr } = await supabase
    .from("portal_guild_memberships")
    .upsert(
      {
        user_id: params.userId,
        guild_key: params.guildKey,
        sanctuary_tier: params.sanctuaryTier,
        sanctuary_stars: params.sanctuaryTier === "master" ? params.sanctuaryStars : 0,
        is_grandmaster: params.isGrandmaster,
        evaluated_by: user?.id ?? null,
        certified_at:
          params.sanctuaryTier === "artisan" ||
          params.sanctuaryTier === "master" ||
          params.isGrandmaster
            ? new Date().toISOString()
            : null,
      },
      { onConflict: "user_id,guild_key" }
    );
  if (guildErr) return guildErr.message;

  if (typeof params.bonusScore === "number") {
    const { error: profErr } = await supabase
      .from("portal_explorer_profiles")
      .upsert(
        {
          user_id: params.userId,
          bonus_score: params.bonusScore,
        },
        { onConflict: "user_id" }
      );
    if (profErr) return profErr.message;
  }

  return null;
}

import type { SupabaseClient } from "@supabase/supabase-js";

export const SCOUT_SEASON_STATUSES = ["active", "settled", "archived"] as const;
export type ScoutSeasonStatus = (typeof SCOUT_SEASON_STATUSES)[number];

export const SCOUT_AWARD_BADGE_CODES = [
  "gold_compass",
  "silver_astrolabe",
  "bronze_sextant",
  "vanguard_ribbon",
] as const;
export type ScoutAwardBadgeCode = (typeof SCOUT_AWARD_BADGE_CODES)[number];

export interface ScoutAwardBadgeInfo {
  readonly code: ScoutAwardBadgeCode;
  readonly label: string;
  readonly englishLabel: string;
  readonly rankLabel: string;
  readonly description: string;
}

export const SCOUT_AWARD_BADGES: Readonly<Record<ScoutAwardBadgeCode, ScoutAwardBadgeInfo>> = {
  gold_compass: {
    code: "gold_compass",
    label: "황금 나침반",
    englishLabel: "Gold Compass",
    rankLabel: "1위",
    description: "시즌 원정대 리그 최우수 정찰대에 수여되는 황금 나침반 휘장입니다.",
  },
  silver_astrolabe: {
    code: "silver_astrolabe",
    label: "은빛 아스트롤라베",
    englishLabel: "Silver Astrolabe",
    rankLabel: "2위",
    description: "시즌 원정대 리그 2위 정찰대에 수여되는 은빛 천측의 휘장입니다.",
  },
  bronze_sextant: {
    code: "bronze_sextant",
    label: "청동 육분의",
    englishLabel: "Bronze Sextant",
    rankLabel: "3위",
    description: "시즌 원정대 리그 3위 정찰대에 수여되는 청동 항해 휘장입니다.",
  },
  vanguard_ribbon: {
    code: "vanguard_ribbon",
    label: "원정 완주 리본",
    englishLabel: "Vanguard Ribbon",
    rankLabel: "참가상",
    description: "시즌 항해를 완주한 정찰대에 수여되는 기념 리본입니다.",
  },
} as const;

export interface ScoutSeasonAwardRecord {
  readonly id: string;
  readonly seasonId: string;
  readonly partyId: string;
  readonly classId: string | null;
  readonly rank: number;
  readonly avgScore: number;
  readonly awardBadge: string;
  readonly badgeInfo: ScoutAwardBadgeInfo;
  readonly createdAt: string;
}

export interface ScoutSeasonRecord {
  readonly id: string;
  readonly seasonKey: string;
  readonly title: string;
  readonly status: ScoutSeasonStatus;
  readonly startsAt: string;
  readonly endsAt: string | null;
  readonly settledAt: string | null;
  readonly settledBy: string | null;
  readonly createdAt: string;
  readonly awards: readonly ScoutSeasonAwardRecord[];
}

export interface LoadScoutSeasonsResult {
  readonly seasons: readonly ScoutSeasonRecord[];
  readonly migrationRequired: boolean;
  readonly error: string | null;
}

export interface ScoutSeasonSettlementSummary {
  readonly seasonId: string;
  readonly seasonKey: string;
  readonly title: string;
  readonly status: ScoutSeasonStatus;
  readonly settledAt: string;
  readonly settledBy: string | null;
  readonly awardCount: number;
  readonly classCount: number;
}

export interface SettleScoutSeasonResult {
  readonly ok: boolean;
  readonly migrationRequired: boolean;
  readonly summary: ScoutSeasonSettlementSummary | null;
  readonly error: string | null;
}

export interface SupabaseLikeError {
  readonly code?: string | null;
  readonly message?: string | null;
}

interface RawSeasonRow {
  id: string;
  season_key: string;
  title: string;
  status: string;
  starts_at: string;
  ends_at: string | null;
  settled_at: string | null;
  settled_by: string | null;
  created_at: string;
}

interface RawAwardRow {
  id: string;
  season_id: string;
  party_id: string;
  class_id: string | null;
  rank: number;
  avg_score: number | string;
  award_badge: string;
  created_at: string;
}

export function computeSeasonAwardBadge(rank: number): ScoutAwardBadgeInfo {
  if (!Number.isFinite(rank) || rank < 1) {
    return SCOUT_AWARD_BADGES.vanguard_ribbon;
  }
  const normalized = Math.floor(rank);
  if (normalized === 1) return SCOUT_AWARD_BADGES.gold_compass;
  if (normalized === 2) return SCOUT_AWARD_BADGES.silver_astrolabe;
  if (normalized === 3) return SCOUT_AWARD_BADGES.bronze_sextant;
  return SCOUT_AWARD_BADGES.vanguard_ribbon;
}

export function resolveAwardBadgeInfo(badgeCode: string, rank: number): ScoutAwardBadgeInfo {
  if (badgeCode in SCOUT_AWARD_BADGES) {
    return SCOUT_AWARD_BADGES[badgeCode as ScoutAwardBadgeCode];
  }
  return computeSeasonAwardBadge(rank);
}

export function isScoutSeasonStatus(value: unknown): value is ScoutSeasonStatus {
  return typeof value === "string" && (SCOUT_SEASON_STATUSES as readonly string[]).includes(value);
}

export function isMissingScoutSeasonError(error: SupabaseLikeError | null | undefined): boolean {
  if (!error) return false;
  const code = error.code ?? "";
  if (code === "42P01" || code === "42883" || code === "PGRST205" || code === "PGRST202") {
    return true;
  }
  const msg = error.message ?? "";
  return (
    msg.includes("does not exist") ||
    msg.includes("Could not find the table") ||
    msg.includes("Could not find the function") ||
    msg.includes("schema cache")
  );
}

function normalizeAwardRow(row: RawAwardRow): ScoutSeasonAwardRecord {
  const rank = Number.isFinite(Number(row.rank)) ? Math.max(1, Math.floor(Number(row.rank))) : 1;
  const avgScore = Number.isFinite(Number(row.avg_score)) ? Number(row.avg_score) : 0;
  return {
    id: row.id,
    seasonId: row.season_id,
    partyId: row.party_id,
    classId: row.class_id ?? null,
    rank,
    avgScore,
    awardBadge: row.award_badge,
    badgeInfo: resolveAwardBadgeInfo(row.award_badge, rank),
    createdAt: row.created_at,
  };
}

function normalizeSeasonRow(
  row: RawSeasonRow,
  awards: readonly ScoutSeasonAwardRecord[],
): ScoutSeasonRecord {
  return {
    id: row.id,
    seasonKey: row.season_key,
    title: row.title,
    status: isScoutSeasonStatus(row.status) ? row.status : "active",
    startsAt: row.starts_at,
    endsAt: row.ends_at ?? null,
    settledAt: row.settled_at ?? null,
    settledBy: row.settled_by ?? null,
    createdAt: row.created_at,
    awards,
  };
}

export async function loadScoutSeasons(
  supabase: SupabaseClient,
  options?: { readonly includeAwards?: boolean },
): Promise<LoadScoutSeasonsResult> {
  const includeAwards = options?.includeAwards ?? true;

  const { data: seasonRows, error: seasonError } = await supabase
    .from("portal_scout_seasons")
    .select("id, season_key, title, status, starts_at, ends_at, settled_at, settled_by, created_at")
    .order("starts_at", { ascending: false });

  if (seasonError) {
    if (isMissingScoutSeasonError(seasonError)) {
      return { seasons: [], migrationRequired: true, error: null };
    }
    return {
      seasons: [],
      migrationRequired: false,
      error: seasonError.message ?? "정찰대 시즌 목록을 불러오지 못했습니다.",
    };
  }

  const rawSeasons = (seasonRows ?? []) as RawSeasonRow[];
  if (rawSeasons.length === 0) {
    return { seasons: [], migrationRequired: false, error: null };
  }

  const awardsBySeason = new Map<string, ScoutSeasonAwardRecord[]>();
  if (includeAwards) {
    const seasonIds = rawSeasons.map((s) => s.id);
    const { data: awardRows, error: awardError } = await supabase
      .from("portal_scout_season_awards")
      .select("id, season_id, party_id, class_id, rank, avg_score, award_badge, created_at")
      .in("season_id", seasonIds)
      .order("rank", { ascending: true });

    if (awardError) {
      if (isMissingScoutSeasonError(awardError)) {
        return {
          seasons: rawSeasons.map((row) => normalizeSeasonRow(row, [])),
          migrationRequired: true,
          error: null,
        };
      }
      return {
        seasons: rawSeasons.map((row) => normalizeSeasonRow(row, [])),
        migrationRequired: false,
        error: awardError.message ?? "시즌 수상 기록을 불러오지 못했습니다.",
      };
    }

    for (const rawAward of (awardRows ?? []) as RawAwardRow[]) {
      const normalized = normalizeAwardRow(rawAward);
      const list = awardsBySeason.get(normalized.seasonId) ?? [];
      list.push(normalized);
      awardsBySeason.set(normalized.seasonId, list);
    }
  }

  const seasons = rawSeasons.map((row) =>
    normalizeSeasonRow(row, awardsBySeason.get(row.id) ?? []),
  );

  return { seasons, migrationRequired: false, error: null };
}

export async function settleScoutSeason(
  supabase: SupabaseClient,
  seasonKey: string,
): Promise<SettleScoutSeasonResult> {
  const trimmedKey = seasonKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      migrationRequired: false,
      summary: null,
      error: "정산할 시즌 키(season_key)를 입력해 주세요.",
    };
  }

  const { data, error } = await supabase.rpc("settle_scout_season", {
    p_season_key: trimmedKey,
  });

  if (error) {
    if (isMissingScoutSeasonError(error)) {
      return {
        ok: false,
        migrationRequired: true,
        summary: null,
        error: "시즌 정산 마이그레이션(022)이 아직 적용되지 않았습니다.",
      };
    }
    return {
      ok: false,
      migrationRequired: false,
      summary: null,
      error: error.message ?? "시즌 정산 처리 중 오류가 발생했습니다.",
    };
  }

  const payload = (data ?? {}) as Record<string, unknown>;
  const summary: ScoutSeasonSettlementSummary = {
    seasonId: typeof payload.season_id === "string" ? payload.season_id : "",
    seasonKey: typeof payload.season_key === "string" ? payload.season_key : trimmedKey,
    title: typeof payload.title === "string" ? payload.title : trimmedKey,
    status: isScoutSeasonStatus(payload.status) ? payload.status : "settled",
    settledAt:
      typeof payload.settled_at === "string" ? payload.settled_at : new Date().toISOString(),
    settledBy: typeof payload.settled_by === "string" ? payload.settled_by : null,
    awardCount: Number.isFinite(Number(payload.award_count)) ? Number(payload.award_count) : 0,
    classCount: Number.isFinite(Number(payload.class_count)) ? Number(payload.class_count) : 0,
  };

  return {
    ok: true,
    migrationRequired: false,
    summary,
    error: null,
  };
}

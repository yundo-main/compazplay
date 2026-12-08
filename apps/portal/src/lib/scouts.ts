import {
  DEFAULT_BANNER_COLOR,
  DEFAULT_BANNER_CREST,
  sanitizeBannerColor,
  sanitizeBannerCrest,
  type ExpeditionCrestId,
} from "./expeditions.ts";

export const SCOUT_MIN_MEMBERS = 3;
export const SCOUT_MAX_MEMBERS = 6;

export type ScoutTierId = "team" | "party" | "vanguard";

export interface ScoutTierInfo {
  readonly id: ScoutTierId;
  readonly stage: 1 | 2 | 3;
  readonly label: string;
  readonly englishName: string;
  readonly flagLabel: string;
  readonly minAvgFragments: number;
  readonly maxAvgFragments: number | null;
  readonly rangeLabel: string;
  readonly description: string;
}

export const SCOUT_TIERS: readonly ScoutTierInfo[] = [
  {
    id: "team",
    stage: 1,
    label: "정찰조",
    englishName: "Scout Team",
    flagLabel: "작은 정찰 깃발",
    minAvgFragments: 0,
    maxAvgFragments: 39,
    rangeLabel: "0~39 조각",
    description:
      "원정대 안에서 갓 결성된 1단계 정찰조입니다. 의뢰 완료와 정찰 기록으로 지도 조각을 모읍니다.",
  },
  {
    id: "party",
    stage: 2,
    label: "정찰대",
    englishName: "Scout Party",
    flagLabel: "정찰대 문장 깃발",
    minAvgFragments: 40,
    maxAvgFragments: 99,
    rangeLabel: "40~99 조각",
    description:
      "꾸준한 합동 탐험으로 정찰대 문장 깃발을 획득한 2단계 정찰대입니다.",
  },
  {
    id: "vanguard",
    stage: 3,
    label: "선봉대",
    englishName: "Vanguard",
    flagLabel: "해역 개척전 참가 자격 · 큰 문장 깃발",
    minAvgFragments: 100,
    maxAvgFragments: null,
    rangeLabel: "100+ 조각",
    description:
      "원정대 본대보다 앞서 해역의 안개를 걷어 내는 최정예 3단계 선봉대입니다.",
  },
] as const;

export type ScoutFragmentRuleId =
  | "quest"
  | "answer"
  | "weekly_full_participation"
  | "rank_up";

export type ScoutFragmentSourceType =
  | ScoutFragmentRuleId
  | "duel_win"
  | "manual";

export interface ScoutFragmentRule {
  readonly id: ScoutFragmentRuleId;
  readonly label: string;
  readonly pointsLabel: string;
  readonly defaultPoints: number;
  readonly minPoints: number;
  readonly maxPoints: number;
  readonly description: string;
}

export const SCOUT_FRAGMENT_RULES: readonly ScoutFragmentRule[] = [
  {
    id: "quest",
    label: "의뢰 완료",
    pointsLabel: "+10~30",
    defaultPoints: 15,
    minPoints: 10,
    maxPoints: 30,
    description:
      "정찰대원이 의뢰를 완료하면 난이도에 따라 지도 조각(+10~30)이 적립됩니다.",
  },
  {
    id: "answer",
    label: "질문 답변",
    pointsLabel: "+5",
    defaultPoints: 5,
    minPoints: 5,
    maxPoints: 5,
    description:
      "정찰 기록에서 다른 대원의 질문에 답변하면 답변 1건당 지도 조각 +5가 자동 가산됩니다.",
  },
  {
    id: "weekly_full_participation",
    label: "주간 전원 참여 보너스",
    pointsLabel: "+15",
    defaultPoints: 15,
    minPoints: 15,
    maxPoints: 15,
    description:
      "주간 단위로 정찰대원 전원이 1회 이상 활동하면 참여율 보너스 +15가 부여됩니다.",
  },
  {
    id: "rank_up",
    label: "탐험 등급 승급",
    pointsLabel: "+20",
    defaultPoints: 20,
    minPoints: 20,
    maxPoints: 20,
    description:
      "정찰대원의 탐험 등급이 한 단계 승급할 때마다 승급 보너스 +20이 적립됩니다.",
  },
] as const;

export type ScoutSeaKey =
  | "secura"
  | "hexaris"
  | "asciia"
  | "boolia"
  | "logica"
  | "langlia";

export interface ScoutSeaMeta {
  readonly key: ScoutSeaKey;
  readonly label: string;
  readonly englishName: string;
  readonly description: string;
}

export const SCOUT_SEA_KEYS: readonly ScoutSeaMeta[] = [
  {
    key: "secura",
    label: "시큐라 해",
    englishName: "Sea of Secura",
    description: "네트워크·리눅스·클라우드 인프라 탐험 해역",
  },
  {
    key: "hexaris",
    label: "헥사리스 해",
    englishName: "Sea of Hexaris",
    description: "소프트웨어 공학·아키텍처·형상 관리 해역",
  },
  {
    key: "asciia",
    label: "아스키아 해",
    englishName: "Sea of Asciia",
    description: "데이터 분석·SQL·지표 해석 해역",
  },
  {
    key: "boolia",
    label: "불리아 해",
    englishName: "Sea of Boolia",
    description: "Python·프로그래밍 기초·논리 설계 해역",
  },
  {
    key: "logica",
    label: "로지카 해",
    englishName: "Sea of Logica",
    description: "AI·머신러닝·에이전트 공학 해역",
  },
  {
    key: "langlia",
    label: "랑글리아 행성",
    englishName: "Planet Langlia",
    description: "글로벌 소통·외국어·기술 커뮤니케이션 권역",
  },
] as const;

const VALID_SEA_KEY_SET = new Set<string>(SCOUT_SEA_KEYS.map((s) => s.key));

export type ScoutNoteType = "question" | "answer" | "note";
export type ScoutDuelStatus = "active" | "completed" | "cancelled";

export interface ScoutMemberInfo {
  readonly userId: string;
  readonly displayName: string;
  readonly role: "leader" | "member";
  readonly joinedAt: string | null;
}

export interface ScoutPartySummary {
  readonly id: string;
  readonly classId: string;
  readonly name: string;
  readonly bannerColor: string;
  readonly bannerCrest: ExpeditionCrestId;
  readonly motto: string;
  readonly leaderId: string | null;
  readonly leaderName: string;
  readonly memberCount: number;
  readonly totalFragments: number;
  readonly avgFragments: number;
  readonly tier: ScoutTierInfo;
  readonly eligible: boolean;
  readonly seaFragments: Partial<Record<ScoutSeaKey, number>>;
  readonly members: ScoutMemberInfo[];
  readonly isMember: boolean;
  readonly isLeader: boolean;
  readonly createdAt: string | null;
}

export interface SeaPioneerEntry {
  readonly seaKey: ScoutSeaKey;
  readonly seaLabel: string;
  readonly englishName: string;
  readonly description: string;
  readonly fogCleared: boolean;
  readonly pioneerParty: ScoutPartySummary | null;
  readonly fragments: number;
}

export interface ScoutNoteItem {
  readonly id: string;
  readonly partyId: string;
  readonly partyName: string;
  readonly authorId: string | null;
  readonly authorName: string;
  readonly noteType: ScoutNoteType;
  readonly title: string;
  readonly content: string;
  readonly seaKey: ScoutSeaKey | null;
  readonly createdAt: string | null;
}

export interface ScoutDuelItem {
  readonly id: string;
  readonly classId: string;
  readonly challengerPartyId: string;
  readonly challengerPartyName: string;
  readonly opponentPartyId: string;
  readonly opponentPartyName: string;
  readonly questSetName: string;
  readonly wagerFragments: number;
  readonly status: ScoutDuelStatus;
  readonly winnerPartyId: string | null;
  readonly winnerPartyName: string | null;
  readonly createdAt: string | null;
  readonly completedAt: string | null;
}

export interface ExpeditionScoutLeagueData {
  readonly classId: string;
  readonly seasonLabel: string;
  readonly parties: ScoutPartySummary[];
  readonly seaPioneers: SeaPioneerEntry[];
  readonly duels: ScoutDuelItem[];
  readonly notes: ScoutNoteItem[];
  readonly myPartyId: string | null;
  readonly fallbackMode: "none" | "unconfigured" | "guest" | "fallback";
  readonly error: string | null;
}

export interface ScoutActionResult {
  readonly ok: boolean;
  readonly error: string | null;
  readonly id?: string;
}

export interface CreateScoutPartyParams {
  readonly classId: string;
  readonly name: string;
  readonly bannerColor?: string;
  readonly bannerCrest?: ExpeditionCrestId;
  readonly motto?: string;
}

export interface PostScoutNoteParams {
  readonly partyId: string;
  readonly noteType: ScoutNoteType;
  readonly title: string;
  readonly content: string;
  readonly seaKey?: ScoutSeaKey | null;
}

export interface AwardScoutFragmentsParams {
  readonly classId: string;
  readonly partyId: string;
  readonly points: number;
  readonly source: ScoutFragmentSourceType;
  readonly seaKey?: ScoutSeaKey | null;
  readonly note?: string;
}

export interface CreateScoutDuelParams {
  readonly classId: string;
  readonly challengerPartyId: string;
  readonly opponentPartyId: string;
  readonly questSetName: string;
  readonly wagerFragments: number;
}

/**
 * 정찰대 1인 평균 지도 조각을 산출합니다 (소수점 1자리 반올림).
 * memberCount <= 0 이거나 유한하지 않은 입력이면 0을 반환합니다.
 */
export function computePerMemberAverage(
  totalFragments: number,
  memberCount: number
): number {
  if (
    !Number.isFinite(totalFragments) ||
    !Number.isFinite(memberCount) ||
    memberCount <= 0
  ) {
    return 0;
  }
  const safeTotal = Math.max(0, totalFragments);
  return Math.round((safeTotal / memberCount) * 10) / 10;
}

/**
 * 1인 평균 지도 조각에 따른 정찰 단계(정찰조 · 정찰대 · 선봉대)를 반환합니다.
 */
export function computeScoutTier(avgFragments: number): ScoutTierInfo {
  const safeAvg = Number.isFinite(avgFragments) ? Math.max(0, avgFragments) : 0;
  if (safeAvg >= 100) {
    return SCOUT_TIERS[2];
  }
  if (safeAvg >= 40) {
    return SCOUT_TIERS[1];
  }
  return SCOUT_TIERS[0];
}

/**
 * 정찰대 정식 편성 인원(3~6인) 충족 여부를 판별합니다.
 */
export function isEligibleScoutParty(memberCount: number): boolean {
  return (
    Number.isInteger(memberCount) &&
    memberCount >= SCOUT_MIN_MEMBERS &&
    memberCount <= SCOUT_MAX_MEMBERS
  );
}

/**
 * 해역별 지도 조각이 가장 많은 정찰대(최소 1조각 이상)를 산출합니다.
 */
export function computeSeaPioneers(
  parties: readonly ScoutPartySummary[]
): SeaPioneerEntry[] {
  return SCOUT_SEA_KEYS.map((sea) => {
    let bestParty: ScoutPartySummary | null = null;
    let bestFragments = 0;

    for (const party of parties) {
      const raw = party.seaFragments?.[sea.key];
      const count = typeof raw === "number" && Number.isFinite(raw) ? raw : 0;
      if (count < 1) continue;

      if (
        !bestParty ||
        count > bestFragments ||
        (count === bestFragments && party.avgFragments > bestParty.avgFragments) ||
        (count === bestFragments &&
          party.avgFragments === bestParty.avgFragments &&
          party.totalFragments > bestParty.totalFragments) ||
        (count === bestFragments &&
          party.avgFragments === bestParty.avgFragments &&
          party.totalFragments === bestParty.totalFragments &&
          party.name.localeCompare(bestParty.name, "ko") < 0)
      ) {
        bestParty = party;
        bestFragments = count;
      }
    }

    return {
      seaKey: sea.key,
      seaLabel: sea.label,
      englishName: sea.englishName,
      description: sea.description,
      fogCleared: bestParty !== null,
      pioneerParty: bestParty,
      fragments: bestFragments,
    };
  });
}

export function sanitizeScoutSeaKey(raw: unknown): ScoutSeaKey | null {
  if (typeof raw === "string" && VALID_SEA_KEY_SET.has(raw)) {
    return raw as ScoutSeaKey;
  }
  return null;
}

export function sanitizeScoutNoteType(raw: unknown): ScoutNoteType {
  if (raw === "question" || raw === "answer" || raw === "note") {
    return raw;
  }
  return "note";
}

function isBrowserSupabaseAvailable(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

async function getBrowserSupabaseClient() {
  if (!isBrowserSupabaseAvailable()) return null;
  const mod = await import("./supabase/client");
  return mod.createClient();
}

function mapSeaFragments(raw: unknown): Partial<Record<ScoutSeaKey, number>> {
  const out: Partial<Record<ScoutSeaKey, number>> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return out;
  }
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const seaKey = sanitizeScoutSeaKey(k);
    const num = Number(v);
    if (seaKey && Number.isFinite(num) && num > 0) {
      out[seaKey] = num;
    }
  }
  return out;
}

function mapMemberRow(row: Record<string, unknown>): ScoutMemberInfo {
  const rawRole = String(row.role ?? "member").toLowerCase();
  return {
    userId: String(row.user_id ?? row.userId ?? ""),
    displayName: String(row.display_name ?? row.displayName ?? "탐험가"),
    role: rawRole === "leader" ? "leader" : "member",
    joinedAt: row.joined_at ? String(row.joined_at) : null,
  };
}

function mapPartyRow(
  row: Record<string, unknown>,
  fallbackClassId: string,
  currentUserId: string | null
): ScoutPartySummary {
  const membersRaw = Array.isArray(row.members)
    ? (row.members as Array<Record<string, unknown>>).map(mapMemberRow)
    : [];
  const memberCount =
    Number(row.member_count ?? row.memberCount ?? membersRaw.length) || 0;
  const totalFragments =
    Number(row.total_fragments ?? row.totalFragments ?? 0) || 0;
  const avgFragments = computePerMemberAverage(totalFragments, memberCount);
  const tier = computeScoutTier(avgFragments);
  const leaderId = row.leader_id
    ? String(row.leader_id)
    : row.leaderId
      ? String(row.leaderId)
      : null;

  const isLeader =
    typeof row.is_leader === "boolean"
      ? row.is_leader
      : Boolean(currentUserId && leaderId && currentUserId === leaderId);

  const isMember =
    typeof row.is_my_party === "boolean"
      ? row.is_my_party
      : typeof row.is_member === "boolean"
        ? row.is_member
        : isLeader ||
          Boolean(
            currentUserId && membersRaw.some((m) => m.userId === currentUserId)
          );

  return {
    id: String(row.id ?? row.party_id ?? ""),
    classId: String(row.class_id ?? row.classId ?? fallbackClassId),
    name: String(row.name ?? "이름 없는 정찰대"),
    bannerColor: sanitizeBannerColor(
      row.color ?? row.banner_color ?? row.bannerColor ?? DEFAULT_BANNER_COLOR
    ),
    bannerCrest: sanitizeBannerCrest(
      row.crest ?? row.banner_crest ?? row.bannerCrest ?? DEFAULT_BANNER_CREST
    ),
    motto: typeof row.motto === "string" ? row.motto : "",
    leaderId,
    leaderName: String(
      row.leader_name ??
        row.leaderName ??
        membersRaw.find((m) => m.role === "leader")?.displayName ??
        "정찰대장"
    ),
    memberCount,
    totalFragments,
    avgFragments,
    tier,
    eligible: isEligibleScoutParty(memberCount),
    seaFragments: mapSeaFragments(
      row.sea_totals ?? row.sea_fragments ?? row.seaFragments
    ),
    members: membersRaw,
    isMember,
    isLeader,
    createdAt: row.created_at ? String(row.created_at) : null,
  };
}

function mapNoteRow(
  row: Record<string, unknown>,
  partyNameById: Map<string, string>
): ScoutNoteItem {
  const partyId = String(row.party_id ?? row.partyId ?? "");
  return {
    id: String(row.id ?? ""),
    partyId,
    partyName: String(
      row.party_name ?? row.partyName ?? partyNameById.get(partyId) ?? "정찰대"
    ),
    authorId: row.author_id
      ? String(row.author_id)
      : row.user_id
        ? String(row.user_id)
        : null,
    authorName: String(
      row.author_name ?? row.authorName ?? row.display_name ?? "탐험가"
    ),
    noteType: sanitizeScoutNoteType(row.note_type ?? row.kind ?? row.noteType),
    title: String(row.title ?? ""),
    content: String(row.content ?? row.body ?? ""),
    seaKey: sanitizeScoutSeaKey(row.sea_key ?? row.seaKey),
    createdAt: row.created_at ? String(row.created_at) : null,
  };
}

function mapDuelRow(
  row: Record<string, unknown>,
  fallbackClassId: string,
  partyNameById: Map<string, string>
): ScoutDuelItem {
  const challengerPartyId = String(
    row.challenger_party_id ?? row.challengerPartyId ?? ""
  );
  const opponentPartyId = String(
    row.opponent_party_id ?? row.opponentPartyId ?? ""
  );
  const winnerPartyId = row.winner_party_id
    ? String(row.winner_party_id)
    : row.winnerPartyId
      ? String(row.winnerPartyId)
      : null;
  const rawStatus = String(row.status ?? "active").toLowerCase();
  const status: ScoutDuelStatus =
    rawStatus === "completed" || rawStatus === "cancelled"
      ? rawStatus
      : "active";

  return {
    id: String(row.id ?? ""),
    classId: String(row.class_id ?? row.classId ?? fallbackClassId),
    challengerPartyId,
    challengerPartyName: String(
      row.challenger_party_name ??
        row.challengerPartyName ??
        partyNameById.get(challengerPartyId) ??
        "도전 정찰대"
    ),
    opponentPartyId,
    opponentPartyName: String(
      row.opponent_party_name ??
        row.opponentPartyName ??
        partyNameById.get(opponentPartyId) ??
        "상대 정찰대"
    ),
    questSetName: String(
      row.quest_set_title ??
        row.quest_set_name ??
        row.quest_title ??
        row.questSetName ??
        "합동 의뢰 세트"
    ),
    wagerFragments:
      Number(row.wager_fragments ?? row.stake_fragments ?? row.wagerFragments ?? 0) ||
      0,
    status,
    winnerPartyId,
    winnerPartyName: winnerPartyId
      ? String(
          row.winner_party_name ??
            row.winnerPartyName ??
            partyNameById.get(winnerPartyId) ??
            "승리 정찰대"
        )
      : null,
    createdAt: row.created_at ? String(row.created_at) : null,
    completedAt: row.completed_at ? String(row.completed_at) : null,
  };
}

function buildEmptyLeague(
  classId: string,
  fallbackMode: ExpeditionScoutLeagueData["fallbackMode"],
  error: string | null = null
): ExpeditionScoutLeagueData {
  return {
    classId,
    seasonLabel: "현재 정찰 시즌",
    parties: [],
    seaPioneers: computeSeaPioneers([]),
    duels: [],
    notes: [],
    myPartyId: null,
    fallbackMode,
    error,
  };
}

function isMissingMigrationError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  const msg = error.message ?? "";
  return (
    error.code === "PGRST202" ||
    error.code === "42P01" ||
    msg.includes("Could not find the function") ||
    msg.includes("does not exist") ||
    msg.includes("schema cache")
  );
}

/**
 * 선택된 원정대(classId)의 정찰대 & 내부 리그 현황을 조회합니다.
 * DB 마이그레이션 미적용/미설정/비로그인 시에도 무중단 Fallback 데이터를 반환합니다.
 */
export async function fetchExpeditionScoutLeague(
  classId: string
): Promise<ExpeditionScoutLeagueData> {
  if (!classId) {
    return buildEmptyLeague("", "fallback", null);
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return buildEmptyLeague(classId, "unconfigured", null);
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return buildEmptyLeague(classId, "guest", null);
    }

    const rpcRes = await supabase.rpc("get_expedition_scout_league", {
      p_class_id: classId,
    });

    if (rpcRes.error) {
      if (isMissingMigrationError(rpcRes.error)) {
        return buildEmptyLeague(classId, "fallback", null);
      }
      return buildEmptyLeague(
        classId,
        "fallback",
        rpcRes.error.message || "정찰대 리그 정보를 불러오지 못했습니다."
      );
    }

    const rawPayload = (rpcRes.data ?? {}) as Record<string, unknown>;
    const rawParties = Array.isArray(rawPayload.parties)
      ? (rawPayload.parties as Array<Record<string, unknown>>)
      : [];

    const parties = rawParties
      .map((p) => mapPartyRow(p, classId, user.id))
      .filter((p) => p.id.length > 0)
      .sort((a, b) => {
        if (b.avgFragments !== a.avgFragments) {
          return b.avgFragments - a.avgFragments;
        }
        if (b.totalFragments !== a.totalFragments) {
          return b.totalFragments - a.totalFragments;
        }
        return a.name.localeCompare(b.name, "ko");
      });

    const partyNameById = new Map<string, string>(
      parties.map((p) => [p.id, p.name])
    );

    const rawNotes = Array.isArray(rawPayload.notes)
      ? (rawPayload.notes as Array<Record<string, unknown>>)
      : [];
    const notes = rawNotes
      .map((n) => mapNoteRow(n, partyNameById))
      .filter((n) => n.id.length > 0);

    const rawDuels = Array.isArray(rawPayload.duels)
      ? (rawPayload.duels as Array<Record<string, unknown>>)
      : [];
    const duels = rawDuels
      .map((d) => mapDuelRow(d, classId, partyNameById))
      .filter((d) => d.id.length > 0);

    const myPartyId =
      typeof rawPayload.my_party_id === "string" && rawPayload.my_party_id
        ? rawPayload.my_party_id
        : parties.find((p) => p.isMember)?.id ?? null;

    const seasonLabel =
      typeof rawPayload.season_label === "string" && rawPayload.season_label
        ? rawPayload.season_label
        : typeof rawPayload.season_name === "string" && rawPayload.season_name
          ? rawPayload.season_name
          : "현재 정찰 시즌";

    return {
      classId,
      seasonLabel,
      parties,
      seaPioneers: computeSeaPioneers(parties),
      duels,
      notes,
      myPartyId,
      fallbackMode: "none",
      error: null,
    };
  } catch {
    return buildEmptyLeague(classId, "fallback", null);
  }
}

/**
 * 새 정찰대를 결성합니다 (`create_scout_party` RPC).
 */
export async function createScoutParty(
  params: CreateScoutPartyParams
): Promise<ScoutActionResult> {
  const name = params.name.trim().slice(0, 40);
  if (!params.classId) {
    return { ok: false, error: "원정대를 먼저 선택해 주세요." };
  }
  if (name.length < 2) {
    return { ok: false, error: "정찰대 이름을 2자 이상 입력해 주세요." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const rpcRes = await supabase.rpc("create_scout_party", {
      p_class_id: params.classId,
      p_name: name,
      p_crest: sanitizeBannerCrest(
        params.bannerCrest ?? DEFAULT_BANNER_CREST
      ),
      p_color: sanitizeBannerColor(
        params.bannerColor ?? DEFAULT_BANNER_COLOR
      ),
      p_motto: (params.motto ?? "").trim().slice(0, 120),
    });

    if (rpcRes.error) {
      if (isMissingMigrationError(rpcRes.error)) {
        return {
          ok: false,
          error:
            "정찰대 DB 마이그레이션(015_scout_parties_and_league_additive.sql)이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: rpcRes.error.message || "정찰대 결성에 실패했습니다.",
      };
    }

    const payload = rpcRes.data as Record<string, unknown> | null;
    return {
      ok: true,
      error: null,
      id: payload?.party_id
        ? String(payload.party_id)
        : payload?.id
          ? String(payload.id)
          : undefined,
    };
  } catch {
    return {
      ok: false,
      error: "정찰대 결성 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 기존 정찰대에 합류합니다 (`join_scout_party` RPC).
 */
export async function joinScoutParty(
  partyId: string
): Promise<ScoutActionResult> {
  if (!partyId) {
    return { ok: false, error: "합류할 정찰대를 선택해 주세요." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const rpcRes = await supabase.rpc("join_scout_party", {
      p_party_id: partyId,
    });

    if (rpcRes.error) {
      if (isMissingMigrationError(rpcRes.error)) {
        return {
          ok: false,
          error:
            "정찰대 DB 마이그레이션(015_scout_parties_and_league_additive.sql)이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: rpcRes.error.message || "정찰대 합류에 실패했습니다.",
      };
    }

    return { ok: true, error: null, id: partyId };
  } catch {
    return {
      ok: false,
      error: "정찰대 합류 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 소속된 정찰대에서 탈퇴합니다 (`leave_scout_party` RPC).
 */
export async function leaveScoutParty(
  partyId: string
): Promise<ScoutActionResult> {
  if (!partyId) {
    return { ok: false, error: "탈퇴할 정찰대를 찾을 수 없습니다." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const rpcRes = await supabase.rpc("leave_scout_party", {
      p_party_id: partyId,
    });

    if (rpcRes.error) {
      if (isMissingMigrationError(rpcRes.error)) {
        return {
          ok: false,
          error:
            "정찰대 DB 마이그레이션(015_scout_parties_and_league_additive.sql)이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: rpcRes.error.message || "정찰대 탈퇴에 실패했습니다.",
      };
    }

    return { ok: true, error: null, id: partyId };
  } catch {
    return {
      ok: false,
      error: "정찰대 탈퇴 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 정찰 기록(질문 · 답변 · 노트)을 작성합니다 (`post_scout_note` RPC).
 */
export async function postScoutNote(
  params: PostScoutNoteParams
): Promise<ScoutActionResult> {
  if (!params.partyId) {
    return { ok: false, error: "정찰대에 소속된 뒤에 정찰 기록을 남길 수 있습니다." };
  }
  const title = params.title.trim().slice(0, 120);
  const content = params.content.trim().slice(0, 2000);
  if (title.length < 2 || content.length < 2) {
    return { ok: false, error: "제목과 내용을 2자 이상 입력해 주세요." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const rpcRes = await supabase.rpc("post_scout_note", {
      p_party_id: params.partyId,
      p_note_type: sanitizeScoutNoteType(params.noteType),
      p_title: title,
      p_body: content,
      p_sea_key: sanitizeScoutSeaKey(params.seaKey ?? null),
    });

    if (rpcRes.error) {
      if (isMissingMigrationError(rpcRes.error)) {
        return {
          ok: false,
          error:
            "정찰대 DB 마이그레이션(015_scout_parties_and_league_additive.sql)이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: rpcRes.error.message || "정찰 기록 등록에 실패했습니다.",
      };
    }

    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: "정찰 기록 등록 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 관리자/원정대장이 정찰대에 지도 조각을 지급합니다 (`portal_scout_fragments` INSERT).
 */
export async function awardScoutFragments(
  params: AwardScoutFragmentsParams
): Promise<ScoutActionResult> {
  if (!params.classId || !params.partyId) {
    return { ok: false, error: "지급 대상 원정대와 정찰대를 선택해 주세요." };
  }
  const safePoints = Math.round(Number(params.points));
  if (!Number.isFinite(safePoints) || safePoints <= 0 || safePoints > 500) {
    return { ok: false, error: "지도 조각은 1~500 사이의 정수만 지급할 수 있습니다." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("portal_scout_fragments").insert({
      class_id: params.classId,
      party_id: params.partyId,
      user_id: user?.id ?? null,
      sea_key: sanitizeScoutSeaKey(params.seaKey ?? null),
      source_type: params.source || "manual",
      fragments: safePoints,
      reason: (params.note ?? "").trim().slice(0, 200),
    });

    if (error) {
      if (isMissingMigrationError(error)) {
        return {
          ok: false,
          error:
            "지도 조각 테이블(portal_scout_fragments) 마이그레이션이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: error.message || "지도 조각 지급에 실패했습니다.",
      };
    }

    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: "지도 조각 지급 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 관리자/원정대장이 1:1 정찰 대결을 개설합니다 (`portal_scout_duels` INSERT).
 */
export async function createScoutDuel(
  params: CreateScoutDuelParams
): Promise<ScoutActionResult> {
  if (!params.classId || !params.challengerPartyId || !params.opponentPartyId) {
    return { ok: false, error: "대결할 두 정찰대를 모두 선택해 주세요." };
  }
  if (params.challengerPartyId === params.opponentPartyId) {
    return { ok: false, error: "서로 다른 두 정찰대를 선택해 주세요." };
  }
  const questSetName = params.questSetName.trim().slice(0, 120);
  if (questSetName.length < 2) {
    return { ok: false, error: "의뢰 세트 이름을 2자 이상 입력해 주세요." };
  }
  const wager = Math.max(0, Math.min(200, Math.round(Number(params.wagerFragments) || 0)));

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { error } = await supabase.from("portal_scout_duels").insert({
      class_id: params.classId,
      challenger_party_id: params.challengerPartyId,
      opponent_party_id: params.opponentPartyId,
      quest_set_title: questSetName,
      stake_fragments: wager,
      status: "active",
      created_by: user?.id ?? null,
    });

    if (error) {
      if (isMissingMigrationError(error)) {
        return {
          ok: false,
          error:
            "정찰 대결 테이블(portal_scout_duels) 마이그레이션이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: error.message || "정찰 대결 개설에 실패했습니다.",
      };
    }

    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: "정찰 대결 개설 중 네트워크 오류가 발생했습니다.",
    };
  }
}

/**
 * 관리자/원정대장이 1:1 정찰 대결의 승자를 판정하고 완료 처리합니다 (`portal_scout_duels` UPDATE).
 */
export async function completeScoutDuel(
  duelId: string,
  winnerPartyId: string
): Promise<ScoutActionResult> {
  if (!duelId || !winnerPartyId) {
    return { ok: false, error: "승자 판정 대상 대결과 승리 정찰대를 선택해 주세요." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  try {
    const { error } = await supabase
      .from("portal_scout_duels")
      .update({
        status: "completed",
        winner_party_id: winnerPartyId,
        completed_at: new Date().toISOString(),
      })
      .eq("id", duelId);

    if (error) {
      if (isMissingMigrationError(error)) {
        return {
          ok: false,
          error:
            "정찰 대결 테이블(portal_scout_duels) 마이그레이션이 아직 적용되지 않았습니다.",
        };
      }
      return {
        ok: false,
        error: error.message || "정찰 대결 승자 판정에 실패했습니다.",
      };
    }

    return { ok: true, error: null, id: duelId };
  } catch {
    return {
      ok: false,
      error: "정찰 대결 판정 중 네트워크 오류가 발생했습니다.",
    };
  }
}

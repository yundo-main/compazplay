export type ExpeditionCrestId =
  | "compass"
  | "astrolabe"
  | "anchor"
  | "shield"
  | "star"
  | "quill";

export type ExpeditionGoalCrestId = "dawn" | "voyage" | "constellation";

export interface ExpeditionCrestPreset {
  readonly id: ExpeditionCrestId;
  readonly label: string;
  readonly iconKey: ExpeditionCrestId;
  readonly symbol: string;
  readonly description: string;
}

export interface ExpeditionBannerColorPreset {
  readonly id: string;
  readonly label: string;
  readonly hex: string;
  readonly trimHex: string;
  readonly description: string;
}

export interface ExpeditionGoalCrestPreset {
  readonly id: ExpeditionGoalCrestId;
  readonly label: string;
  readonly englishName: string;
  readonly condition: string;
  readonly description: string;
}

export interface ExpeditionProfile {
  readonly classId: string;
  readonly bannerColor: string;
  readonly bannerCrest: ExpeditionCrestId;
  readonly motto: string;
  readonly goalCrests: ExpeditionGoalCrestId[];
  readonly updatedAt: string | null;
}

export interface ExpeditionProfileInput {
  readonly bannerColor: string;
  readonly bannerCrest: ExpeditionCrestId;
  readonly motto: string;
  readonly goalCrests: ExpeditionGoalCrestId[];
}

export interface MyExpeditionSummary {
  readonly classId: string;
  readonly name: string;
  readonly joinCode: string;
  readonly role: "leader" | "member";
  readonly memberCount: number;
  readonly bannerColor: string;
  readonly bannerCrest: ExpeditionCrestId;
  readonly motto: string;
  readonly goalCrests: ExpeditionGoalCrestId[];
  readonly joinedAt: string | null;
}

export interface FetchMyExpeditionsResult {
  readonly expeditions: MyExpeditionSummary[];
  readonly fallbackMode: "none" | "unconfigured" | "guest" | "fallback";
  readonly error: string | null;
}

export interface JoinExpeditionResult {
  readonly ok: boolean;
  readonly error: string | null;
  readonly classId?: string;
  readonly className?: string;
  readonly alreadyMember?: boolean;
}

export interface SaveExpeditionProfileResult {
  readonly ok: boolean;
  readonly error: string | null;
  readonly profile?: ExpeditionProfile;
}

export const EXPEDITION_CRESTS: readonly ExpeditionCrestPreset[] = [
  {
    id: "compass",
    label: "나침반",
    iconKey: "compass",
    symbol: "✦",
    description: "미지의 대륙에서도 흔들리지 않는 항로를 지향하는 원정대의 상징입니다.",
  },
  {
    id: "astrolabe",
    label: "혼천의",
    iconKey: "astrolabe",
    symbol: "◎",
    description: "아스트롤라베 환성의 천문 측량과 정밀한 탐구를 기리는 문장입니다.",
  },
  {
    id: "anchor",
    label: "닻",
    iconKey: "anchor",
    symbol: "⚓",
    description: "거친 비나리아 대양에서도 대원 전원이 끝까지 완주하는 결속을 뜻합니다.",
  },
  {
    id: "shield",
    label: "방패",
    iconKey: "shield",
    symbol: "◈",
    description: "서로의 막힘을 지켜 주며 함께 돌파하는 견고한 방진의 표식입니다.",
  },
  {
    id: "star",
    label: "북극성",
    iconKey: "star",
    symbol: "★",
    description: "긴 항해의 이정표가 되어 선두에서 길을 여는 원정대의 문장입니다.",
  },
  {
    id: "quill",
    label: "깃펜",
    iconKey: "quill",
    symbol: "✒",
    description: "매일의 탐험 기록과 정교한 원정 일지를 남기는 학구파 원정대의 표식입니다.",
  },
] as const;

export const EXPEDITION_BANNER_COLORS: readonly ExpeditionBannerColorPreset[] = [
  {
    id: "brass",
    label: "황동",
    hex: "#b8873c",
    trimHex: "#f0c97a",
    description: "앤티크 황동 나침반의 빛을 닮은 원정대 기본 깃발 색입니다.",
  },
  {
    id: "patina",
    label: "파티나",
    hex: "#2e7d6b",
    trimHex: "#7ee3ca",
    description: "오래된 청동과 깊은 해류를 상징하는 파티나 그린입니다.",
  },
  {
    id: "navy",
    label: "감청",
    hex: "#2b4c7e",
    trimHex: "#b8cde8",
    description: "야간 천문 항해와 심해 해도에서 영감을 받은 감청색입니다.",
  },
  {
    id: "burgundy",
    label: "버건디",
    hex: "#8c3b3b",
    trimHex: "#e8b4a8",
    description: "원정대의 결의와 밀랍 봉인을 상징하는 깊은 버건디입니다.",
  },
  {
    id: "olive",
    label: "올리브",
    hex: "#5a6e3a",
    trimHex: "#c9d9a7",
    description: "근교 답사와 대륙 개척지의 숲을 상징하는 올리브 그린입니다.",
  },
  {
    id: "plum",
    label: "웜 플럼",
    hex: "#5d4270",
    trimHex: "#d6c2e6",
    description: "고대 천문 유적과 별빛 기록실을 상징하는 웜 플럼입니다.",
  },
] as const;

export const EXPEDITION_GOAL_CRESTS: readonly ExpeditionGoalCrestPreset[] = [
  {
    id: "dawn",
    label: "여명의 문장",
    englishName: "Crest of Dawn",
    condition: "대원 전원 근교 답사 완주",
    description: "원정대 모든 대원이 아스트롤라베 환성 근교 답사를 완주하면 깃발에 새겨집니다.",
  },
  {
    id: "voyage",
    label: "항해의 문장",
    englishName: "Crest of Voyage",
    condition: "대원 전원 1개 이상 대륙 탐험",
    description: "원정대 모든 대원이 하나 이상의 대륙에서 첫 탐험 기록을 세우면 수여됩니다.",
  },
  {
    id: "constellation",
    label: "성좌의 문장",
    englishName: "Crest of Constellation",
    condition: "원정대 합동 의뢰 달성",
    description: "원정대장이 배정한 합동 의뢰를 원정대 단위로 완수하면 깃발에 점등됩니다.",
  },
] as const;

const VALID_CREST_IDS = new Set<string>(EXPEDITION_CRESTS.map((c) => c.id));
const VALID_COLOR_HEXES = new Set<string>(
  EXPEDITION_BANNER_COLORS.map((c) => c.hex.toLowerCase())
);
const VALID_GOAL_CREST_IDS = new Set<string>(
  EXPEDITION_GOAL_CRESTS.map((c) => c.id)
);

export const DEFAULT_BANNER_COLOR = EXPEDITION_BANNER_COLORS[0].hex;
export const DEFAULT_BANNER_CREST: ExpeditionCrestId = "compass";

export function normalizeMusterCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export function sanitizeBannerCrest(raw: unknown): ExpeditionCrestId {
  if (typeof raw === "string" && VALID_CREST_IDS.has(raw)) {
    return raw as ExpeditionCrestId;
  }
  return DEFAULT_BANNER_CREST;
}

export function sanitizeBannerColor(raw: unknown): string {
  if (typeof raw === "string") {
    const lower = raw.trim().toLowerCase();
    if (VALID_COLOR_HEXES.has(lower)) {
      return lower;
    }
  }
  return DEFAULT_BANNER_COLOR;
}

export function sanitizeGoalCrests(raw: unknown): ExpeditionGoalCrestId[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<ExpeditionGoalCrestId>();
  const out: ExpeditionGoalCrestId[] = [];
  for (const item of raw) {
    if (typeof item === "string" && VALID_GOAL_CREST_IDS.has(item)) {
      const id = item as ExpeditionGoalCrestId;
      if (!seen.has(id)) {
        seen.add(id);
        out.push(id);
      }
    }
  }
  return out;
}

export function buildDefaultExpeditionProfile(classId: string): ExpeditionProfile {
  return {
    classId,
    bannerColor: DEFAULT_BANNER_COLOR,
    bannerCrest: DEFAULT_BANNER_CREST,
    motto: "",
    goalCrests: [],
    updatedAt: null,
  };
}

export function getCrestPreset(id: ExpeditionCrestId): ExpeditionCrestPreset {
  return (
    EXPEDITION_CRESTS.find((c) => c.id === id) ?? EXPEDITION_CRESTS[0]
  );
}

export function getBannerColorPreset(hex: string): ExpeditionBannerColorPreset {
  const normalized = hex.trim().toLowerCase();
  return (
    EXPEDITION_BANNER_COLORS.find((c) => c.hex.toLowerCase() === normalized) ??
    EXPEDITION_BANNER_COLORS[0]
  );
}

export function getGoalCrestPreset(
  id: ExpeditionGoalCrestId
): ExpeditionGoalCrestPreset | undefined {
  return EXPEDITION_GOAL_CRESTS.find((c) => c.id === id);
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

function mapProfileRow(row: Record<string, unknown>): ExpeditionProfile {
  return {
    classId: String(row.class_id ?? ""),
    bannerColor: sanitizeBannerColor(row.banner_color),
    bannerCrest: sanitizeBannerCrest(row.banner_crest),
    motto: typeof row.motto === "string" ? row.motto : "",
    goalCrests: sanitizeGoalCrests(row.earned_crests ?? row.goal_crests),
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  };
}

function mapExpeditionRpcRow(row: Record<string, unknown>): MyExpeditionSummary {
  const rawRole = String(row.role ?? row.my_role ?? "member").toLowerCase();
  const role: "leader" | "member" =
    rawRole === "leader" || rawRole === "teacher" || rawRole === "admin"
      ? "leader"
      : "member";

  return {
    classId: String(row.class_id ?? row.id ?? ""),
    name: String(row.name ?? row.class_name ?? "이름 없는 원정대"),
    joinCode: String(row.join_code ?? ""),
    role,
    memberCount: Number(row.member_count ?? 0) || 0,
    bannerColor: sanitizeBannerColor(row.banner_color),
    bannerCrest: sanitizeBannerCrest(row.banner_crest),
    motto: typeof row.motto === "string" ? row.motto : "",
    goalCrests: sanitizeGoalCrests(row.earned_crests ?? row.goal_crests),
    joinedAt: row.joined_at
      ? String(row.joined_at)
      : row.created_at
        ? String(row.created_at)
        : null,
  };
}

/**
 * 현재 로그인 사용자의 소속 원정대 목록을 조회합니다.
 * - 1순위: `get_my_expeditions` RPC
 * - 2순위(마이그레이션 미적용 시 Fallback): `class_members` + `classes` + `portal_expedition_profiles` 직접 조회
 */
export async function fetchMyExpeditions(): Promise<FetchMyExpeditionsResult> {
  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return { expeditions: [], fallbackMode: "unconfigured", error: null };
  }

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return { expeditions: [], fallbackMode: "guest", error: null };
    }

    const rpcRes = await supabase.rpc("get_my_expeditions");
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      const expeditions = (rpcRes.data as Array<Record<string, unknown>>)
        .map(mapExpeditionRpcRow)
        .filter((e) => e.classId.length > 0);
      return { expeditions, fallbackMode: "none", error: null };
    }

    // Graceful Fallback: 기존 edu 테이블(class_members, classes) 기반 조회
    const [memberRes, ownedRes] = await Promise.all([
      supabase
        .from("class_members")
        .select("class_id, joined_at")
        .eq("user_id", user.id),
      supabase
        .from("classes")
        .select("id, name, join_code, created_at")
        .eq("teacher_id", user.id),
    ]);

    const roleByClass = new Map<string, "leader" | "member">();
    const joinedAtByClass = new Map<string, string | null>();
    const classIds = new Set<string>();

    if (!ownedRes.error && Array.isArray(ownedRes.data)) {
      for (const row of ownedRes.data) {
        const cid = String(row.id);
        classIds.add(cid);
        roleByClass.set(cid, "leader");
        joinedAtByClass.set(cid, row.created_at ? String(row.created_at) : null);
      }
    }

    if (!memberRes.error && Array.isArray(memberRes.data)) {
      for (const row of memberRes.data) {
        const cid = String(row.class_id);
        classIds.add(cid);
        if (!roleByClass.has(cid)) {
          roleByClass.set(cid, "member");
        }
        if (!joinedAtByClass.has(cid)) {
          joinedAtByClass.set(cid, row.joined_at ? String(row.joined_at) : null);
        }
      }
    }

    const idList = [...classIds];
    if (idList.length === 0) {
      return { expeditions: [], fallbackMode: "fallback", error: null };
    }

    const [classesRes, profilesMap] = await Promise.all([
      supabase
        .from("classes")
        .select("id, name, join_code, created_at")
        .in("id", idList)
        .order("created_at", { ascending: false }),
      fetchExpeditionProfiles(idList),
    ]);

    if (classesRes.error || !Array.isArray(classesRes.data)) {
      return { expeditions: [], fallbackMode: "fallback", error: null };
    }

    const expeditions: MyExpeditionSummary[] = classesRes.data.map((cls) => {
      const cid = String(cls.id);
      const profile = profilesMap.get(cid) ?? buildDefaultExpeditionProfile(cid);
      return {
        classId: cid,
        name: String(cls.name ?? "원정대"),
        joinCode: String(cls.join_code ?? ""),
        role: roleByClass.get(cid) ?? "member",
        memberCount: 0,
        bannerColor: profile.bannerColor,
        bannerCrest: profile.bannerCrest,
        motto: profile.motto,
        goalCrests: profile.goalCrests,
        joinedAt: joinedAtByClass.get(cid) ?? null,
      };
    });

    return { expeditions, fallbackMode: "fallback", error: null };
  } catch {
    return { expeditions: [], fallbackMode: "fallback", error: null };
  }
}

/**
 * 집결 코드로 원정대에 합류합니다 (`join_expedition_by_code` RPC 호출).
 */
export async function joinExpeditionByCode(
  code: string
): Promise<JoinExpeditionResult> {
  const normalized = normalizeMusterCode(code);
  if (normalized.length < 4) {
    return {
      ok: false,
      error: "집결 코드를 4자 이상 입력해 주세요. (영문·숫자)",
    };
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
    if (!user) {
      return {
        ok: false,
        error: "원정대에 합류하려면 먼저 로그인해 주세요.",
      };
    }

    // 014 마이그레이션 공식 파라미터명 p_join_code 우선 호출
    let rpcRes = await supabase.rpc("join_expedition_by_code", {
      p_join_code: normalized,
    });

    if (
      rpcRes.error &&
      (rpcRes.error.code === "PGRST202" ||
        rpcRes.error.message.includes("Could not find the function"))
    ) {
      rpcRes = await supabase.rpc("join_expedition_by_code", {
        code: normalized,
      });
    }

    if (rpcRes.error) {
      const msg = rpcRes.error.message ?? "";
      if (
        rpcRes.error.code === "PGRST202" ||
        msg.includes("Could not find the function") ||
        msg.includes("does not exist")
      ) {
        return {
          ok: false,
          error:
            "집결 코드 합류 기능(DB 마이그레이션)이 아직 적용되지 않았습니다. 원정대장에게 대원 배정을 요청해 주세요.",
        };
      }
      if (msg.includes("not found") || msg.includes("invalid") || msg.includes("일치")) {
        return {
          ok: false,
          error: "일치하는 집결 코드를 찾을 수 없습니다. 코드를 다시 확인해 주세요.",
        };
      }
      return {
        ok: false,
        error: msg || "원정대 합류 처리 중 오류가 발생했습니다.",
      };
    }

    const payload = Array.isArray(rpcRes.data)
      ? (rpcRes.data[0] as Record<string, unknown> | undefined)
      : (rpcRes.data as Record<string, unknown> | null);

    if (payload && payload.ok === false) {
      return {
        ok: false,
        error:
          typeof payload.error === "string"
            ? payload.error
            : "일치하는 집결 코드를 찾을 수 없습니다.",
      };
    }

    return {
      ok: true,
      error: null,
      classId: payload?.class_id ? String(payload.class_id) : undefined,
      className: payload?.class_name
        ? String(payload.class_name)
        : payload?.name
          ? String(payload.name)
          : undefined,
      alreadyMember: Boolean(payload?.already_member),
    };
  } catch {
    return {
      ok: false,
      error: "집결소 연결이 원활하지 않습니다. 잠시 후 다시 시도해 주세요.",
    };
  }
}

/**
 * 여러 원정대(classId)의 깃발·모토·공동 목표 문장 프로필을 일괄 조회합니다.
 * 테이블 미적용/비로그인 시에도 빈 Map을 반환합니다.
 */
export async function fetchExpeditionProfiles(
  classIds: string[]
): Promise<Map<string, ExpeditionProfile>> {
  const result = new Map<string, ExpeditionProfile>();
  if (classIds.length === 0) return result;

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) return result;

  try {
    const { data, error } = await supabase
      .from("portal_expedition_profiles")
      .select("class_id, banner_color, banner_crest, motto, earned_crests, updated_at")
      .in("class_id", classIds);

    if (error || !Array.isArray(data)) {
      return result;
    }

    for (const row of data as Array<Record<string, unknown>>) {
      const mapped = mapProfileRow(row);
      if (mapped.classId) {
        result.set(mapped.classId, mapped);
      }
    }
    return result;
  } catch {
    return result;
  }
}

/**
 * 선택된 원정대의 깃발 색상·문장·모토·공동 목표 문장을 저장(upsert)합니다.
 */
export async function saveExpeditionProfile(
  classId: string,
  profile: ExpeditionProfileInput
): Promise<SaveExpeditionProfileResult> {
  if (!classId) {
    return { ok: false, error: "원정대를 먼저 선택해 주세요." };
  }

  const supabase = await getBrowserSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: "Supabase 연결이 설정되지 않은 미리보기 환경입니다.",
    };
  }

  const sanitized: ExpeditionProfileInput = {
    bannerColor: sanitizeBannerColor(profile.bannerColor),
    bannerCrest: sanitizeBannerCrest(profile.bannerCrest),
    motto: profile.motto.trim().slice(0, 120),
    goalCrests: sanitizeGoalCrests(profile.goalCrests),
  };

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data, error } = await supabase
      .from("portal_expedition_profiles")
      .upsert(
        {
          class_id: classId,
          banner_color: sanitized.bannerColor,
          banner_crest: sanitized.bannerCrest,
          motto: sanitized.motto,
          earned_crests: sanitized.goalCrests,
          updated_by: user?.id ?? null,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "class_id" }
      )
      .select("class_id, banner_color, banner_crest, motto, earned_crests, updated_at")
      .maybeSingle();

    if (error) {
      const msg = error.message ?? "";
      if (
        error.code === "42P01" ||
        msg.includes("portal_expedition_profiles") ||
        msg.includes("does not exist")
      ) {
        return {
          ok: false,
          error:
            "원정대 깃발 테이블(portal_expedition_profiles) 마이그레이션이 아직 적용되지 않았습니다.",
        };
      }
      return { ok: false, error: msg || "원정대 깃발 저장에 실패했습니다." };
    }

    const saved = data
      ? mapProfileRow(data as Record<string, unknown>)
      : {
          classId,
          ...sanitized,
          updatedAt: new Date().toISOString(),
        };

    return { ok: true, error: null, profile: saved };
  } catch {
    return {
      ok: false,
      error: "원정대 깃발 저장 중 네트워크 오류가 발생했습니다.",
    };
  }
}

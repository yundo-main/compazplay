import type { SupabaseClient } from "@supabase/supabase-js";

export const ADMIN_ROLE_TIERS = ["super_admin", "content_editor", "instructor"] as const;
export type AdminRoleTier = (typeof ADMIN_ROLE_TIERS)[number];

export const ADMIN_AREAS = [
  "dashboard",
  "content",
  "realms",
  "users",
  "classes",
  "trainees",
  "audit",
  "sites",
] as const;
export type AdminArea = (typeof ADMIN_AREAS)[number];

export interface AdminRoleMeta {
  readonly role: AdminRoleTier;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly allowedRoutePrefixes: readonly string[];
  readonly allowedAreas: readonly AdminArea[];
}

export const ADMIN_ROLE_META: Readonly<Record<AdminRoleTier, AdminRoleMeta>> = {
  super_admin: {
    role: "super_admin",
    label: "총괄 관리자",
    shortLabel: "총괄",
    description:
      "포털 전체 권역, 콘텐츠 CMS, 사용자 승인, 반 운영, 감사 로그 및 관리자 역할을 모두 제어합니다.",
    allowedRoutePrefixes: ["/admin"],
    allowedAreas: [
      "dashboard",
      "content",
      "realms",
      "users",
      "classes",
      "trainees",
      "audit",
      "sites",
    ],
  },
  content_editor: {
    role: "content_editor",
    label: "콘텐츠 편집자",
    shortLabel: "편집자",
    description:
      "관리자 대시보드 조회와 7개 행성 콘텐츠 CMS 및 권역 거점 구성을 편집하고 배포합니다.",
    allowedRoutePrefixes: ["/admin", "/admin/content", "/admin/realms"],
    allowedAreas: ["dashboard", "content", "realms"],
  },
  instructor: {
    role: "instructor",
    label: "강사",
    shortLabel: "강사",
    description:
      "관리자 대시보드 현황과 담당 반 및 훈련생 학습 진도를 관리합니다.",
    allowedRoutePrefixes: ["/admin", "/admin/classes", "/admin/trainees"],
    allowedAreas: ["dashboard", "classes", "trainees"],
  },
};

export function isAdminRoleTier(value: unknown): value is AdminRoleTier {
  return (
    typeof value === "string" &&
    (ADMIN_ROLE_TIERS as readonly string[]).includes(value)
  );
}

export function canAccessAdminArea(
  role: AdminRoleTier | null | undefined,
  area: AdminArea,
): boolean {
  if (!role || !isAdminRoleTier(role)) return false;
  return ADMIN_ROLE_META[role].allowedAreas.includes(area);
}

export interface AdminRoleRow {
  readonly user_id: string;
  readonly role: AdminRoleTier;
  readonly assigned_by: string | null;
  readonly note: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface AdminRolesResult {
  readonly roles: readonly AdminRoleRow[];
  readonly migrationReady: boolean;
}

export interface UpsertAdminRoleInput {
  readonly userId: string;
  readonly role: AdminRoleTier;
  readonly note?: string | null;
}

export interface UpsertAdminRoleResult {
  readonly role: AdminRoleRow | null;
  readonly error: string | null;
  readonly migrationReady: boolean;
}

const ADMIN_ROLE_COLUMNS = "user_id, role, assigned_by, note, created_at, updated_at";

interface SupabaseLikeError {
  readonly code?: string;
  readonly message?: string;
}

function isMissingRbacTableError(
  error: SupabaseLikeError | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = error.message ?? "";
  return (
    msg.includes("does not exist") ||
    msg.includes("Could not find the table") ||
    msg.includes("schema cache")
  );
}

function isMissingRbacRpcError(
  error: SupabaseLikeError | null | undefined,
): boolean {
  if (!error) return false;
  if (error.code === "42883" || error.code === "PGRST202") return true;
  const msg = error.message ?? "";
  return (
    msg.includes("Could not find the function") ||
    (msg.includes("function") && msg.includes("does not exist"))
  );
}

export async function loadAdminRoles(
  supabase: SupabaseClient,
): Promise<AdminRolesResult> {
  try {
    const { data, error } = await supabase
      .from("portal_admin_roles")
      .select(ADMIN_ROLE_COLUMNS)
      .order("updated_at", { ascending: false });

    if (error) {
      if (isMissingRbacTableError(error)) {
        return { roles: [], migrationReady: false };
      }
      return { roles: [], migrationReady: true };
    }

    return {
      roles: (data ?? []) as AdminRoleRow[],
      migrationReady: true,
    };
  } catch {
    return { roles: [], migrationReady: false };
  }
}

export async function upsertAdminRole(
  supabase: SupabaseClient,
  actorId: string,
  input: UpsertAdminRoleInput,
): Promise<UpsertAdminRoleResult> {
  const userId = input.userId.trim();
  if (!userId) {
    return {
      role: null,
      error: "대상 사용자 ID는 필수 항목입니다.",
      migrationReady: true,
    };
  }

  if (!isAdminRoleTier(input.role)) {
    return {
      role: null,
      error: "지원하지 않는 관리자 역할입니다.",
      migrationReady: true,
    };
  }

  const note = input.note?.trim() || null;

  try {
    const { data, error } = await supabase
      .from("portal_admin_roles")
      .upsert(
        {
          user_id: userId,
          role: input.role,
          assigned_by: actorId.trim() || null,
          note,
        },
        { onConflict: "user_id" },
      )
      .select(ADMIN_ROLE_COLUMNS)
      .single();

    if (error) {
      if (isMissingRbacTableError(error)) {
        return {
          role: null,
          error:
            "감사/RBAC 마이그레이션(020_admin_audit_rbac_additive.sql)이 아직 적용되지 않았습니다.",
          migrationReady: false,
        };
      }
      return { role: null, error: error.message, migrationReady: true };
    }

    return {
      role: data as AdminRoleRow,
      error: null,
      migrationReady: true,
    };
  } catch (err) {
    return {
      role: null,
      error:
        err instanceof Error ? err.message : "관리자 역할 저장 중 오류가 발생했습니다.",
      migrationReady: true,
    };
  }
}

export async function resolveMyAdminRole(
  supabase: SupabaseClient,
  fallbackFlags?: { readonly isAdmin?: boolean; readonly isTeacher?: boolean },
): Promise<AdminRoleTier | null> {
  try {
    const { data, error } = await supabase.rpc("get_my_admin_role");
    if (!error && isAdminRoleTier(data)) {
      return data;
    }
    if (!error && data === null) {
      return fallbackFlags?.isTeacher ? "instructor" : null;
    }
    if (error && !isMissingRbacRpcError(error) && !isMissingRbacTableError(error)) {
      return fallbackFlags?.isAdmin
        ? "super_admin"
        : fallbackFlags?.isTeacher
          ? "instructor"
          : null;
    }
  } catch {
    // Fallback below
  }

  if (fallbackFlags?.isAdmin) return "super_admin";
  if (fallbackFlags?.isTeacher) return "instructor";
  return null;
}

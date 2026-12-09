import type { SupabaseClient } from "@supabase/supabase-js";

export interface AdminAuditLogRow {
  readonly id: string;
  readonly actor_id: string | null;
  readonly actor_email: string | null;
  readonly action: string;
  readonly target_type: string;
  readonly target_key: string;
  readonly summary: string | null;
  readonly metadata: Record<string, unknown>;
  readonly created_at: string;
}

export interface AdminAuditOverviewResult {
  readonly logs: readonly AdminAuditLogRow[];
  readonly migrationReady: boolean;
}

export interface LogAdminAuditInput {
  readonly actorId?: string | null;
  readonly actorEmail?: string | null;
  readonly action: string;
  readonly targetType: string;
  readonly targetKey: string;
  readonly summary?: string | null;
  readonly metadata?: Record<string, unknown>;
}

export interface LogAdminAuditResult {
  readonly ok: boolean;
  readonly fallback: boolean;
}

export interface AdminAuditLogFilters {
  readonly action?: string;
  readonly targetType?: string;
  readonly limit?: number;
}

export const ADMIN_AUDIT_ACTION_LABELS: Readonly<Record<string, string>> = {
  "cms.draft_saved": "CMS 초안 저장",
  "cms.published": "CMS 리비전 배포",
  "cms.rolled_back": "CMS 리비전 롤백",
  "realm.config_saved": "권역 설정 저장",
  "realm.bulk_status": "권역 일괄 상태 변경",
  "realm.unit_saved": "거점 설정 저장",
  "rbac.role_assigned": "관리자 역할 부여",
  "rbac.role_removed": "관리자 역할 해제",
  "site.config_saved": "교육 사이트 설정 저장",
  "user.approval_updated": "사용자 승인 상태 변경",
};

export function getAdminAuditActionLabel(action: string): string {
  return ADMIN_AUDIT_ACTION_LABELS[action] ?? action;
}

const AUDIT_LOG_COLUMNS =
  "id, actor_id, actor_email, action, target_type, target_key, summary, metadata, created_at";

const DEFAULT_AUDIT_LIMIT = 50;
const MAX_AUDIT_LIMIT = 200;

interface SupabaseLikeError {
  readonly code?: string;
  readonly message?: string;
}

export function isMissingAuditTableError(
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

function clampAuditLimit(limit?: number): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return DEFAULT_AUDIT_LIMIT;
  }
  return Math.max(1, Math.min(MAX_AUDIT_LIMIT, Math.trunc(limit)));
}

/**
 * Records an immutable admin operational audit event.
 * Fallback-First: never throws when migration 020 is not yet applied or on transient network errors,
 * so primary admin mutations always succeed cleanly.
 */
export async function logAdminAuditEvent(
  supabase: SupabaseClient,
  input: LogAdminAuditInput,
): Promise<LogAdminAuditResult> {
  const action = input.action.trim();
  const targetType = input.targetType.trim();
  const targetKey = input.targetKey.trim();

  if (!action || !targetType || !targetKey) {
    return { ok: false, fallback: false };
  }

  const summary = input.summary?.trim() || null;
  const metadata =
    input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
      ? input.metadata
      : {};

  try {
    const { error } = await supabase.from("portal_admin_audit_logs").insert({
      actor_id: input.actorId ?? null,
      actor_email: input.actorEmail?.trim() || null,
      action,
      target_type: targetType,
      target_key: targetKey,
      summary,
      metadata,
    });

    if (error) {
      return {
        ok: false,
        fallback: isMissingAuditTableError(error),
      };
    }

    return { ok: true, fallback: false };
  } catch {
    return { ok: false, fallback: true };
  }
}

export async function loadAdminAuditLogs(
  supabase: SupabaseClient,
  filters?: AdminAuditLogFilters,
): Promise<AdminAuditOverviewResult> {
  try {
    let query = supabase
      .from("portal_admin_audit_logs")
      .select(AUDIT_LOG_COLUMNS)
      .order("created_at", { ascending: false })
      .limit(clampAuditLimit(filters?.limit));

    const trimmedAction = filters?.action?.trim();
    if (trimmedAction) {
      query = query.eq("action", trimmedAction);
    }

    const trimmedTargetType = filters?.targetType?.trim();
    if (trimmedTargetType) {
      query = query.eq("target_type", trimmedTargetType);
    }

    const { data, error } = await query;

    if (error) {
      if (isMissingAuditTableError(error)) {
        return { logs: [], migrationReady: false };
      }
      return { logs: [], migrationReady: true };
    }

    return {
      logs: (data ?? []) as AdminAuditLogRow[],
      migrationReady: true,
    };
  } catch {
    return { logs: [], migrationReady: false };
  }
}

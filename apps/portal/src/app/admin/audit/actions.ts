"use server";

import { revalidatePath } from "next/cache";
import { logAdminAuditEvent } from "@/lib/admin/audit";
import {
  ADMIN_ROLE_META,
  upsertAdminRole,
  type AdminRoleRow,
  type AdminRoleTier,
} from "@/lib/admin/rbac";
import { createClient } from "@/lib/supabase/server";

async function requireTotalAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("로그인이 필요합니다.");
  }
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    throw new Error("총괄 관리자 권한이 필요합니다.");
  }
  return { supabase, user };
}

export interface AssignAdminRoleActionResult {
  readonly ok: boolean;
  readonly role: AdminRoleRow | null;
  readonly error?: string;
  readonly migrationReady: boolean;
}

export async function assignAdminRoleAction(input: {
  userId: string;
  role: AdminRoleTier;
  note?: string | null;
}): Promise<AssignAdminRoleActionResult> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const result = await upsertAdminRole(supabase, user.id, {
      userId: input.userId,
      role: input.role,
      note: input.note,
    });

    if (result.error) {
      return {
        ok: false,
        role: null,
        error: result.error,
        migrationReady: result.migrationReady,
      };
    }

    const targetKey = result.role?.user_id ?? input.userId.trim();
    const roleLabel = ADMIN_ROLE_META[input.role]?.label ?? input.role;
    const trimmedNote = input.note?.trim() || null;

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "rbac.role_assigned",
      targetType: "admin_role",
      targetKey,
      summary: `관리자 역할 '${roleLabel}' 부여`,
      metadata: {
        role: input.role,
        note: trimmedNote,
      },
    });

    revalidatePath("/admin/audit");
    revalidatePath("/admin");

    return {
      ok: true,
      role: result.role,
      migrationReady: result.migrationReady,
    };
  } catch (err) {
    return {
      ok: false,
      role: null,
      error:
        err instanceof Error ? err.message : "관리자 역할 저장에 실패했습니다.",
      migrationReady: true,
    };
  }
}

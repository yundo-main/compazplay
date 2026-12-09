"use server";

import { revalidatePath } from "next/cache";
import { logAdminAuditEvent } from "@/lib/admin/audit";
import { createClient } from "@/lib/supabase/server";
import type {
  RealmAccessPolicy,
  RealmControlStatus,
  RealmUnitType,
  UnitAccessPolicy,
} from "@/lib/realm-control";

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

export async function saveRealmConfigAction(input: {
  realmKey: string;
  status: RealmControlStatus;
  accessPolicy: RealmAccessPolicy;
  displayName?: string | null;
  subtitle?: string | null;
  noticeBanner?: string | null;
  directSiteUrl?: string | null;
  openAt?: string | null;
  closeAt?: string | null;
  classIds?: string[];
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const { error } = await supabase.from("portal_realm_configs").upsert(
      {
        realm_key: input.realmKey,
        status: input.status,
        access_policy: input.accessPolicy,
        display_name: input.displayName?.trim() || null,
        subtitle: input.subtitle?.trim() || null,
        notice_banner: input.noticeBanner?.trim() || null,
        direct_site_url: input.directSiteUrl?.trim() || null,
        open_at: input.openAt || null,
        close_at: input.closeAt || null,
        updated_by: user.id,
      },
      { onConflict: "realm_key" },
    );
    if (error) return { ok: false, error: error.message };

    if (Array.isArray(input.classIds)) {
      const { error: delErr } = await supabase
        .from("portal_realm_class_access")
        .delete()
        .eq("realm_key", input.realmKey);
      if (delErr) return { ok: false, error: delErr.message };

      if (input.classIds.length > 0) {
        const rows = input.classIds.map((classId) => ({
          realm_key: input.realmKey,
          class_id: classId,
          is_enabled: true,
        }));
        const { error: insErr } = await supabase
          .from("portal_realm_class_access")
          .insert(rows);
        if (insErr) return { ok: false, error: insErr.message };
      }
    }

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "realm.config_saved",
      targetType: "realm_config",
      targetKey: input.realmKey,
      summary: `권역 '${input.realmKey}' 상태(${input.status}) · 접근 정책(${input.accessPolicy}) 저장`,
      metadata: {
        status: input.status,
        accessPolicy: input.accessPolicy,
        classCount: Array.isArray(input.classIds) ? input.classIds.length : undefined,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/audit");
    revalidatePath("/admin/realms");
    revalidatePath(`/admin/realms/${input.realmKey}`);
    revalidatePath("/expedition/nearfield");
    revalidatePath("/shelter");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function bulkSetRealmStatusAction(input: {
  realmKeys: string[];
  status: RealmControlStatus;
  accessPolicy?: RealmAccessPolicy;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    if (input.realmKeys.length === 0) return { ok: true };

    const rows = input.realmKeys.map((realmKey) => ({
      realm_key: realmKey,
      status: input.status,
      ...(input.accessPolicy ? { access_policy: input.accessPolicy } : {}),
      updated_by: user.id,
    }));

    const { error } = await supabase
      .from("portal_realm_configs")
      .upsert(rows, { onConflict: "realm_key" });
    if (error) return { ok: false, error: error.message };

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "realm.bulk_status",
      targetType: "realm_config",
      targetKey: `${input.realmKeys.length}개 권역`,
      summary: `${input.realmKeys.length}개 권역 상태를 '${input.status}'로 일괄 변경`,
      metadata: {
        realmKeys: input.realmKeys,
        status: input.status,
        accessPolicy: input.accessPolicy ?? null,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/audit");
    revalidatePath("/admin/realms");
    revalidatePath("/expedition/nearfield");
    revalidatePath("/shelter");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function upsertRealmUnitAction(input: {
  realmKey: string;
  unitKey: string;
  unitType: RealmUnitType;
  title: string;
  summary?: string | null;
  sortOrder?: number;
  isVisible: boolean;
  accessPolicy: UnitAccessPolicy;
  payload?: Record<string, unknown>;
  classIds?: string[];
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const { data: upserted, error } = await supabase
      .from("portal_realm_units")
      .upsert(
        {
          realm_key: input.realmKey,
          unit_key: input.unitKey.trim(),
          unit_type: input.unitType,
          title: input.title.trim(),
          summary: input.summary?.trim() || null,
          sort_order: input.sortOrder ?? 0,
          is_visible: input.isVisible,
          access_policy: input.accessPolicy,
          payload: input.payload ?? {},
          updated_by: user.id,
        },
        { onConflict: "realm_key,unit_key" },
      )
      .select("id")
      .single();

    if (error || !upserted) {
      return { ok: false, error: error?.message ?? "콘텐츠 저장에 실패했습니다." };
    }

    if (Array.isArray(input.classIds)) {
      const unitId = String(upserted.id);
      const { error: delErr } = await supabase
        .from("portal_unit_class_rules")
        .delete()
        .eq("unit_id", unitId);
      if (delErr) return { ok: false, error: delErr.message };

      if (input.classIds.length > 0) {
        const rules = input.classIds.map((classId) => ({
          unit_id: unitId,
          class_id: classId,
          is_visible: true,
        }));
        const { error: insErr } = await supabase
          .from("portal_unit_class_rules")
          .insert(rules);
        if (insErr) return { ok: false, error: insErr.message };
      }
    }

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "realm.unit_saved",
      targetType: "realm_unit",
      targetKey: `${input.realmKey}:${input.unitKey.trim()}`,
      summary: `거점 '${input.title.trim()}' 설정 저장 (${input.isVisible ? "노출" : "숨김"})`,
      metadata: {
        realmKey: input.realmKey,
        unitKey: input.unitKey.trim(),
        unitType: input.unitType,
        isVisible: input.isVisible,
        accessPolicy: input.accessPolicy,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/audit");
    revalidatePath("/admin/realms");
    revalidatePath(`/admin/realms/${input.realmKey}`);
    revalidatePath("/expedition/nearfield");
    revalidatePath("/shelter");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

export async function deleteRealmUnitAction(input: {
  realmKey: string;
  unitKey: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const { error } = await supabase
      .from("portal_realm_units")
      .delete()
      .eq("realm_key", input.realmKey)
      .eq("unit_key", input.unitKey);
    if (error) return { ok: false, error: error.message };

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "realm.unit_deleted",
      targetType: "realm_unit",
      targetKey: `${input.realmKey}:${input.unitKey}`,
      summary: `거점 '${input.unitKey}' 삭제`,
      metadata: {
        realmKey: input.realmKey,
        unitKey: input.unitKey,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/admin/audit");
    revalidatePath("/admin/realms");
    revalidatePath(`/admin/realms/${input.realmKey}`);
    revalidatePath("/expedition/nearfield");
    revalidatePath("/shelter");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

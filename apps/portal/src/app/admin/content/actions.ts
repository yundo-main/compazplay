"use server";

import { revalidatePath } from "next/cache";
import { logAdminAuditEvent } from "@/lib/admin/audit";
import { PLANET_ORDER } from "@/lib/planets-config";
import {
  loadCmsRevisions,
  publishCmsItem,
  rollbackCmsItem,
  upsertCmsDraft,
} from "@/lib/cms/server";
import type {
  CmsContentItem,
  CmsContentRevision,
  UpsertCmsDraftInput,
} from "@/lib/cms/types";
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

export interface CmsActionResult {
  readonly ok: boolean;
  readonly item: CmsContentItem | null;
  readonly error?: string;
  readonly migrationReady: boolean;
}

export async function saveCmsDraftAction(
  input: UpsertCmsDraftInput,
): Promise<CmsActionResult> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const result = await upsertCmsDraft(supabase, user.id, input);
    if (result.error) {
      return {
        ok: false,
        item: null,
        error: result.error,
        migrationReady: result.migrationReady,
      };
    }

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "cms.draft_saved",
      targetType: "cms_content",
      targetKey: `${input.realm_key.trim()}:${input.unit_key.trim()}`,
      summary: `CMS 초안 저장 (${input.title.trim()})`,
      metadata: {
        realmKey: input.realm_key.trim(),
        unitKey: input.unit_key.trim(),
        contentType: input.content_type,
        itemId: result.item?.id ?? null,
      },
    });

    revalidatePath("/admin/content");
    revalidatePath("/admin/audit");
    revalidatePath("/admin");
    return {
      ok: true,
      item: result.item,
      migrationReady: result.migrationReady,
    };
  } catch (err) {
    return {
      ok: false,
      item: null,
      error: err instanceof Error ? err.message : "초안 저장에 실패했습니다.",
      migrationReady: true,
    };
  }
}

export async function publishCmsItemAction(input: {
  itemId: string;
  realmKey: string;
  changeNote?: string | null;
}): Promise<CmsActionResult> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const result = await publishCmsItem(
      supabase,
      user.id,
      input.itemId,
      input.changeNote,
    );
    if (result.error) {
      return {
        ok: false,
        item: null,
        error: result.error,
        migrationReady: result.migrationReady,
      };
    }

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "cms.published",
      targetType: "cms_content",
      targetKey: result.item
        ? `${result.item.realm_key}:${result.item.unit_key}`
        : input.itemId,
      summary: input.changeNote?.trim()
        ? `CMS 리비전 배포 (${input.changeNote.trim()})`
        : `CMS 리비전 v${result.item?.published_version ?? "?"} 배포`,
      metadata: {
        itemId: input.itemId,
        realmKey: input.realmKey.trim(),
        publishedVersion: result.item?.published_version ?? null,
        changeNote: input.changeNote?.trim() || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/admin/content");
    revalidatePath("/admin/audit");
    revalidatePath("/admin");
    revalidatePath("/planets/[planetKey]", "page");
    for (const planetKey of PLANET_ORDER) {
      revalidatePath(`/planets/${planetKey}`);
    }
    if (input.realmKey.trim()) {
      revalidatePath(`/api/cms/${input.realmKey.trim()}`);
    }
    return {
      ok: true,
      item: result.item,
      migrationReady: result.migrationReady,
    };
  } catch (err) {
    return {
      ok: false,
      item: null,
      error: err instanceof Error ? err.message : "콘텐츠 배포에 실패했습니다.",
      migrationReady: true,
    };
  }
}

export async function rollbackCmsItemAction(input: {
  itemId: string;
  realmKey: string;
  version: number;
  publishNow?: boolean;
}): Promise<CmsActionResult> {
  try {
    const { supabase, user } = await requireTotalAdmin();
    const result = await rollbackCmsItem(
      supabase,
      user.id,
      input.itemId,
      input.version,
      { publish: Boolean(input.publishNow) },
    );
    if (result.error) {
      return {
        ok: false,
        item: null,
        error: result.error,
        migrationReady: result.migrationReady,
      };
    }

    await logAdminAuditEvent(supabase, {
      actorId: user.id,
      actorEmail: user.email,
      action: "cms.rolled_back",
      targetType: "cms_content",
      targetKey: result.item
        ? `${result.item.realm_key}:${result.item.unit_key}`
        : input.itemId,
      summary: `CMS 리비전 v${input.version}으로 롤백${input.publishNow ? " 및 즉시 배포" : ""}`,
      metadata: {
        itemId: input.itemId,
        realmKey: input.realmKey.trim(),
        targetVersion: input.version,
        publishNow: Boolean(input.publishNow),
      },
    });

    revalidatePath("/");
    revalidatePath("/admin/content");
    revalidatePath("/admin/audit");
    revalidatePath("/admin");
    revalidatePath("/planets/[planetKey]", "page");
    for (const planetKey of PLANET_ORDER) {
      revalidatePath(`/planets/${planetKey}`);
    }
    if (input.realmKey.trim()) {
      revalidatePath(`/api/cms/${input.realmKey.trim()}`);
    }
    return {
      ok: true,
      item: result.item,
      migrationReady: result.migrationReady,
    };
  } catch (err) {
    return {
      ok: false,
      item: null,
      error: err instanceof Error ? err.message : "리비전 롤백에 실패했습니다.",
      migrationReady: true,
    };
  }
}

export async function loadCmsRevisionsAction(itemId: string): Promise<{
  readonly ok: boolean;
  readonly revisions: CmsContentRevision[];
  readonly error?: string;
}> {
  try {
    const { supabase } = await requireTotalAdmin();
    const revisions = await loadCmsRevisions(supabase, itemId);
    return { ok: true, revisions };
  } catch (err) {
    return {
      ok: false,
      revisions: [],
      error: err instanceof Error ? err.message : "리비전 이력을 불러오지 못했습니다.",
    };
  }
}

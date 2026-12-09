import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computeCmsOverviewStats,
  isCmsContentStatus,
  isCmsContentType,
  sanitizeCmsPayload,
  toPublishedRealmContentMap,
  type CmsContentItem,
  type CmsContentRevision,
  type CmsOverviewResult,
  type PublishedRealmContentItem,
  type PublishedRealmContentsResult,
  type UpsertCmsDraftInput,
} from "./types.ts";

const CMS_ITEM_COLUMNS =
  "id, realm_key, unit_key, content_type, title, summary, status, draft_payload, published_payload, published_version, sort_order, updated_by, published_by, published_at, created_at, updated_at";

const CMS_REVISION_COLUMNS =
  "id, item_id, version, payload, change_note, created_by, created_at";

const CMS_PUBLISHED_COLUMNS =
  "id, realm_key, unit_key, content_type, title, summary, published_payload, published_version, sort_order, published_at, updated_at";

interface SupabaseLikeError {
  readonly code?: string;
  readonly message?: string;
}

export function isMissingTableError(error: SupabaseLikeError | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42P01" || error.code === "PGRST205") return true;
  const msg = error.message ?? "";
  return (
    msg.includes("does not exist") ||
    msg.includes("Could not find the table") ||
    msg.includes("schema cache")
  );
}

export function isMissingRpcError(error: SupabaseLikeError | null | undefined): boolean {
  if (!error) return false;
  if (error.code === "42883" || error.code === "PGRST202") return true;
  const msg = error.message ?? "";
  return (
    msg.includes("Could not find the function") ||
    (msg.includes("function") && msg.includes("does not exist"))
  );
}

export async function loadAdminCmsOverview(
  supabase: SupabaseClient,
  realmKey?: string,
): Promise<CmsOverviewResult> {
  try {
    let query = supabase
      .from("portal_content_items")
      .select(CMS_ITEM_COLUMNS)
      .order("realm_key", { ascending: true })
      .order("sort_order", { ascending: true })
      .order("unit_key", { ascending: true });

    const trimmedRealm = realmKey?.trim();
    if (trimmedRealm) {
      query = query.eq("realm_key", trimmedRealm);
    }

    const { data, error } = await query;

    if (error) {
      if (isMissingTableError(error)) {
        return {
          items: [],
          migrationReady: false,
          stats: computeCmsOverviewStats([]),
        };
      }
      return {
        items: [],
        migrationReady: true,
        stats: computeCmsOverviewStats([]),
      };
    }

    const items = (data ?? []) as CmsContentItem[];
    return {
      items,
      migrationReady: true,
      stats: computeCmsOverviewStats(items),
    };
  } catch {
    return {
      items: [],
      migrationReady: false,
      stats: computeCmsOverviewStats([]),
    };
  }
}

export async function loadCmsRevisions(
  supabase: SupabaseClient,
  itemId: string,
): Promise<CmsContentRevision[]> {
  if (!itemId.trim()) return [];
  try {
    const { data, error } = await supabase
      .from("portal_content_revisions")
      .select(CMS_REVISION_COLUMNS)
      .eq("item_id", itemId)
      .order("version", { ascending: false });

    if (error) {
      return [];
    }
    return (data ?? []) as CmsContentRevision[];
  } catch {
    return [];
  }
}

export interface CmsMutationResult {
  readonly item: CmsContentItem | null;
  readonly error: string | null;
  readonly migrationReady: boolean;
}

export async function upsertCmsDraft(
  supabase: SupabaseClient,
  userId: string,
  input: UpsertCmsDraftInput,
): Promise<CmsMutationResult> {
  const realmKey = input.realm_key.trim();
  const unitKey = input.unit_key.trim();
  const title = input.title.trim();

  if (!realmKey) {
    return { item: null, error: "realm_key는 필수 항목입니다.", migrationReady: true };
  }
  if (!unitKey) {
    return { item: null, error: "unit_key는 필수 항목입니다.", migrationReady: true };
  }
  if (!title) {
    return { item: null, error: "제목(title)은 필수 항목입니다.", migrationReady: true };
  }
  if (!isCmsContentType(input.content_type)) {
    return { item: null, error: "지원하지 않는 content_type입니다.", migrationReady: true };
  }
  if (input.status !== undefined && !isCmsContentStatus(input.status)) {
    return { item: null, error: "지원하지 않는 status입니다.", migrationReady: true };
  }

  const sanitized = sanitizeCmsPayload(input.content_type, input.draft_payload);
  if (!sanitized.ok) {
    return { item: null, error: sanitized.error, migrationReady: true };
  }

  const summary =
    input.summary === undefined || input.summary === null
      ? null
      : input.summary.trim() || null;
  const sortOrder =
    typeof input.sort_order === "number" && Number.isFinite(input.sort_order)
      ? Math.trunc(input.sort_order)
      : 0;

  try {
    if (input.id?.trim()) {
      const updateRow: Record<string, unknown> = {
        realm_key: realmKey,
        unit_key: unitKey,
        content_type: input.content_type,
        title,
        summary,
        draft_payload: sanitized.payload,
        sort_order: sortOrder,
        updated_by: userId,
      };
      if (input.status !== undefined) {
        updateRow.status = input.status;
      }

      const { data, error } = await supabase
        .from("portal_content_items")
        .update(updateRow)
        .eq("id", input.id.trim())
        .select(CMS_ITEM_COLUMNS)
        .single();

      if (error) {
        if (isMissingTableError(error)) {
          return {
            item: null,
            error: "CMS 마이그레이션(019_content_cms_additive.sql)이 아직 적용되지 않았습니다.",
            migrationReady: false,
          };
        }
        return { item: null, error: error.message, migrationReady: true };
      }

      return { item: data as CmsContentItem, error: null, migrationReady: true };
    }

    const upsertRow: Record<string, unknown> = {
      realm_key: realmKey,
      unit_key: unitKey,
      content_type: input.content_type,
      title,
      summary,
      draft_payload: sanitized.payload,
      sort_order: sortOrder,
      updated_by: userId,
    };
    if (input.status !== undefined) {
      upsertRow.status = input.status;
    }

    const { data, error } = await supabase
      .from("portal_content_items")
      .upsert(upsertRow, { onConflict: "realm_key,unit_key,content_type" })
      .select(CMS_ITEM_COLUMNS)
      .single();

    if (error) {
      if (isMissingTableError(error)) {
        return {
          item: null,
          error: "CMS 마이그레이션(019_content_cms_additive.sql)이 아직 적용되지 않았습니다.",
          migrationReady: false,
        };
      }
      return { item: null, error: error.message, migrationReady: true };
    }

    return { item: data as CmsContentItem, error: null, migrationReady: true };
  } catch (err) {
    return {
      item: null,
      error: err instanceof Error ? err.message : "초안 저장 중 오류가 발생했습니다.",
      migrationReady: true,
    };
  }
}

export async function publishCmsItem(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  changeNote?: string | null,
): Promise<CmsMutationResult> {
  const trimmedId = itemId.trim();
  if (!trimmedId) {
    return { item: null, error: "itemId는 필수 항목입니다.", migrationReady: true };
  }

  const normalizedNote = changeNote?.trim() || null;

  try {
    const rpcRes = await supabase.rpc("publish_portal_content_revision", {
      p_item_id: trimmedId,
      p_change_note: normalizedNote,
    });

    if (!rpcRes.error && rpcRes.data) {
      return {
        item: rpcRes.data as CmsContentItem,
        error: null,
        migrationReady: true,
      };
    }

    if (rpcRes.error && !isMissingRpcError(rpcRes.error)) {
      if (isMissingTableError(rpcRes.error)) {
        return {
          item: null,
          error: "CMS 마이그레이션(019_content_cms_additive.sql)이 아직 적용되지 않았습니다.",
          migrationReady: false,
        };
      }
      return { item: null, error: rpcRes.error.message, migrationReady: true };
    }

    // Fallback when RPC is not yet exposed in PostgREST schema cache
    const existingRes = await supabase
      .from("portal_content_items")
      .select(CMS_ITEM_COLUMNS)
      .eq("id", trimmedId)
      .single();

    if (existingRes.error) {
      if (isMissingTableError(existingRes.error)) {
        return {
          item: null,
          error: "CMS 마이그레이션(019_content_cms_additive.sql)이 아직 적용되지 않았습니다.",
          migrationReady: false,
        };
      }
      return { item: null, error: existingRes.error.message, migrationReady: true };
    }

    const existing = existingRes.data as CmsContentItem;
    const nextVersion = (existing.published_version ?? 0) + 1;
    const nowIso = new Date().toISOString();

    const updatedRes = await supabase
      .from("portal_content_items")
      .update({
        published_payload: existing.draft_payload,
        published_version: nextVersion,
        status: "published",
        published_by: userId,
        updated_by: userId,
        published_at: nowIso,
      })
      .eq("id", trimmedId)
      .select(CMS_ITEM_COLUMNS)
      .single();

    if (updatedRes.error) {
      return { item: null, error: updatedRes.error.message, migrationReady: true };
    }

    await supabase.from("portal_content_revisions").insert({
      item_id: trimmedId,
      version: nextVersion,
      payload: existing.draft_payload,
      change_note: normalizedNote,
      created_by: userId,
    });

    return {
      item: updatedRes.data as CmsContentItem,
      error: null,
      migrationReady: true,
    };
  } catch (err) {
    return {
      item: null,
      error: err instanceof Error ? err.message : "배포 처리 중 오류가 발생했습니다.",
      migrationReady: true,
    };
  }
}

export interface RollbackCmsOptions {
  readonly publish?: boolean;
  readonly changeNote?: string | null;
}

export async function rollbackCmsItem(
  supabase: SupabaseClient,
  userId: string,
  itemId: string,
  version: number,
  options?: RollbackCmsOptions,
): Promise<CmsMutationResult> {
  const trimmedId = itemId.trim();
  if (!trimmedId) {
    return { item: null, error: "itemId는 필수 항목입니다.", migrationReady: true };
  }
  if (!Number.isInteger(version) || version < 1) {
    return { item: null, error: "유효한 리비전 번호가 아닙니다.", migrationReady: true };
  }

  try {
    const revRes = await supabase
      .from("portal_content_revisions")
      .select(CMS_REVISION_COLUMNS)
      .eq("item_id", trimmedId)
      .eq("version", version)
      .maybeSingle();

    if (revRes.error) {
      if (isMissingTableError(revRes.error)) {
        return {
          item: null,
          error: "CMS 마이그레이션(019_content_cms_additive.sql)이 아직 적용되지 않았습니다.",
          migrationReady: false,
        };
      }
      return { item: null, error: revRes.error.message, migrationReady: true };
    }

    const revision = revRes.data as CmsContentRevision | null;
    if (!revision) {
      return {
        item: null,
        error: `요청한 리비전(v${version})을 찾을 수 없습니다.`,
        migrationReady: true,
      };
    }

    const updateRes = await supabase
      .from("portal_content_items")
      .update({
        draft_payload: revision.payload,
        updated_by: userId,
      })
      .eq("id", trimmedId)
      .select(CMS_ITEM_COLUMNS)
      .single();

    if (updateRes.error) {
      return { item: null, error: updateRes.error.message, migrationReady: true };
    }

    if (options?.publish) {
      const note = options.changeNote?.trim() || `v${version} 리비전으로 복원 배포`;
      return publishCmsItem(supabase, userId, trimmedId, note);
    }

    return {
      item: updateRes.data as CmsContentItem,
      error: null,
      migrationReady: true,
    };
  } catch (err) {
    return {
      item: null,
      error: err instanceof Error ? err.message : "롤백 처리 중 오류가 발생했습니다.",
      migrationReady: true,
    };
  }
}

export async function loadPublishedRealmContents(
  supabase: SupabaseClient,
  realmKey: string,
): Promise<PublishedRealmContentsResult> {
  const trimmedRealm = realmKey.trim();
  if (!trimmedRealm) {
    return {
      realmKey: "",
      items: [],
      byKey: {},
      migrationReady: true,
    };
  }

  try {
    const rpcRes = await supabase.rpc("get_published_realm_contents", {
      p_realm_key: trimmedRealm,
    });

    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      const items = rpcRes.data as PublishedRealmContentItem[];
      return {
        realmKey: trimmedRealm,
        items,
        byKey: toPublishedRealmContentMap(items),
        migrationReady: true,
      };
    }

    if (rpcRes.error && !isMissingRpcError(rpcRes.error)) {
      if (isMissingTableError(rpcRes.error)) {
        return {
          realmKey: trimmedRealm,
          items: [],
          byKey: {},
          migrationReady: false,
        };
      }
      return {
        realmKey: trimmedRealm,
        items: [],
        byKey: {},
        migrationReady: true,
      };
    }

    // Fallback when RPC is not yet exposed
    const fallbackRes = await supabase
      .from("portal_content_items")
      .select(CMS_PUBLISHED_COLUMNS)
      .eq("realm_key", trimmedRealm)
      .eq("status", "published")
      .not("published_payload", "is", null)
      .order("sort_order", { ascending: true })
      .order("unit_key", { ascending: true });

    if (fallbackRes.error) {
      return {
        realmKey: trimmedRealm,
        items: [],
        byKey: {},
        migrationReady: !isMissingTableError(fallbackRes.error),
      };
    }

    const items = (fallbackRes.data ?? []) as PublishedRealmContentItem[];
    return {
      realmKey: trimmedRealm,
      items,
      byKey: toPublishedRealmContentMap(items),
      migrationReady: true,
    };
  } catch {
    return {
      realmKey: trimmedRealm,
      items: [],
      byKey: {},
      migrationReady: false,
    };
  }
}

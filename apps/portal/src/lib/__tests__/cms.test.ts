import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CMS_CONTENT_TYPES,
  CMS_CONTENT_TYPE_META,
  CMS_CONTENT_STATUS_LABELS,
  computeCmsOverviewStats,
  getDefaultPayloadForType,
  makePublishedContentKey,
  sanitizeCmsPayload,
  toPublishedRealmContentMap,
  type CmsContentItem,
  type PublishedRealmContentItem,
} from "../cms/types.ts";
import {
  isMissingRpcError,
  isMissingTableError,
  loadAdminCmsOverview,
  loadCmsRevisions,
  loadPublishedRealmContents,
  publishCmsItem,
  upsertCmsDraft,
} from "../cms/server.ts";

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

test("CMS_CONTENT_TYPE_META covers all 4 types with Korean labels and zero emojis", () => {
  assert.equal(CMS_CONTENT_TYPES.length, 4);
  for (const type of CMS_CONTENT_TYPES) {
    const meta = CMS_CONTENT_TYPE_META[type];
    assert.ok(meta, `missing meta for ${type}`);
    assert.equal(meta.type, type);
    assert.ok(meta.label.length > 0);
    assert.ok(meta.shortLabel.length > 0);
    assert.ok(meta.description.length > 0);
    assert.equal(EMOJI_REGEX.test(meta.label), false);
    assert.equal(EMOJI_REGEX.test(meta.description), false);
  }
  assert.equal(CMS_CONTENT_STATUS_LABELS.draft, "초안");
  assert.equal(CMS_CONTENT_STATUS_LABELS.published, "배포됨");
  assert.equal(CMS_CONTENT_STATUS_LABELS.archived, "보관됨");
});

test("getDefaultPayloadForType returns valid fresh starter payloads for all types", () => {
  for (const type of CMS_CONTENT_TYPES) {
    const p1 = getDefaultPayloadForType(type);
    const p2 = getDefaultPayloadForType(type);
    assert.notEqual(p1, p2);
    const res = sanitizeCmsPayload(type, p1);
    assert.equal(res.ok, true, `default payload failed validation for ${type}`);
  }
});

test("sanitizeCmsPayload validates structure and strips dangerous keys", () => {
  assert.equal(sanitizeCmsPayload("slg_stage", null).ok, false);
  assert.equal(sanitizeCmsPayload("slg_stage", []).ok, false);
  assert.equal(sanitizeCmsPayload("slg_stage", "text").ok, false);
  assert.equal(sanitizeCmsPayload("slg_stage", { steps: "not-array" }).ok, false);
  assert.equal(sanitizeCmsPayload("deep_guide", { body_markdown: 123 }).ok, false);
  assert.equal(sanitizeCmsPayload("practice_quest", { hints: "hint" }).ok, false);
  assert.equal(sanitizeCmsPayload("realm_briefing", { onboardingDialogues: {} }).ok, false);
  assert.equal(sanitizeCmsPayload("practice_quest", { xpReward: Number.NaN }).ok, false);

  const rawWithProto = JSON.parse(
    '{"title":"ok","__proto__":{"polluted":true},"nested":{"constructor":"bad","safe":42}}',
  );
  const cleaned = sanitizeCmsPayload("deep_guide", rawWithProto);
  assert.equal(cleaned.ok, true);
  if (cleaned.ok) {
    assert.equal(Object.prototype.hasOwnProperty.call(cleaned.payload, "__proto__"), false);
    const nested = cleaned.payload.nested as Record<string, unknown>;
    assert.equal(Object.prototype.hasOwnProperty.call(nested, "constructor"), false);
    assert.equal(nested.safe, 42);
  }
});

test("computeCmsOverviewStats and toPublishedRealmContentMap summarize items accurately", () => {
  const sampleItems: CmsContentItem[] = [
    {
      id: "item-1",
      realm_key: "docker",
      unit_key: "docker-01",
      content_type: "slg_stage",
      title: "제1부두",
      summary: null,
      status: "published",
      draft_payload: {},
      published_payload: { territoryId: "docker-01" },
      published_version: 2,
      sort_order: 1,
      updated_by: null,
      published_by: null,
      published_at: "2026-12-09T00:00:00Z",
      created_at: "2026-12-09T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    },
    {
      id: "item-2",
      realm_key: "docker",
      unit_key: "docker-01",
      content_type: "deep_guide",
      title: "컨테이너 심화 도감",
      summary: "도감",
      status: "draft",
      draft_payload: { body_markdown: "# Hello" },
      published_payload: null,
      published_version: 0,
      sort_order: 2,
      updated_by: null,
      published_by: null,
      published_at: null,
      created_at: "2026-12-09T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    },
  ];

  const stats = computeCmsOverviewStats(sampleItems);
  assert.equal(stats.total, 2);
  assert.equal(stats.published, 1);
  assert.equal(stats.draft, 1);
  assert.equal(stats.archived, 0);
  assert.equal(stats.byType.slg_stage, 1);
  assert.equal(stats.byType.deep_guide, 1);
  assert.equal(stats.byRealm.docker, 2);

  const pubItems: PublishedRealmContentItem[] = [
    {
      id: "item-1",
      realm_key: "docker",
      unit_key: "docker-01",
      content_type: "slg_stage",
      title: "제1부두",
      summary: null,
      published_payload: { territoryId: "docker-01" },
      published_version: 2,
      sort_order: 1,
      published_at: "2026-12-09T00:00:00Z",
      updated_at: "2026-12-09T00:00:00Z",
    },
  ];
  const map = toPublishedRealmContentMap(pubItems);
  assert.equal(map[makePublishedContentKey("slg_stage", "docker-01")]?.published_version, 2);
});

function createMissingTableSupabaseMock(errorCode: "42P01" | "PGRST205"): SupabaseClient {
  const err = {
    code: errorCode,
    message:
      errorCode === "42P01"
        ? 'relation "public.portal_content_items" does not exist'
        : "Could not find the table 'public.portal_content_items' in the schema cache",
  };

  const chain: Record<string, unknown> = {
    select: () => chain,
    eq: () => chain,
    not: () => chain,
    order: () => chain,
    update: () => chain,
    upsert: () => chain,
    insert: () => Promise.resolve({ data: null, error: err }),
    single: () => Promise.resolve({ data: null, error: err }),
    maybeSingle: () => Promise.resolve({ data: null, error: err }),
    then: (resolve: (val: unknown) => void) => resolve({ data: null, error: err }),
  };

  return {
    from: () => chain,
    rpc: () =>
      Promise.resolve({
        data: null,
        error: {
          code: "PGRST202",
          message: "Could not find the function public.get_published_realm_contents in the schema cache",
        },
      }),
  } as unknown as SupabaseClient;
}

test("error helpers recognize 42P01, PGRST205, 42883, and PGRST202", () => {
  assert.equal(isMissingTableError({ code: "42P01" }), true);
  assert.equal(isMissingTableError({ code: "PGRST205" }), true);
  assert.equal(isMissingTableError({ code: "23505" }), false);
  assert.equal(isMissingRpcError({ code: "42883" }), true);
  assert.equal(isMissingRpcError({ code: "PGRST202" }), true);
  assert.equal(isMissingRpcError({ code: "42501" }), false);
});

test("server loaders and mutations gracefully fall back when 019 migration is missing (42P01 / PGRST205)", async () => {
  for (const code of ["42P01", "PGRST205"] as const) {
    const mockClient = createMissingTableSupabaseMock(code);

    const overview = await loadAdminCmsOverview(mockClient, "docker");
    assert.equal(overview.migrationReady, false);
    assert.deepEqual(overview.items, []);
    assert.equal(overview.stats.total, 0);

    const revisions = await loadCmsRevisions(mockClient, "item-1");
    assert.deepEqual(revisions, []);

    const published = await loadPublishedRealmContents(mockClient, "docker");
    assert.equal(published.migrationReady, false);
    assert.equal(published.realmKey, "docker");
    assert.deepEqual(published.items, []);
    assert.deepEqual(published.byKey, {});

    const upsertRes = await upsertCmsDraft(mockClient, "user-1", {
      realm_key: "docker",
      unit_key: "docker-01",
      content_type: "slg_stage",
      title: "테스트 스테이지",
      draft_payload: getDefaultPayloadForType("slg_stage"),
    });
    assert.equal(upsertRes.migrationReady, false);
    assert.equal(upsertRes.item, null);
    assert.ok(upsertRes.error);

    const pubRes = await publishCmsItem(mockClient, "user-1", "item-1", "초기 배포");
    assert.equal(pubRes.migrationReady, false);
    assert.equal(pubRes.item, null);
    assert.ok(pubRes.error);
  }
});

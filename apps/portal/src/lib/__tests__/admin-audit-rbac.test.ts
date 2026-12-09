import test from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ADMIN_AUDIT_ACTION_LABELS,
  getAdminAuditActionLabel,
  isMissingAuditTableError,
  loadAdminAuditLogs,
  logAdminAuditEvent,
} from "../admin/audit.ts";
import {
  ADMIN_AREAS,
  ADMIN_ROLE_META,
  ADMIN_ROLE_TIERS,
  canAccessAdminArea,
  isAdminRoleTier,
  loadAdminRoles,
  resolveMyAdminRole,
  upsertAdminRole,
} from "../admin/rbac.ts";

const EMOJI_REGEX = /\p{Extended_Pictographic}/u;

test("ADMIN_ROLE_META covers all 3 tiers with Korean copy and zero emojis", () => {
  assert.deepEqual(ADMIN_ROLE_TIERS, ["super_admin", "content_editor", "instructor"]);

  for (const tier of ADMIN_ROLE_TIERS) {
    const meta = ADMIN_ROLE_META[tier];
    assert.ok(meta, `missing role meta for ${tier}`);
    assert.equal(meta.role, tier);
    assert.ok(meta.label.length > 0);
    assert.ok(meta.shortLabel.length > 0);
    assert.ok(meta.description.length > 0);
    assert.ok(meta.allowedRoutePrefixes.length > 0);
    assert.ok(meta.allowedAreas.length > 0);
    assert.equal(EMOJI_REGEX.test(meta.label), false);
    assert.equal(EMOJI_REGEX.test(meta.shortLabel), false);
    assert.equal(EMOJI_REGEX.test(meta.description), false);
  }

  assert.equal(isAdminRoleTier("super_admin"), true);
  assert.equal(isAdminRoleTier("content_editor"), true);
  assert.equal(isAdminRoleTier("instructor"), true);
  assert.equal(isAdminRoleTier("guest"), false);
  assert.equal(isAdminRoleTier(null), false);
});

test("ADMIN_AUDIT_ACTION_LABELS uses Korean labels with zero emojis", () => {
  const entries = Object.entries(ADMIN_AUDIT_ACTION_LABELS);
  assert.ok(entries.length >= 6);
  for (const [action, label] of entries) {
    assert.ok(action.length > 0);
    assert.ok(label.length > 0);
    assert.equal(EMOJI_REGEX.test(label), false);
    assert.equal(getAdminAuditActionLabel(action), label);
  }
  assert.equal(getAdminAuditActionLabel("custom.action"), "custom.action");
});

test("canAccessAdminArea enforces 3-tier RBAC matrix accurately", () => {
  // super_admin: full access across all areas
  for (const area of ADMIN_AREAS) {
    assert.equal(canAccessAdminArea("super_admin", area), true, `super_admin should access ${area}`);
  }

  // content_editor: dashboard, content, realms only
  const editorAllowed = new Set(["dashboard", "content", "realms"]);
  for (const area of ADMIN_AREAS) {
    assert.equal(
      canAccessAdminArea("content_editor", area),
      editorAllowed.has(area),
      `content_editor mismatch for ${area}`,
    );
  }

  // instructor: dashboard, classes, trainees only
  const instructorAllowed = new Set(["dashboard", "classes", "trainees"]);
  for (const area of ADMIN_AREAS) {
    assert.equal(
      canAccessAdminArea("instructor", area),
      instructorAllowed.has(area),
      `instructor mismatch for ${area}`,
    );
  }

  // null / undefined: no access
  for (const area of ADMIN_AREAS) {
    assert.equal(canAccessAdminArea(null, area), false);
    assert.equal(canAccessAdminArea(undefined, area), false);
  }
});

function createMissingMigrationMock(errorCode: "42P01" | "PGRST205"): SupabaseClient {
  const err = {
    code: errorCode,
    message:
      errorCode === "42P01"
        ? 'relation "public.portal_admin_audit_logs" does not exist'
        : "Could not find the table 'public.portal_admin_audit_logs' in the schema cache",
  };

  const chain: Record<string, unknown> = {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    limit: () => chain,
    upsert: () => chain,
    insert: () => Promise.resolve({ data: null, error: err }),
    single: () => Promise.resolve({ data: null, error: err }),
    then: (resolve: (val: unknown) => void) => resolve({ data: null, error: err }),
  };

  return {
    from: () => chain,
    rpc: () =>
      Promise.resolve({
        data: null,
        error: {
          code: "PGRST202",
          message: "Could not find the function public.get_my_admin_role in the schema cache",
        },
      }),
  } as unknown as SupabaseClient;
}

test("Fallback-First graceful behavior when migration 020 is missing (42P01 / PGRST205)", async () => {
  assert.equal(isMissingAuditTableError({ code: "42P01" }), true);
  assert.equal(isMissingAuditTableError({ code: "PGRST205" }), true);
  assert.equal(isMissingAuditTableError({ code: "23505" }), false);

  for (const code of ["42P01", "PGRST205"] as const) {
    const mockClient = createMissingMigrationMock(code);

    const logRes = await logAdminAuditEvent(mockClient, {
      actorId: "admin-1",
      actorEmail: "admin@compazplay.com",
      action: "cms.published",
      targetType: "cms_item",
      targetKey: "docker/docker-01",
      summary: "제1부두 배포",
    });
    assert.equal(logRes.ok, false);
    assert.equal(logRes.fallback, true);

    const auditOverview = await loadAdminAuditLogs(mockClient, {
      action: "cms.published",
      targetType: "cms_item",
      limit: 20,
    });
    assert.equal(auditOverview.migrationReady, false);
    assert.deepEqual(auditOverview.logs, []);

    const rolesOverview = await loadAdminRoles(mockClient);
    assert.equal(rolesOverview.migrationReady, false);
    assert.deepEqual(rolesOverview.roles, []);

    const upsertRes = await upsertAdminRole(mockClient, "admin-1", {
      userId: "user-2",
      role: "content_editor",
      note: "콘텐츠 편집 담당",
    });
    assert.equal(upsertRes.migrationReady, false);
    assert.equal(upsertRes.role, null);
    assert.ok(upsertRes.error);

    const resolvedAdmin = await resolveMyAdminRole(mockClient, { isAdmin: true });
    assert.equal(resolvedAdmin, "super_admin");

    const resolvedTeacher = await resolveMyAdminRole(mockClient, { isTeacher: true });
    assert.equal(resolvedTeacher, "instructor");

    const resolvedNone = await resolveMyAdminRole(mockClient, {});
    assert.equal(resolvedNone, null);
  }
});

test("logAdminAuditEvent never throws on unexpected network errors and validates inputs", async () => {
  const throwingClient = {
    from: () => {
      throw new Error("network timeout");
    },
  } as unknown as SupabaseClient;

  const res = await logAdminAuditEvent(throwingClient, {
    action: "realm.config_saved",
    targetType: "realm",
    targetKey: "docker",
  });
  assert.equal(res.ok, false);
  assert.equal(res.fallback, true);

  const invalidRes = await logAdminAuditEvent(throwingClient, {
    action: "  ",
    targetType: "realm",
    targetKey: "docker",
  });
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.fallback, false);

  const invalidRoleRes = await upsertAdminRole(throwingClient, "admin-1", {
    userId: "",
    role: "content_editor",
  });
  assert.equal(invalidRoleRes.role, null);
  assert.equal(invalidRoleRes.migrationReady, true);
  assert.ok(invalidRoleRes.error);
});

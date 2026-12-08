import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  EffectiveRealmManifest,
  RealmConfigRow,
  RealmUnitRow,
} from "./realm-control";

export interface RealmClassAccessRow {
  readonly realm_key: string;
  readonly class_id: string;
  readonly is_enabled: boolean;
  readonly open_at: string | null;
  readonly close_at: string | null;
}

export interface UnitClassRuleRow {
  readonly unit_id: string;
  readonly class_id: string;
  readonly is_visible: boolean;
  readonly due_at: string | null;
}

export interface AdminClassOption {
  readonly id: string;
  readonly name: string;
}

export async function loadEffectiveRealmManifest(
  supabase: SupabaseClient,
  targetRealm: string | null = null,
  simulateUser = false,
): Promise<EffectiveRealmManifest | null> {
  try {
    const { data, error } = await supabase.rpc("get_effective_realm_manifest", {
      target_realm: targetRealm,
      simulate_user: simulateUser,
    });
    if (error || !data || typeof data !== "object") {
      return null;
    }
    const raw = data as Partial<EffectiveRealmManifest>;
    return {
      is_admin: Boolean(raw.is_admin),
      realms: Array.isArray(raw.realms) ? (raw.realms as RealmConfigRow[]) : [],
      units: Array.isArray(raw.units) ? (raw.units as RealmUnitRow[]) : [],
    };
  } catch {
    return null;
  }
}

export async function loadAdminRealmsOverview(supabase: SupabaseClient): Promise<{
  configs: RealmConfigRow[];
  classAccess: RealmClassAccessRow[];
  unitCounts: Record<string, number>;
  classes: AdminClassOption[];
  migrationReady: boolean;
}> {
  const [configsRes, accessRes, unitsRes, classesRes] = await Promise.all([
    supabase
      .from("portal_realm_configs")
      .select(
        "realm_key, status, access_policy, display_name, subtitle, notice_banner, direct_site_url, open_at, close_at, sort_order",
      )
      .order("sort_order", { ascending: true }),
    supabase
      .from("portal_realm_class_access")
      .select("realm_key, class_id, is_enabled, open_at, close_at"),
    supabase.from("portal_realm_units").select("realm_key"),
    supabase.from("classes").select("id, name").order("name", { ascending: true }),
  ]);

  const migrationReady = !configsRes.error;
  const unitCounts: Record<string, number> = {};
  for (const row of (unitsRes.data ?? []) as Array<{ realm_key: string }>) {
    unitCounts[row.realm_key] = (unitCounts[row.realm_key] ?? 0) + 1;
  }

  return {
    configs: (configsRes.data ?? []) as RealmConfigRow[],
    classAccess: (accessRes.data ?? []) as RealmClassAccessRow[],
    unitCounts,
    classes: ((classesRes.data ?? []) as AdminClassOption[]),
    migrationReady,
  };
}

export async function loadAdminRealmDetail(
  supabase: SupabaseClient,
  realmKey: string,
): Promise<{
  config: RealmConfigRow | null;
  classAccess: RealmClassAccessRow[];
  units: RealmUnitRow[];
  unitClassRules: UnitClassRuleRow[];
  classes: AdminClassOption[];
  migrationReady: boolean;
}> {
  const [configRes, accessRes, unitsRes, classesRes] = await Promise.all([
    supabase
      .from("portal_realm_configs")
      .select(
        "realm_key, status, access_policy, display_name, subtitle, notice_banner, direct_site_url, open_at, close_at, sort_order",
      )
      .eq("realm_key", realmKey)
      .maybeSingle(),
    supabase
      .from("portal_realm_class_access")
      .select("realm_key, class_id, is_enabled, open_at, close_at")
      .eq("realm_key", realmKey),
    supabase
      .from("portal_realm_units")
      .select(
        "id, realm_key, unit_key, unit_type, title, summary, sort_order, is_visible, access_policy, payload",
      )
      .eq("realm_key", realmKey)
      .order("sort_order", { ascending: true }),
    supabase.from("classes").select("id, name").order("name", { ascending: true }),
  ]);

  const units = (unitsRes.data ?? []) as RealmUnitRow[];
  const unitIds = units.map((u) => u.id).filter((id): id is string => Boolean(id));

  let unitClassRules: UnitClassRuleRow[] = [];
  if (unitIds.length > 0) {
    const rulesRes = await supabase
      .from("portal_unit_class_rules")
      .select("unit_id, class_id, is_visible, due_at")
      .in("unit_id", unitIds);
    unitClassRules = (rulesRes.data ?? []) as UnitClassRuleRow[];
  }

  return {
    config: (configRes.data as RealmConfigRow | null) ?? null,
    classAccess: (accessRes.data ?? []) as RealmClassAccessRow[],
    units,
    unitClassRules,
    classes: (classesRes.data ?? []) as AdminClassOption[],
    migrationReady: !configRes.error,
  };
}

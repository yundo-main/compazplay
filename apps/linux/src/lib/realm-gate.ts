export interface RealmManifestUnit {
  readonly unit_key: string;
  readonly unit_type: string;
  readonly title: string;
  readonly summary?: string | null;
  readonly effective_visible?: boolean;
  readonly payload?: Record<string, unknown>;
}

export interface SubdomainRealmPolicy {
  readonly accessible: boolean;
  readonly noticeBanner: string | null;
  readonly hiddenUnitKeys: readonly string[];
  readonly units: readonly RealmManifestUnit[];
}

export function isSafeResourceUrl(value: unknown): value is string {
  return typeof value === 'string' && /^(https?:\/\/|\/)/i.test(value.trim());
}

const DEFAULT_POLICY: SubdomainRealmPolicy = {
  accessible: true,
  noticeBanner: null,
  hiddenUnitKeys: [],
  units: [],
};

const PORTAL_ORIGIN =
  (import.meta.env.VITE_PORTAL_URL as string | undefined)?.replace(/\/+$/, '') ||
  'https://www.compazplay.com';

export async function fetchLinuxRealmPolicy(): Promise<SubdomainRealmPolicy> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(`${PORTAL_ORIGIN}/api/realms/manifest?realm=linux`, {
      credentials: 'include',
      signal: controller.signal,
    });
    if (!res.ok) return DEFAULT_POLICY;
    const data = (await res.json()) as Partial<{
      accessible: boolean;
      noticeBanner: string | null;
      hiddenUnitKeys: string[];
      units: unknown[];
    }>;
    const rawUnits = Array.isArray(data.units) ? data.units : [];
    const units: RealmManifestUnit[] = rawUnits
      .filter(
        (u): u is Record<string, unknown> =>
          Boolean(u) &&
          typeof u === 'object' &&
          typeof (u as Record<string, unknown>).unit_key === 'string',
      )
      .map((u) => ({
        unit_key: String(u.unit_key),
        unit_type: typeof u.unit_type === 'string' ? u.unit_type : 'chapter',
        title: typeof u.title === 'string' ? u.title : String(u.unit_key),
        summary: typeof u.summary === 'string' ? u.summary : null,
        effective_visible: u.effective_visible !== false,
        payload:
          u.payload && typeof u.payload === 'object' && !Array.isArray(u.payload)
            ? (u.payload as Record<string, unknown>)
            : undefined,
      }));
    return {
      accessible: data.accessible !== false,
      noticeBanner: typeof data.noticeBanner === 'string' ? data.noticeBanner : null,
      hiddenUnitKeys: Array.isArray(data.hiddenUnitKeys) ? data.hiddenUnitKeys : [],
      units,
    };
  } catch {
    return DEFAULT_POLICY;
  } finally {
    window.clearTimeout(timer);
  }
}

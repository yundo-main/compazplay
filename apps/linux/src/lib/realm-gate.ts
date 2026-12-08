export interface SubdomainRealmPolicy {
  readonly accessible: boolean;
  readonly noticeBanner: string | null;
  readonly hiddenUnitKeys: readonly string[];
}

const DEFAULT_POLICY: SubdomainRealmPolicy = {
  accessible: true,
  noticeBanner: null,
  hiddenUnitKeys: [],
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
    }>;
    return {
      accessible: data.accessible !== false,
      noticeBanner: typeof data.noticeBanner === 'string' ? data.noticeBanner : null,
      hiddenUnitKeys: Array.isArray(data.hiddenUnitKeys) ? data.hiddenUnitKeys : [],
    };
  } catch {
    return DEFAULT_POLICY;
  } finally {
    window.clearTimeout(timer);
  }
}

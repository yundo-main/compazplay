import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { loadEffectiveRealmManifest } from "@/lib/realm-control-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isUserTestModeCookie, VIEW_MODE_COOKIE_NAME } from "@/lib/view-mode";

export const dynamic = "force-dynamic";

function isAllowedOrigin(origin: string | null): boolean {
  if (!origin) return false;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    return (
      host === "compazplay.com" ||
      host.endsWith(".compazplay.com") ||
      host === "localhost" ||
      host === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

function withCorsHeaders(req: NextRequest, res: NextResponse): NextResponse {
  const origin = req.headers.get("origin");
  if (isAllowedOrigin(origin) && origin) {
    res.headers.set("Access-Control-Allow-Origin", origin);
    res.headers.set("Access-Control-Allow-Credentials", "true");
    res.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.headers.set("Access-Control-Allow-Headers", "Content-Type");
    res.headers.set("Vary", "Origin");
  }
  return res;
}

export async function OPTIONS(req: NextRequest) {
  return withCorsHeaders(req, new NextResponse(null, { status: 204 }));
}

export async function GET(req: NextRequest) {
  const realmKey = req.nextUrl.searchParams.get("realm")?.trim() || null;

  if (!isSupabaseConfigured()) {
    return withCorsHeaders(
      req,
      NextResponse.json({
        ok: true,
        realmKey,
        accessible: true,
        noticeBanner: null,
        hiddenUnitKeys: [],
        units: [],
      }),
    );
  }

  const cookieStore = await cookies();
  const simulateUser = isUserTestModeCookie(
    cookieStore.get(VIEW_MODE_COOKIE_NAME)?.value,
  );

  const supabase = await createClient();
  const manifest = await loadEffectiveRealmManifest(supabase, realmKey, simulateUser);

  if (!manifest) {
    return withCorsHeaders(
      req,
      NextResponse.json({
        ok: true,
        realmKey,
        accessible: true,
        noticeBanner: null,
        hiddenUnitKeys: [],
        units: [],
      }),
    );
  }

  const realmCfg = realmKey
    ? manifest.realms.find((r) => r.realm_key === realmKey) ?? null
    : null;
  const accessible =
    realmCfg === null
      ? true
      : realmCfg.effective_accessible ??
        (realmCfg.status === "open" || realmCfg.status === "beta");
  const hiddenUnitKeys = manifest.units
    .filter((u) => (realmKey ? u.realm_key === realmKey : true))
    .filter((u) => !(u.effective_visible ?? u.is_visible))
    .map((u) => u.unit_key);

  return withCorsHeaders(
    req,
    NextResponse.json({
      ok: true,
      realmKey,
      isAdmin: manifest.is_admin,
      accessible,
      status: realmCfg?.status ?? "open",
      noticeBanner: realmCfg?.notice_banner ?? null,
      hiddenUnitKeys,
      units: manifest.units,
    }),
  );
}

import { NextResponse, type NextRequest } from "next/server";
import { loadPublishedRealmContents } from "@/lib/cms/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CACHE_CONTROL_HEADER = "public, s-maxage=30, stale-while-revalidate=60";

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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ realmKey: string }> },
) {
  const { realmKey: rawRealmKey } = await context.params;
  const realmKey = rawRealmKey?.trim() ?? "";

  if (!realmKey || !isSupabaseConfigured()) {
    const res = NextResponse.json({
      ok: true,
      realmKey,
      items: [],
      migrationReady: false,
    });
    res.headers.set("Cache-Control", CACHE_CONTROL_HEADER);
    return withCorsHeaders(req, res);
  }

  try {
    const supabase = await createClient();
    const result = await loadPublishedRealmContents(supabase, realmKey);
    const res = NextResponse.json({
      ok: true,
      realmKey: result.realmKey,
      items: result.items,
      migrationReady: result.migrationReady,
    });
    res.headers.set("Cache-Control", CACHE_CONTROL_HEADER);
    return withCorsHeaders(req, res);
  } catch {
    const res = NextResponse.json({
      ok: true,
      realmKey,
      items: [],
      migrationReady: false,
    });
    res.headers.set("Cache-Control", CACHE_CONTROL_HEADER);
    return withCorsHeaders(req, res);
  }
}

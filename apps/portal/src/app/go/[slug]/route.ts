import { NextResponse } from "next/server";
import { checkPortalApproval } from "@/lib/approval-guard";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  BUILTIN_SSO_SITES,
  DRAFT_PORTAL_SITES,
  normalizePortalSiteUrl,
} from "@/lib/portal-types";
import { isSafeExternalUrl } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  const { slug } = await context.params;
  const { origin } = new URL(request.url);

  // Supabase 미연결 초안 모드: 활성 초안 사이트로 안전하게 이동
  if (!isSupabaseConfigured()) {
    const draftSite = DRAFT_PORTAL_SITES.find((s) => s.slug === slug && s.is_active);
    if (!draftSite || !isSafeExternalUrl(draftSite.url)) {
      return NextResponse.redirect(`${origin}/?error=site_not_found`);
    }
    return NextResponse.redirect(draftSite.url, { status: 302 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", `/go/${slug}`);
    return NextResponse.redirect(loginUrl);
  }

  const approval = await checkPortalApproval(supabase);
  if (approval.approvalRequired && !approval.isApproved) {
    return NextResponse.redirect(new URL("/pending-approval", origin));
  }

  // RLS가 활성화된 portal_sites 조회 (권한 없는 사이트는 조회되지 않음)
  const { data: site, error } = await supabase
    .from("portal_sites")
    .select("id, url, is_active")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  const targetUrl = site ? normalizePortalSiteUrl(site.url) : null;

  if (error || !site || !targetUrl || !isSafeExternalUrl(targetUrl)) {
    const builtinSite = BUILTIN_SSO_SITES.find(
      (item) => item.slug.toLowerCase() === slug.toLowerCase() && item.is_active
    );
    if (builtinSite && isSafeExternalUrl(builtinSite.url)) {
      return NextResponse.redirect(builtinSite.url, { status: 302 });
    }
    return NextResponse.redirect(`${origin}/?error=site_unavailable`);
  }

  if (user) {
    await supabase.from("portal_access_logs").insert({
      user_id: user.id,
      site_id: site.id,
    });
  }

  return NextResponse.redirect(targetUrl, { status: 302 });
}

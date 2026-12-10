import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PortalDashboard } from "@/components/portal-dashboard";
import {
  buildExplorerPreviewData,
  type PortalCertification,
} from "@/lib/explorer-world";
import {
  DRAFT_PORTAL_SITES,
  mergePortalSites,
  type PortalSite,
} from "@/lib/portal-types";
import { loadEffectiveRealmManifest } from "@/lib/realm-control-server";
import { loadStudentExplorerData } from "@/lib/roadmap-server";
import type { StudentRoadmapBundle } from "@/lib/roadmap-types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { createClient } from "@/lib/supabase/server";
import { isUserTestModeCookie, VIEW_MODE_COOKIE_NAME } from "@/lib/view-mode";

export const dynamic = "force-dynamic";

interface HomePageProps {
  searchParams?: Promise<{ view?: string | string[] }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const configured = isSupabaseConfigured();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawView = Array.isArray(resolvedSearchParams?.view)
    ? resolvedSearchParams.view[0]
    : resolvedSearchParams?.view;
  const initialMapView: "atlas2d" | "starsea" | undefined =
    rawView === "atlas2d" || rawView === "starsea" ? rawView : undefined;

  const cookieStore = await cookies();
  const isUserTestMode = isUserTestModeCookie(
    cookieStore.get(VIEW_MODE_COOKIE_NAME)?.value
  );

  if (!configured) {
    const preview = buildExplorerPreviewData();
    return (
      <PortalDashboard
        sites={DRAFT_PORTAL_SITES}
        initialBundles={preview.bundles}
        initialCertifications={preview.certifications}
        userEmail="preview@compazplay.com"
        isAdmin={!isUserTestMode}
        isTeacher={!isUserTestMode}
        userTestMode={isUserTestMode}
        supabaseConfigured={false}
        initialMapView={initialMapView}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  await enforcePortalApproval(supabase);

  const [{ data: sitesData }, { data: adminFlag }, { data: teacherFlag }] = await Promise.all([
    supabase
      .from("portal_sites")
      .select(
        "id, slug, title, description, url, category, badge, visibility, auth_mode, sort_order, is_active, created_at, updated_at"
      )
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase.rpc("is_admin"),
    supabase.rpc("is_teacher"),
  ]);

  const canStaff = Boolean(adminFlag) || Boolean(teacherFlag);
  const userTestMode = canStaff && isUserTestMode;

  const [explorerData, realmManifest] = await Promise.all([
    loadStudentExplorerData(supabase, user.id),
    loadEffectiveRealmManifest(supabase, null, userTestMode),
  ]);
  const bundles: StudentRoadmapBundle[] = explorerData.bundles;
  const certifications: PortalCertification[] = explorerData.certifications;

  const sites = mergePortalSites((sitesData ?? []) as PortalSite[]);

  return (
    <PortalDashboard
      sites={sites}
      initialBundles={bundles}
      initialCertifications={certifications}
      realmManifest={realmManifest}
      userEmail={user.email ?? "explorer"}
      isAdmin={userTestMode ? false : Boolean(adminFlag)}
      isTeacher={userTestMode ? false : Boolean(teacherFlag)}
      userTestMode={userTestMode}
      supabaseConfigured={true}
      initialMapView={initialMapView}
    />
  );
}

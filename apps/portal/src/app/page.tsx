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
import { loadStudentExplorerData } from "@/lib/roadmap-server";
import type { StudentRoadmapBundle } from "@/lib/roadmap-types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    const preview = buildExplorerPreviewData();
    return (
      <PortalDashboard
        sites={DRAFT_PORTAL_SITES}
        initialBundles={preview.bundles}
        initialCertifications={preview.certifications}
        userEmail="preview@compazplay.com"
        isAdmin={true}
        isTeacher={true}
        supabaseConfigured={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

  let bundles: StudentRoadmapBundle[] = [];
  let certifications: PortalCertification[] = [];

  if (user) {
    const explorerData = await loadStudentExplorerData(supabase, user.id);
    bundles = explorerData.bundles;
    certifications = explorerData.certifications;
  }

  const sites = mergePortalSites((sitesData ?? []) as PortalSite[]);

  return (
    <PortalDashboard
      sites={sites}
      initialBundles={bundles}
      initialCertifications={certifications}
      userEmail={user?.email ?? "guest"}
      isAdmin={Boolean(adminFlag)}
      isTeacher={Boolean(teacherFlag)}
      supabaseConfigured={true}
    />
  );
}

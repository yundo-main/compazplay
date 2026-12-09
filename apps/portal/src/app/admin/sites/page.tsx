import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/admin-console";
import {
  DRAFT_PORTAL_SITES,
  normalizePortalSiteUrl,
  type PortalAccessLog,
  type PortalSite,
} from "@/lib/portal-types";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminSitesPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <AdminConsole
        initialSites={DRAFT_PORTAL_SITES}
        initialLogs={[]}
        supabaseConfigured={false}
        embeddedInShell
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/admin/sites");
  }
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    redirect("/admin");
  }

  const [{ data: sitesData }, { data: logsData }] = await Promise.all([
    supabase
      .from("portal_sites")
      .select(
        "id, slug, title, description, url, category, badge, visibility, auth_mode, sort_order, is_active, created_at, updated_at"
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false }),
    supabase
      .from("portal_access_logs")
      .select("id, user_id, site_id, accessed_at, portal_sites(title, slug)")
      .order("accessed_at", { ascending: false })
      .limit(30),
  ]);

  const normalizedLogs: PortalAccessLog[] = (logsData ?? []).map((row) => {
    const joined = Array.isArray(row.portal_sites)
      ? row.portal_sites[0] ?? null
      : row.portal_sites ?? null;
    return {
      id: row.id,
      user_id: row.user_id,
      site_id: row.site_id,
      accessed_at: row.accessed_at,
      portal_sites: joined,
    };
  });

  const normalizedSites: PortalSite[] = ((sitesData ?? []) as PortalSite[]).map((site) => ({
    ...site,
    url: normalizePortalSiteUrl(site.url),
  }));

  return (
    <AdminConsole
      initialSites={normalizedSites}
      initialLogs={normalizedLogs}
      supabaseConfigured={true}
      embeddedInShell
    />
  );
}

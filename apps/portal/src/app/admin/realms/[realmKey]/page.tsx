import { notFound, redirect } from "next/navigation";
import { AdminRealmDetailConsole } from "@/components/admin-realm-detail-console";
import { getControlledRealmMeta } from "@/lib/realm-control";
import { loadAdminRealmDetail } from "@/lib/realm-control-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminRealmDetailPage({
  params,
}: {
  params: Promise<{ realmKey: string }>;
}) {
  const { realmKey } = await params;
  const meta = getControlledRealmMeta(realmKey);
  if (!meta) {
    notFound();
  }

  if (!isSupabaseConfigured()) {
    return (
      <AdminRealmDetailConsole
        meta={meta}
        initialConfig={null}
        initialClassAccess={[]}
        initialUnits={[]}
        initialUnitClassRules={[]}
        classes={[]}
        migrationReady={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=/admin/realms/${realmKey}`);
  }
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    redirect("/admin");
  }

  const data = await loadAdminRealmDetail(supabase, realmKey);

  return (
    <AdminRealmDetailConsole
      meta={meta}
      initialConfig={data.config}
      initialClassAccess={data.classAccess}
      initialUnits={data.units}
      initialUnitClassRules={data.unitClassRules}
      classes={data.classes}
      migrationReady={data.migrationReady}
    />
  );
}

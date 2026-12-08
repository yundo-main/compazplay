import { redirect } from "next/navigation";
import { AdminRealmsConsole } from "@/components/admin-realms-console";
import { loadAdminRealmsOverview } from "@/lib/realm-control-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminRealmsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <AdminRealmsConsole
        initialConfigs={[]}
        initialClassAccess={[]}
        unitCounts={{}}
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
    redirect("/login?next=/admin/realms");
  }
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (!isAdmin) {
    redirect("/admin");
  }

  const data = await loadAdminRealmsOverview(supabase);

  return (
    <AdminRealmsConsole
      initialConfigs={data.configs}
      initialClassAccess={data.classAccess}
      unitCounts={data.unitCounts}
      classes={data.classes}
      migrationReady={data.migrationReady}
    />
  );
}

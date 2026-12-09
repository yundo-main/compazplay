import { redirect } from "next/navigation";
import { AdminContentStudio } from "@/components/cms/admin-content-studio";
import { getAdminSessionContext } from "@/lib/admin/session";
import { loadAdminCmsOverview } from "@/lib/cms/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminContentPage({
  searchParams,
}: {
  searchParams: Promise<{ realm?: string }>;
}) {
  const params = await searchParams;
  const initialRealmKey = params.realm?.trim() || undefined;
  const { user, isAdmin, supabaseConfigured } = await getAdminSessionContext();

  if (!supabaseConfigured) {
    return (
      <AdminContentStudio
        initialItems={[]}
        migrationReady={false}
        initialRealmKey={initialRealmKey}
      />
    );
  }

  if (!user) {
    redirect("/login?next=/admin/content");
  }

  if (!isAdmin) {
    redirect("/admin");
  }

  const supabase = await createClient();
  const overview = await loadAdminCmsOverview(supabase);

  return (
    <AdminContentStudio
      initialItems={overview.items}
      migrationReady={overview.migrationReady}
      initialRealmKey={initialRealmKey}
    />
  );
}

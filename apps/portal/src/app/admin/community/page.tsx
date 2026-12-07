import { AdminCommunityConsole } from "@/components/admin-community-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminCommunityPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <AdminCommunityConsole isAdmin={true} supabaseConfigured={false} />;
  }

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <AdminCommunityConsole isAdmin={Boolean(isAdmin)} supabaseConfigured={true} />
  );
}

import { AdminUsersConsole } from "@/components/admin-users-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <AdminUsersConsole isAdmin={true} supabaseConfigured={false} />;
  }

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <AdminUsersConsole isAdmin={Boolean(isAdmin)} supabaseConfigured={true} />
  );
}

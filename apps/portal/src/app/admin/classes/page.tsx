import { AdminClassesConsole } from "@/components/admin-classes-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminClassesPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <AdminClassesConsole isAdmin={true} supabaseConfigured={false} />;
  }

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <AdminClassesConsole isAdmin={Boolean(isAdmin)} supabaseConfigured={true} />
  );
}

import { AdminPing9Console } from "@/components/admin-ping9-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPing9Page() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <AdminPing9Console isAdmin={true} supabaseConfigured={false} />;
  }

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <AdminPing9Console isAdmin={Boolean(isAdmin)} supabaseConfigured={true} />
  );
}

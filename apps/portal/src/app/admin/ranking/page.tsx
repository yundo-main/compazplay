import { AdminRankingConsole } from "@/components/admin-ranking-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminRankingPage() {
  const configured = isSupabaseConfigured();
  if (!configured) {
    return <AdminRankingConsole isAdmin={true} supabaseConfigured={false} />;
  }

  const supabase = await createClient();
  const { data: isAdmin } = await supabase.rpc("is_admin");

  return (
    <AdminRankingConsole isAdmin={Boolean(isAdmin)} supabaseConfigured={true} />
  );
}

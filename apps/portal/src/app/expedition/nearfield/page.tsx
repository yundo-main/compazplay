import { redirect } from "next/navigation";
import { NearfieldExpeditionClient } from "@/components/nearfield-expedition-client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function NearfieldExpeditionPage() {
  if (!isSupabaseConfigured()) {
    return <NearfieldExpeditionClient userEmail="explorer@compazplay.com" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fexpedition%2Fnearfield");
  }

  return (
    <NearfieldExpeditionClient
      userEmail={user.email ?? "explorer@compazplay.com"}
    />
  );
}

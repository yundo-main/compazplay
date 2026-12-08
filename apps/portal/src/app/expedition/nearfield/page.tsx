import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NearfieldExpeditionClient } from "@/components/nearfield-expedition-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { loadEffectiveRealmManifest } from "@/lib/realm-control-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isUserTestModeCookie, VIEW_MODE_COOKIE_NAME } from "@/lib/view-mode";

export const dynamic = "force-dynamic";

export default async function NearfieldExpeditionPage() {
  if (!isSupabaseConfigured()) {
    return <NearfieldExpeditionClient userEmail="explorer@compazplay.com" />;
  }

  const cookieStore = await cookies();
  const isUserTestMode = isUserTestModeCookie(
    cookieStore.get(VIEW_MODE_COOKIE_NAME)?.value,
  );

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fexpedition%2Fnearfield");
  }

  await enforcePortalApproval(supabase);
  const manifest = await loadEffectiveRealmManifest(supabase, "nearfield", isUserTestMode);

  return (
    <NearfieldExpeditionClient
      userEmail={user.email ?? "explorer@compazplay.com"}
      manifest={manifest}
    />
  );
}

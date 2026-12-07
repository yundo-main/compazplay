import { redirect } from "next/navigation";
import { PendingApprovalClient } from "@/components/pending-approval-client";
import { checkPortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PendingApprovalPage() {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const status = await checkPortalApproval(supabase);
  if (!status.approvalRequired || status.isApproved) {
    redirect("/");
  }

  return (
    <PendingApprovalClient
      userEmail={user.email ?? ""}
      initialStatus={status.requestStatus}
    />
  );
}

import { redirect } from "next/navigation";
import type { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface PortalApprovalStatus {
  approvalRequired: boolean;
  isApproved: boolean;
  requestStatus: string | null;
}

/**
 * Checks whether global signup approval is required and whether the current user is approved.
 * Fails open if the RPC is unavailable so existing flows never break during migration rollout.
 */
export async function checkPortalApproval(
  supabase: ServerSupabaseClient
): Promise<PortalApprovalStatus> {
  try {
    const { data, error } = await supabase.rpc("my_portal_access_status");
    if (error || !Array.isArray(data) || data.length === 0) {
      return {
        approvalRequired: false,
        isApproved: true,
        requestStatus: null,
      };
    }

    const row = data[0] as {
      approval_required?: boolean | null;
      is_approved?: boolean | null;
      request_status?: string | null;
    };

    return {
      approvalRequired: Boolean(row.approval_required),
      isApproved: Boolean(row.is_approved),
      requestStatus: row.request_status ?? null,
    };
  } catch {
    return {
      approvalRequired: false,
      isApproved: true,
      requestStatus: null,
    };
  }
}

/**
 * Redirects unapproved users to /pending-approval when global signup approval is enabled.
 */
export async function enforcePortalApproval(
  supabase: ServerSupabaseClient
): Promise<void> {
  const status = await checkPortalApproval(supabase);
  if (status.approvalRequired && !status.isApproved) {
    redirect("/pending-approval");
  }
}

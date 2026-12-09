import type { createClient } from "@/lib/supabase/server";

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export interface PortalApprovalStatus {
  approvalRequired: boolean;
  isApproved: boolean;
  requestStatus: string | null;
}

/**
 * Unconditional auto-approval policy (018_auto_approve_on_signup_additive.sql):
 * All signed-up users are automatically approved on signup without pending gates.
 */
export async function checkPortalApproval(
  _supabase?: ServerSupabaseClient
): Promise<PortalApprovalStatus> {
  void _supabase;
  return {
    approvalRequired: false,
    isApproved: true,
    requestStatus: "approved",
  };
}

/**
 * No-op guard kept for call-site compatibility under unconditional auto-approval.
 */
export async function enforcePortalApproval(
  _supabase?: ServerSupabaseClient
): Promise<void> {
  void _supabase;
}

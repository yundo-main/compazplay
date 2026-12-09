import { redirect } from "next/navigation";
import { AdminAuditConsole } from "@/components/admin/admin-audit-console";
import { loadAdminAuditLogs } from "@/lib/admin/audit";
import { loadAdminRoles } from "@/lib/admin/rbac";
import { getAdminSessionContext } from "@/lib/admin/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const { user, isAdmin, supabaseConfigured } = await getAdminSessionContext();

  if (!supabaseConfigured) {
    return (
      <AdminAuditConsole
        initialLogs={[]}
        initialRoles={[]}
        auditMigrationReady={false}
        rbacMigrationReady={false}
        supabaseConfigured={false}
      />
    );
  }

  if (!user) {
    redirect("/login?next=/admin/audit");
  }

  if (!isAdmin) {
    redirect("/admin");
  }

  const supabase = await createClient();
  const [auditResult, rolesResult] = await Promise.all([
    loadAdminAuditLogs(supabase, { limit: 100 }),
    loadAdminRoles(supabase),
  ]);

  return (
    <AdminAuditConsole
      initialLogs={auditResult.logs}
      initialRoles={rolesResult.roles}
      auditMigrationReady={auditResult.migrationReady}
      rbacMigrationReady={rolesResult.migrationReady}
      supabaseConfigured={true}
    />
  );
}

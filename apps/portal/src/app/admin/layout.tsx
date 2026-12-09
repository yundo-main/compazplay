import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { getAdminSessionContext } from "@/lib/admin/session";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isAdmin, isTeacher, supabaseConfigured } = await getAdminSessionContext();

  if (!supabaseConfigured) {
    return (
      <AdminShell isAdmin={true} isTeacher={true} userEmail="draft@compazplay.com">
        {children}
      </AdminShell>
    );
  }

  if (!user) {
    redirect("/login?next=/admin");
  }

  if (!isAdmin && !isTeacher) {
    redirect("/");
  }

  return (
    <AdminShell
      isAdmin={isAdmin}
      isTeacher={isTeacher}
      userEmail={user.email ?? ""}
    >
      {children}
    </AdminShell>
  );
}

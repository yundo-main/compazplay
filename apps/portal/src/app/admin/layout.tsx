import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin-shell";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <AdminShell isAdmin={true} isTeacher={true} userEmail="draft@compazplay.com">
        {children}
      </AdminShell>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin");
  }

  const [{ data: isAdmin }, { data: isTeacher }] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("is_teacher"),
  ]);

  if (!isAdmin && !isTeacher) {
    redirect("/");
  }

  return (
    <AdminShell
      isAdmin={Boolean(isAdmin)}
      isTeacher={Boolean(isTeacher)}
      userEmail={user.email ?? ""}
    >
      {children}
    </AdminShell>
  );
}

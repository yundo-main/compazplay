import { redirect } from "next/navigation";
import { AdminTraineesConsole } from "@/components/admin-trainees-console";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  buildDraftMonitoringData,
  buildTraineeMonitoringRows,
  type RawAccessLogRow,
  type RawAssignmentRow,
  type RawAttemptRow,
  type RawClassMemberRow,
  type RawClassRow,
  type RawProgressRow,
  type RawTraineeUser,
} from "@/lib/trainee-monitoring";

export const dynamic = "force-dynamic";

export default async function AdminTraineesPage() {
  if (!isSupabaseConfigured()) {
    const draft = buildDraftMonitoringData();
    return (
      <AdminTraineesConsole
        initialRows={draft.rows}
        classes={draft.classes}
        isAdmin={true}
        supabaseConfigured={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/admin/trainees");
  }

  const [{ data: isTeacher }, { data: isAdmin }] = await Promise.all([
    supabase.rpc("is_teacher"),
    supabase.rpc("is_admin"),
  ]);

  if (!isTeacher && !isAdmin) {
    redirect("/");
  }

  const [
    adminUsersRes,
    classesRes,
    classMembersRes,
    assignmentsRes,
    progressRes,
    attemptsRes,
    accessLogsRes,
  ] = await Promise.all([
    isAdmin ? supabase.rpc("admin_users") : Promise.resolve({ data: null }),
    supabase
      .from("classes")
      .select("id, name, join_code")
      .order("created_at", { ascending: false }),
    supabase.from("class_members").select("class_id, user_id, display_name"),
    supabase.from("assignments").select("id, class_id, lesson_id, due_at"),
    supabase
      .from("progress")
      .select("user_id, lesson_id, passed_at")
      .order("passed_at", { ascending: false })
      .limit(5000),
    supabase
      .from("attempts")
      .select("user_id, lesson_id, ok, failed_checks, created_at")
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase
      .from("portal_access_logs")
      .select("user_id, accessed_at")
      .order("accessed_at", { ascending: false })
      .limit(1000),
  ]);

  const rawUsers: RawTraineeUser[] = Array.isArray(adminUsersRes.data)
    ? (
        adminUsersRes.data as Array<{
          user_id: string;
          display_name?: string | null;
          email?: string | null;
          role?: string | null;
        }>
      )
        .filter((u) => Boolean(u.user_id))
        .map((u) => ({
          user_id: u.user_id,
          display_name: u.display_name || u.email?.split("@")[0] || u.user_id.slice(0, 8),
          email: u.email ?? "",
          role: u.role ?? "student",
        }))
    : [];

  const classes = (classesRes.data ?? []) as RawClassRow[];
  const classMembers = (classMembersRes.data ?? []) as RawClassMemberRow[];
  const assignments = (assignmentsRes.data ?? []) as RawAssignmentRow[];
  const progress = (progressRes.data ?? []) as RawProgressRow[];
  const attempts = (attemptsRes.data ?? []) as RawAttemptRow[];
  const accessLogs = (accessLogsRes.data ?? []) as RawAccessLogRow[];

  const rows = buildTraineeMonitoringRows({
    users: rawUsers,
    classes,
    classMembers,
    assignments,
    progress,
    attempts,
    accessLogs,
  });

  return (
    <AdminTraineesConsole
      initialRows={rows}
      classes={classes}
      isAdmin={Boolean(isAdmin)}
      supabaseConfigured={true}
    />
  );
}

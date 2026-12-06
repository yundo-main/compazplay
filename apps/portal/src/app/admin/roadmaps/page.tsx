import { redirect } from "next/navigation";
import { AdminRoadmapsConsole } from "@/components/admin-roadmaps-console";
import type { PortalCertification } from "@/lib/explorer-world";
import { DRAFT_PORTAL_SITES } from "@/lib/portal-types";
import {
  DRAFT_ROADMAP,
  DRAFT_ROADMAP_STEPS,
  type AdminClassOption,
  type AdminStudentRoadmapRow,
  type AdminUserOption,
  type PortalRoadmap,
  type PortalRoadmapStep,
  type PortalStudentRoadmap,
  type PortalStudentStepProgress,
} from "@/lib/roadmap-types";
import { calculateRoadmapStats, mergeRoadmapSteps } from "@/lib/roadmap-utils";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface SiteOption {
  id: string;
  slug: string;
  title: string;
}

export default async function AdminRoadmapsPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    const draftSteps = mergeRoadmapSteps(
      DRAFT_ROADMAP_STEPS,
      [
        {
          id: "draft-progress-2",
          student_roadmap_id: "draft-assignment-1",
          user_id: "draft-user-1",
          step_id: "draft-step-2",
          custom_title: null,
          custom_description: null,
          custom_url: null,
          custom_order: null,
          status: "in_progress",
          due_date: "2026-12-10",
          student_note: "서브넷 마스크 계산 연습 중입니다.",
          mentor_feedback: "CIDR 표기법까지 함께 복습해 보세요.",
          completed_at: null,
        },
      ],
      new Set(["n1-first-ping"])
    );

    const draftRow: AdminStudentRoadmapRow = {
      assignment: {
        id: "draft-assignment-1",
        user_id: "draft-user-1",
        roadmap_id: DRAFT_ROADMAP.id,
        class_id: "draft-class-1",
        status: "active",
        target_date: "2026-12-31",
        mentor_summary: "네트워크 기초 이해도가 좋아 실습 중심으로 진도를 진행하고 있습니다.",
      },
      roadmap: DRAFT_ROADMAP,
      studentName: "김수강 (초안)",
      studentEmail: "student@compazplay.com",
      className: "네트워크 입문 1기",
      steps: draftSteps,
      stats: calculateRoadmapStats(draftSteps),
    };

    return (
      <AdminRoadmapsConsole
        initialRoadmaps={[DRAFT_ROADMAP]}
        initialSteps={DRAFT_ROADMAP_STEPS}
        initialStudentRows={[draftRow]}
        initialCertifications={[]}
        sites={DRAFT_PORTAL_SITES.map((s) => ({ id: s.id, slug: s.slug, title: s.title }))}
        classes={[{ id: "draft-class-1", name: "네트워크 입문 1기", join_code: "NET101" }]}
        users={[
          {
            user_id: "draft-user-1",
            display_name: "김수강 (초안)",
            email: "student@compazplay.com",
            role: "student",
          },
        ]}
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
    redirect("/login?next=/admin/roadmaps");
  }

  const [{ data: isTeacher }, { data: isAdmin }] = await Promise.all([
    supabase.rpc("is_teacher"),
    supabase.rpc("is_admin"),
  ]);

  if (!isTeacher) {
    redirect("/");
  }

  const [
    { data: roadmapsData },
    { data: stepsData },
    { data: sitesData },
    { data: assignmentsData },
    { data: progressData },
    { data: classesData },
    { data: classMembersData },
    adminUsersRes,
    certificationsRes,
  ] = await Promise.all([
    supabase
      .from("portal_roadmaps")
      .select("id, slug, title, description, level, is_active, created_by, created_at, updated_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("portal_roadmap_steps")
      .select(
        "id, roadmap_id, step_order, title, description, site_id, external_url, linked_lesson_id, estimated_hours, portal_sites(slug, title)"
      )
      .order("step_order", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("portal_sites")
      .select("id, slug, title")
      .order("sort_order", { ascending: true }),
    supabase
      .from("portal_student_roadmaps")
      .select(
        "id, user_id, roadmap_id, class_id, assigned_by, status, target_date, mentor_summary, created_at, updated_at"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("portal_student_step_progress")
      .select(
        "id, student_roadmap_id, user_id, step_id, custom_title, custom_description, custom_url, custom_order, status, due_date, student_note, mentor_feedback, completed_at, updated_at"
      ),
    supabase
      .from("classes")
      .select("id, name, join_code")
      .order("created_at", { ascending: false }),
    supabase.from("class_members").select("class_id, user_id, display_name"),
    isAdmin ? supabase.rpc("admin_users") : Promise.resolve({ data: null }),
    supabase
      .from("portal_certifications")
      .select(
        "id, user_id, roadmap_id, realm_key, cert_tier, title, serial_code, capstone_title, capstone_url, evaluator_name, evaluation_venue, mentor_comment, issued_at"
      )
      .order("issued_at", { ascending: false }),
  ]);

  const certifications: PortalCertification[] = certificationsRes.error
    ? []
    : ((certificationsRes.data ?? []) as PortalCertification[]);

  const roadmaps = (roadmapsData ?? []) as PortalRoadmap[];
  const roadmapById = new Map<string, PortalRoadmap>(roadmaps.map((r) => [r.id, r]));

  const steps: PortalRoadmapStep[] = (stepsData ?? []).map((row) => {
    const joined = Array.isArray(row.portal_sites)
      ? row.portal_sites[0] ?? null
      : row.portal_sites ?? null;
    return {
      id: row.id,
      roadmap_id: row.roadmap_id,
      step_order: row.step_order,
      title: row.title,
      description: row.description,
      site_id: row.site_id,
      site_slug: joined?.slug ?? null,
      site_title: joined?.title ?? null,
      external_url: row.external_url,
      linked_lesson_id: row.linked_lesson_id,
      estimated_hours: row.estimated_hours !== null ? Number(row.estimated_hours) : null,
    };
  });

  const stepsByRoadmap = new Map<string, PortalRoadmapStep[]>();
  for (const step of steps) {
    const list = stepsByRoadmap.get(step.roadmap_id) ?? [];
    list.push(step);
    stepsByRoadmap.set(step.roadmap_id, list);
  }

  const sites = (sitesData ?? []) as SiteOption[];
  const classes = (classesData ?? []) as AdminClassOption[];
  const classNameById = new Map<string, string>(classes.map((c) => [c.id, c.name]));

  const userMap = new Map<string, AdminUserOption>();
  const adminUsersRaw = Array.isArray(adminUsersRes.data)
    ? (adminUsersRes.data as Array<{
        user_id: string;
        display_name?: string | null;
        email?: string | null;
        role?: string | null;
      }>)
    : [];

  for (const row of adminUsersRaw) {
    if (!row.user_id) continue;
    userMap.set(row.user_id, {
      user_id: row.user_id,
      display_name: row.display_name || row.email?.split("@")[0] || row.user_id.slice(0, 8),
      email: row.email ?? "",
      role: row.role ?? "student",
    });
  }

  for (const member of classMembersData ?? []) {
    if (!member.user_id) continue;
    if (!userMap.has(member.user_id)) {
      userMap.set(member.user_id, {
        user_id: member.user_id,
        display_name: member.display_name || `교육생 (${member.user_id.slice(0, 8)})`,
        email: "",
        role: "student",
      });
    } else if (member.display_name) {
      const existing = userMap.get(member.user_id)!;
      if (!existing.display_name || existing.display_name === existing.user_id.slice(0, 8)) {
        existing.display_name = member.display_name;
      }
    }
  }

  const users = Array.from(userMap.values()).sort((a, b) =>
    a.display_name.localeCompare(b.display_name, "ko")
  );

  const assignments = (assignmentsData ?? []) as PortalStudentRoadmap[];
  const allProgress = (progressData ?? []) as PortalStudentStepProgress[];
  const progressByAssignment = new Map<string, PortalStudentStepProgress[]>();
  for (const row of allProgress) {
    const list = progressByAssignment.get(row.student_roadmap_id) ?? [];
    list.push(row);
    progressByAssignment.set(row.student_roadmap_id, list);
  }

  // 기존 Ping9 Edu 실습 통과(public.progress) 읽기 전용 연동
  const assignedUserIds = Array.from(new Set(assignments.map((a) => a.user_id)));
  const passedByUser = new Map<string, Set<string>>();
  if (assignedUserIds.length > 0) {
    const { data: ping9Progress } = await supabase
      .from("progress")
      .select("user_id, lesson_id")
      .in("user_id", assignedUserIds);

    for (const row of ping9Progress ?? []) {
      if (!row.user_id || !row.lesson_id) continue;
      const set = passedByUser.get(row.user_id) ?? new Set<string>();
      set.add(row.lesson_id);
      passedByUser.set(row.user_id, set);
    }
  }

  const studentRows: AdminStudentRoadmapRow[] = [];
  for (const assignment of assignments) {
    const roadmap = roadmapById.get(assignment.roadmap_id);
    if (!roadmap) continue;

    const templateSteps = stepsByRoadmap.get(roadmap.id) ?? [];
    const stepProgress = progressByAssignment.get(assignment.id) ?? [];
    const passedLessons = passedByUser.get(assignment.user_id) ?? new Set<string>();
    const mergedSteps = mergeRoadmapSteps(templateSteps, stepProgress, passedLessons);
    const stats = calculateRoadmapStats(mergedSteps);
    const userInfo = userMap.get(assignment.user_id);

    studentRows.push({
      assignment,
      roadmap,
      studentName: userInfo?.display_name ?? `교육생 (${assignment.user_id.slice(0, 8)})`,
      studentEmail: userInfo?.email ?? "",
      className: assignment.class_id ? classNameById.get(assignment.class_id) ?? null : null,
      steps: mergedSteps,
      stats,
    });
  }

  return (
    <AdminRoadmapsConsole
      initialRoadmaps={roadmaps}
      initialSteps={steps}
      initialStudentRows={studentRows}
      initialCertifications={certifications}
      sites={sites}
      classes={classes}
      users={users}
      isAdmin={Boolean(isAdmin)}
      supabaseConfigured={true}
    />
  );
}

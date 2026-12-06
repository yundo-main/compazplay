import type { SupabaseClient } from "@supabase/supabase-js";
import type { PortalCertification } from "@/lib/explorer-world";
import type {
  PortalRoadmap,
  PortalRoadmapStep,
  PortalStudentRoadmap,
  PortalStudentStepProgress,
  StudentRoadmapBundle,
} from "@/lib/roadmap-types";
import { calculateRoadmapStats, mergeRoadmapSteps } from "@/lib/roadmap-utils";

export interface StudentExplorerData {
  bundles: StudentRoadmapBundle[];
  certifications: PortalCertification[];
}

export async function loadStudentExplorerData(
  supabase: SupabaseClient,
  userId: string
): Promise<StudentExplorerData> {
  const [{ data: assignmentsData }, { data: passedData }, certificationsRes] =
    await Promise.all([
      supabase
        .from("portal_student_roadmaps")
        .select(
          "id, user_id, roadmap_id, class_id, assigned_by, status, target_date, mentor_summary, created_at, updated_at"
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
      supabase.from("progress").select("lesson_id").eq("user_id", userId),
      supabase
        .from("portal_certifications")
        .select(
          "id, user_id, roadmap_id, realm_key, cert_tier, title, serial_code, capstone_title, capstone_url, evaluator_name, evaluation_venue, mentor_comment, issued_at"
        )
        .eq("user_id", userId)
        .order("issued_at", { ascending: false }),
    ]);

  const certifications: PortalCertification[] = certificationsRes.error
    ? []
    : ((certificationsRes.data ?? []) as PortalCertification[]);

  const assignments = (assignmentsData ?? []) as PortalStudentRoadmap[];
  if (assignments.length === 0) {
    return { bundles: [], certifications };
  }

  const passedLessonIds = new Set<string>(
    (passedData ?? []).map((row) => String(row.lesson_id))
  );
  const roadmapIds = [...new Set(assignments.map((a) => a.roadmap_id))];
  const assignmentIds = assignments.map((a) => a.id);

  const [{ data: roadmapsData }, { data: stepsData }, { data: progressData }] =
    await Promise.all([
      supabase
        .from("portal_roadmaps")
        .select("id, slug, title, description, level, is_active, created_at, updated_at")
        .in("id", roadmapIds),
      supabase
        .from("portal_roadmap_steps")
        .select(
          "id, roadmap_id, step_order, title, description, site_id, external_url, linked_lesson_id, estimated_hours, portal_sites(slug, title)"
        )
        .in("roadmap_id", roadmapIds)
        .order("step_order", { ascending: true }),
      supabase
        .from("portal_student_step_progress")
        .select(
          "id, student_roadmap_id, user_id, step_id, custom_title, custom_description, custom_url, custom_order, status, due_date, student_note, mentor_feedback, completed_at, updated_at"
        )
        .in("student_roadmap_id", assignmentIds),
    ]);

  const roadmapMap = new Map<string, PortalRoadmap>();
  for (const r of (roadmapsData ?? []) as PortalRoadmap[]) {
    roadmapMap.set(r.id, r);
  }

  const stepsByRoadmap = new Map<string, PortalRoadmapStep[]>();
  for (const raw of stepsData ?? []) {
    const siteJoined = Array.isArray(raw.portal_sites)
      ? raw.portal_sites[0] ?? null
      : raw.portal_sites ?? null;
    const step: PortalRoadmapStep = {
      id: raw.id,
      roadmap_id: raw.roadmap_id,
      step_order: raw.step_order,
      title: raw.title,
      description: raw.description,
      site_id: raw.site_id,
      site_slug: siteJoined?.slug ?? null,
      site_title: siteJoined?.title ?? null,
      external_url: raw.external_url,
      linked_lesson_id: raw.linked_lesson_id,
      estimated_hours: raw.estimated_hours !== null ? Number(raw.estimated_hours) : null,
    };
    const list = stepsByRoadmap.get(step.roadmap_id) ?? [];
    list.push(step);
    stepsByRoadmap.set(step.roadmap_id, list);
  }

  const progressByAssignment = new Map<string, PortalStudentStepProgress[]>();
  for (const row of (progressData ?? []) as PortalStudentStepProgress[]) {
    const list = progressByAssignment.get(row.student_roadmap_id) ?? [];
    list.push(row);
    progressByAssignment.set(row.student_roadmap_id, list);
  }

  const bundles = assignments
    .map((assignment) => {
      const roadmap = roadmapMap.get(assignment.roadmap_id);
      if (!roadmap) return null;
      const merged = mergeRoadmapSteps(
        stepsByRoadmap.get(assignment.roadmap_id) ?? [],
        progressByAssignment.get(assignment.id) ?? [],
        passedLessonIds
      );
      return {
        assignment,
        roadmap,
        steps: merged,
        stats: calculateRoadmapStats(merged),
      };
    })
    .filter((item): item is StudentRoadmapBundle => item !== null);

  return { bundles, certifications };
}

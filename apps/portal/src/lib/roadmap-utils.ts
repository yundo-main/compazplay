import { z } from "zod";
import { isSafeExternalUrl } from "./validators.ts";
import type {
  MergedRoadmapStep,
  PortalRoadmapStep,
  PortalStudentStepProgress,
  RoadmapStats,
  StepStatus,
} from "./roadmap-types.ts";

const optionalSafeUrl = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((val) => val === "" || isSafeExternalUrl(val), {
    message: "https:// 또는 http:// 형식의 URL만 입력할 수 있습니다.",
  });

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .default("")
  .refine((val) => val === "" || /^\d{4}-\d{2}-\d{2}$/.test(val), {
    message: "날짜는 YYYY-MM-DD 형식이어야 합니다.",
  });

export const roadmapInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2, "Slug는 2자 이상이어야 합니다.")
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "영문 소문자, 숫자, 하이픈(-)만 사용할 수 있습니다."),
  title: z.string().trim().min(1, "로드맵 제목을 입력해 주세요.").max(120),
  description: z.string().trim().max(500).optional().default(""),
  level: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  is_active: z.boolean().default(true),
});

export const roadmapStepInputSchema = z.object({
  roadmap_id: z.string().uuid("유효한 로드맵 ID가 아닙니다."),
  step_order: z.coerce.number().int().min(0).max(9999).default(10),
  title: z.string().trim().min(1, "단계 제목을 입력해 주세요.").max(140),
  description: z.string().trim().max(600).optional().default(""),
  site_id: z.string().trim().optional().default(""),
  external_url: optionalSafeUrl,
  linked_lesson_id: z.string().trim().max(120).optional().default(""),
  estimated_hours: z
    .union([z.literal(""), z.coerce.number().min(0.5).max(500)])
    .optional()
    .default(""),
});

export const assignStudentRoadmapSchema = z.object({
  user_id: z.string().uuid("교육생을 선택해 주세요."),
  roadmap_id: z.string().uuid("로드맵을 선택해 주세요."),
  class_id: z.string().trim().optional().default(""),
  target_date: optionalDateString,
});

export const assignClassRoadmapSchema = z.object({
  class_id: z.string().uuid("클래스를 선택해 주세요."),
  roadmap_id: z.string().uuid("로드맵을 선택해 주세요."),
  target_date: optionalDateString,
});

export const studentStepUpdateSchema = z.object({
  student_roadmap_id: z.string().uuid(),
  step_id: z.string().uuid().optional(),
  progress_id: z.string().uuid().optional(),
  status: z.enum(["todo", "in_progress", "completed", "blocked"]),
  student_note: z.string().trim().max(1000).optional().default(""),
});

export const mentorStepUpdateSchema = z.object({
  student_roadmap_id: z.string().uuid(),
  user_id: z.string().uuid(),
  step_id: z.string().uuid().optional(),
  progress_id: z.string().uuid().optional(),
  status: z.enum(["todo", "in_progress", "completed", "blocked"]),
  due_date: optionalDateString,
  mentor_feedback: z.string().trim().max(1000).optional().default(""),
});

export const customStudentStepSchema = z.object({
  student_roadmap_id: z.string().uuid(),
  user_id: z.string().uuid(),
  custom_title: z.string().trim().min(1, "개별 단계 제목을 입력해 주세요.").max(140),
  custom_description: z.string().trim().max(600).optional().default(""),
  custom_url: optionalSafeUrl,
  custom_order: z.coerce.number().int().min(0).max(9999).default(900),
  due_date: optionalDateString,
});

export const studentRoadmapSummarySchema = z.object({
  student_roadmap_id: z.string().uuid(),
  status: z.enum(["active", "completed", "paused"]),
  target_date: optionalDateString,
  mentor_summary: z.string().trim().max(1000).optional().default(""),
});

export function isDateOverdue(dueDate: string | null | undefined, todayIso: string): boolean {
  if (!dueDate) return false;
  return dueDate < todayIso;
}

export function getTodayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function mergeRoadmapSteps(
  templateSteps: PortalRoadmapStep[],
  progressRows: PortalStudentStepProgress[],
  passedLessonIds: Set<string>,
  todayIso = getTodayIsoDate()
): MergedRoadmapStep[] {
  const progressByStepId = new Map<string, PortalStudentStepProgress>();
  const customRows: PortalStudentStepProgress[] = [];

  for (const row of progressRows) {
    if (row.step_id) {
      progressByStepId.set(row.step_id, row);
    } else if (row.custom_title) {
      customRows.push(row);
    }
  }

  const merged: MergedRoadmapStep[] = [];

  for (const step of templateSteps) {
    const progress = progressByStepId.get(step.id) ?? null;
    const ping9Passed = Boolean(
      step.linked_lesson_id && passedLessonIds.has(step.linked_lesson_id)
    );
    const rawStatus: StepStatus = progress?.status ?? "todo";
    const effectiveStatus: StepStatus = ping9Passed ? "completed" : rawStatus;
    const dueDate = progress?.due_date ?? null;

    let href: string | null = null;
    let hrefLabel: string | null = null;
    let isInternalGo = false;

    if (step.external_url && isSafeExternalUrl(step.external_url)) {
      href = step.external_url;
      hrefLabel = step.site_title ? `${step.site_title} 바로가기` : "학습 자료 열기";
    } else if (step.site_slug) {
      href = `/go/${step.site_slug}`;
      hrefLabel = `${step.site_title ?? step.site_slug} 이동`;
      isInternalGo = true;
    }

    merged.push({
      key: `step-${step.id}`,
      isCustom: false,
      stepId: step.id,
      progressId: progress?.id ?? null,
      order: step.step_order,
      title: step.title,
      description: step.description,
      href,
      hrefLabel,
      isInternalGo,
      linkedLessonId: step.linked_lesson_id,
      ping9Passed,
      estimatedHours: step.estimated_hours !== null ? Number(step.estimated_hours) : null,
      status: rawStatus,
      effectiveStatus,
      dueDate,
      isOverdue: effectiveStatus !== "completed" && isDateOverdue(dueDate, todayIso),
      studentNote: progress?.student_note ?? null,
      mentorFeedback: progress?.mentor_feedback ?? null,
      completedAt: progress?.completed_at ?? null,
    });
  }

  for (const row of customRows) {
    const safeUrl = row.custom_url && isSafeExternalUrl(row.custom_url) ? row.custom_url : null;
    merged.push({
      key: `custom-${row.id}`,
      isCustom: true,
      stepId: null,
      progressId: row.id,
      order: row.custom_order ?? 900,
      title: row.custom_title ?? "개별 보충 단계",
      description: row.custom_description,
      href: safeUrl,
      hrefLabel: safeUrl ? "개별 자료 열기" : null,
      isInternalGo: false,
      linkedLessonId: null,
      ping9Passed: false,
      estimatedHours: null,
      status: row.status,
      effectiveStatus: row.status,
      dueDate: row.due_date,
      isOverdue: row.status !== "completed" && isDateOverdue(row.due_date, todayIso),
      studentNote: row.student_note,
      mentorFeedback: row.mentor_feedback,
      completedAt: row.completed_at,
    });
  }

  merged.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, "ko"));
  return merged;
}

export function calculateRoadmapStats(steps: MergedRoadmapStep[]): RoadmapStats {
  const total = steps.length;
  let completed = 0;
  let inProgress = 0;
  let blocked = 0;
  let overdue = 0;
  let nextStep: MergedRoadmapStep | null = null;

  for (const step of steps) {
    if (step.effectiveStatus === "completed") {
      completed += 1;
    } else {
      if (!nextStep) nextStep = step;
      if (step.effectiveStatus === "in_progress") inProgress += 1;
      if (step.effectiveStatus === "blocked") blocked += 1;
      if (step.isOverdue) overdue += 1;
    }
  }

  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return {
    total,
    completed,
    inProgress,
    blocked,
    overdue,
    percent,
    nextStep,
  };
}

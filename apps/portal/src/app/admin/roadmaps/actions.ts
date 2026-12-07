"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isSafeExternalUrl } from "@/lib/validators";
import {
  assignClassRoadmapSchema,
  assignStudentRoadmapSchema,
  customStudentStepSchema,
  mentorStepUpdateSchema,
  roadmapInputSchema,
  roadmapStepInputSchema,
  studentRoadmapSummarySchema,
} from "@/lib/roadmap-utils";
import type { StepStatus } from "@/lib/roadmap-types";

export interface RoadmapAdminActionResult {
  ok: boolean;
  message: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function toNullableUuid(value: string | null | undefined): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;
  return UUID_REGEX.test(trimmed) ? trimmed : null;
}

async function requireTeacher() {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase 연결(.env.local) 후 실제 DB에 저장할 수 있습니다." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "로그인이 필요합니다." };
  }

  const { data: isTeacher } = await supabase.rpc("is_teacher");
  if (!isTeacher) {
    return { error: "강사 또는 관리자 권한이 필요합니다." };
  }

  return { supabase, user };
}

function revalidateRoadmapViews() {
  revalidatePath("/admin/roadmaps");
  revalidatePath("/roadmap");
  revalidatePath("/");
}

export async function createRoadmap(formData: FormData): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = roadmapInputSchema.safeParse({
    slug: formData.get("slug"),
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    level: formData.get("level") ?? "beginner",
    is_active: formData.get("is_active") !== "false",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const { error } = await auth.supabase.from("portal_roadmaps").insert({
    slug: parsed.data.slug,
    title: parsed.data.title,
    description: parsed.data.description || null,
    level: parsed.data.level,
    is_active: parsed.data.is_active,
    created_by: auth.user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "이미 사용 중인 로드맵 Slug입니다." };
    }
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "새 학습 로드맵을 생성했습니다." };
}

export async function toggleRoadmapActive(
  roadmapId: string,
  nextActive: boolean
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_roadmaps")
    .update({ is_active: nextActive })
    .eq("id", roadmapId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return {
    ok: true,
    message: nextActive ? "로드맵을 활성화했습니다." : "로드맵을 숨김 처리했습니다.",
  };
}

export async function deleteRoadmap(roadmapId: string): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_roadmaps")
    .delete()
    .eq("id", roadmapId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "로드맵 템플릿을 삭제했습니다." };
}

export async function addRoadmapStep(formData: FormData): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = roadmapStepInputSchema.safeParse({
    roadmap_id: formData.get("roadmap_id"),
    step_order: formData.get("step_order") ?? 10,
    title: formData.get("title"),
    description: formData.get("description") ?? "",
    site_id: formData.get("site_id") ?? "",
    external_url: formData.get("external_url") ?? "",
    linked_lesson_id: formData.get("linked_lesson_id") ?? "",
    estimated_hours: formData.get("estimated_hours") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "단계 입력값을 확인해 주세요.",
    };
  }

  const { error } = await auth.supabase.from("portal_roadmap_steps").insert({
    roadmap_id: parsed.data.roadmap_id,
    step_order: parsed.data.step_order,
    title: parsed.data.title,
    description: parsed.data.description || null,
    site_id: toNullableUuid(parsed.data.site_id),
    external_url: parsed.data.external_url || null,
    linked_lesson_id: parsed.data.linked_lesson_id || null,
    estimated_hours:
      parsed.data.estimated_hours === "" ? null : Number(parsed.data.estimated_hours),
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "로드맵 단계를 추가했습니다." };
}

export async function deleteRoadmapStep(stepId: string): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_roadmap_steps")
    .delete()
    .eq("id", stepId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "로드맵 단계를 삭제했습니다." };
}

export async function assignRoadmapToStudent(
  formData: FormData
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = assignStudentRoadmapSchema.safeParse({
    user_id: formData.get("user_id"),
    roadmap_id: formData.get("roadmap_id"),
    class_id: formData.get("class_id") ?? "",
    target_date: formData.get("target_date") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "배정 정보를 확인해 주세요.",
    };
  }

  const { error } = await auth.supabase.from("portal_student_roadmaps").insert({
    user_id: parsed.data.user_id,
    roadmap_id: parsed.data.roadmap_id,
    class_id: toNullableUuid(parsed.data.class_id),
    assigned_by: auth.user.id,
    target_date: parsed.data.target_date || null,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "이미 해당 교육생에게 배정된 로드맵입니다." };
    }
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "교육생에게 학습 로드맵을 배정했습니다." };
}

export async function assignRoadmapToClass(
  formData: FormData
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = assignClassRoadmapSchema.safeParse({
    class_id: formData.get("class_id"),
    roadmap_id: formData.get("roadmap_id"),
    target_date: formData.get("target_date") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "클래스 배정 정보를 확인해 주세요.",
    };
  }

  const { data: members, error: membersError } = await auth.supabase
    .from("class_members")
    .select("user_id")
    .eq("class_id", parsed.data.class_id);

  if (membersError) {
    return { ok: false, message: membersError.message };
  }

  const uniqueUserIds = Array.from(
    new Set((members ?? []).map((row) => row.user_id).filter(Boolean))
  );

  if (uniqueUserIds.length === 0) {
    return { ok: false, message: "선택한 클래스에 등록된 교육생이 없습니다." };
  }

  const rows = uniqueUserIds.map((userId) => ({
    user_id: userId,
    roadmap_id: parsed.data.roadmap_id,
    class_id: parsed.data.class_id,
    assigned_by: auth.user.id,
    target_date: parsed.data.target_date || null,
  }));

  const { error } = await auth.supabase
    .from("portal_student_roadmaps")
    .upsert(rows, { onConflict: "user_id,roadmap_id", ignoreDuplicates: true });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return {
    ok: true,
    message: `클래스 교육생 ${uniqueUserIds.length}명에게 일괄 배정을 완료했습니다 (기존 배정 중복은 자동 유지).`,
  };
}

export async function deleteStudentRoadmap(
  studentRoadmapId: string
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_student_roadmaps")
    .delete()
    .eq("id", studentRoadmapId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "교육생 로드맵 배정을 해제했습니다." };
}

export async function updateStudentRoadmapSummary(
  formData: FormData
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = studentRoadmapSummarySchema.safeParse({
    student_roadmap_id: formData.get("student_roadmap_id"),
    status: formData.get("status") ?? "active",
    target_date: formData.get("target_date") ?? "",
    mentor_summary: formData.get("mentor_summary") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "요약 입력값을 확인해 주세요.",
    };
  }

  const { error } = await auth.supabase
    .from("portal_student_roadmaps")
    .update({
      status: parsed.data.status,
      target_date: parsed.data.target_date || null,
      mentor_summary: parsed.data.mentor_summary || null,
    })
    .eq("id", parsed.data.student_roadmap_id);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "교육생 종합 코멘트와 목표 일정을 저장했습니다." };
}

export async function updateStudentStepByMentor(input: {
  studentRoadmapId: string;
  userId: string;
  stepId?: string | null;
  progressId?: string | null;
  status: StepStatus;
  dueDate?: string | null;
  mentorFeedback?: string | null;
}): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = mentorStepUpdateSchema.safeParse({
    student_roadmap_id: input.studentRoadmapId,
    user_id: input.userId,
    step_id: input.stepId ?? undefined,
    progress_id: input.progressId ?? undefined,
    status: input.status,
    due_date: input.dueDate ?? "",
    mentor_feedback: input.mentorFeedback ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "단계 피드백 입력값을 확인해 주세요.",
    };
  }

  const completedAt = parsed.data.status === "completed" ? new Date().toISOString() : null;
  const dueDateValue = parsed.data.due_date || null;
  const feedbackValue = parsed.data.mentor_feedback || null;

  if (parsed.data.progress_id) {
    const { error } = await auth.supabase
      .from("portal_student_step_progress")
      .update({
        status: parsed.data.status,
        due_date: dueDateValue,
        mentor_feedback: feedbackValue,
        completed_at: completedAt,
      })
      .eq("id", parsed.data.progress_id);

    if (error) {
      return { ok: false, message: error.message };
    }
  } else if (parsed.data.step_id) {
    const { data: existing } = await auth.supabase
      .from("portal_student_step_progress")
      .select("id")
      .eq("student_roadmap_id", parsed.data.student_roadmap_id)
      .eq("step_id", parsed.data.step_id)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await auth.supabase
        .from("portal_student_step_progress")
        .update({
          status: parsed.data.status,
          due_date: dueDateValue,
          mentor_feedback: feedbackValue,
          completed_at: completedAt,
        })
        .eq("id", existing.id);

      if (error) {
        return { ok: false, message: error.message };
      }
    } else {
      const { error } = await auth.supabase.from("portal_student_step_progress").insert({
        student_roadmap_id: parsed.data.student_roadmap_id,
        user_id: parsed.data.user_id,
        step_id: parsed.data.step_id,
        status: parsed.data.status,
        due_date: dueDateValue,
        mentor_feedback: feedbackValue,
        completed_at: completedAt,
      });

      if (error) {
        return { ok: false, message: error.message };
      }
    }
  } else {
    return { ok: false, message: "업데이트할 단계 정보가 부족합니다." };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "단계 진도와 강사 피드백을 저장했습니다." };
}

export async function addCustomStepForStudent(
  formData: FormData
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = customStudentStepSchema.safeParse({
    student_roadmap_id: formData.get("student_roadmap_id"),
    user_id: formData.get("user_id"),
    custom_title: formData.get("custom_title"),
    custom_description: formData.get("custom_description") ?? "",
    custom_url: formData.get("custom_url") ?? "",
    custom_order: formData.get("custom_order") ?? 900,
    due_date: formData.get("due_date") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "개별 단계 입력값을 확인해 주세요.",
    };
  }

  const { error } = await auth.supabase.from("portal_student_step_progress").insert({
    student_roadmap_id: parsed.data.student_roadmap_id,
    user_id: parsed.data.user_id,
    step_id: null,
    custom_title: parsed.data.custom_title,
    custom_description: parsed.data.custom_description || null,
    custom_url: parsed.data.custom_url || null,
    custom_order: parsed.data.custom_order,
    due_date: parsed.data.due_date || null,
    status: "todo",
  });

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "교육생 개별 보충 단계를 추가했습니다." };
}

export async function deleteCustomStudentStep(
  progressId: string
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_student_step_progress")
    .delete()
    .eq("id", progressId)
    .is("step_id", null);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "개별 보충 단계를 삭제했습니다." };
}

const issueCertificationSchema = z.object({
  user_id: z.string().uuid("대상 교육생을 선택해 주세요."),
  roadmap_id: z.string().trim().optional().default(""),
  realm_key: z.enum([
    "git",
    "network",
    "linux",
    "crypto",
    "virtualization",
    "docker",
    "kubernetes",
    "cloud",
    "hyperia",
    "componenta",
    "sweng",
    "cicd",
    "serva",
    "data",
    "ml",
    "agent",
    "sql",
    "python",
  ]),
  cert_tier: z.enum(["stage_verified", "offline_official"]),
  title: z.string().trim().min(2, "인증서 제목을 입력해 주세요.").max(140),
  serial_code: z.string().trim().max(64).optional().default(""),
  capstone_title: z.string().trim().max(160).optional().default(""),
  capstone_url: z
    .string()
    .trim()
    .optional()
    .default("")
    .refine((val) => val === "" || isSafeExternalUrl(val), {
      message: "캡스톤 URL은 https:// 또는 http:// 형식이어야 합니다.",
    }),
  evaluator_name: z.string().trim().max(80).optional().default(""),
  evaluation_venue: z.string().trim().max(120).optional().default(""),
  mentor_comment: z.string().trim().max(1000).optional().default(""),
});

export async function issuePortalCertification(
  formData: FormData
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const parsed = issueCertificationSchema.safeParse({
    user_id: formData.get("user_id"),
    roadmap_id: formData.get("roadmap_id") ?? "",
    realm_key: formData.get("realm_key"),
    cert_tier: formData.get("cert_tier"),
    title: formData.get("title"),
    serial_code: formData.get("serial_code") ?? "",
    capstone_title: formData.get("capstone_title") ?? "",
    capstone_url: formData.get("capstone_url") ?? "",
    evaluator_name: formData.get("evaluator_name") ?? "",
    evaluation_venue: formData.get("evaluation_venue") ?? "",
    mentor_comment: formData.get("mentor_comment") ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "인증 발급 입력값을 확인해 주세요.",
    };
  }

  const year = new Date().getFullYear();
  const autoSerial =
    parsed.data.serial_code ||
    (parsed.data.cert_tier === "offline_official"
      ? `CP-OFF-${year}-${String(Date.now()).slice(-4)}`
      : `CP-STG-${year}-${String(Date.now()).slice(-4)}`);

  const { error } = await auth.supabase.from("portal_certifications").insert({
    user_id: parsed.data.user_id,
    roadmap_id: toNullableUuid(parsed.data.roadmap_id),
    realm_key: parsed.data.realm_key,
    cert_tier: parsed.data.cert_tier,
    title: parsed.data.title,
    serial_code: autoSerial,
    capstone_title: parsed.data.capstone_title || null,
    capstone_url: parsed.data.capstone_url || null,
    evaluator_name: parsed.data.evaluator_name || null,
    evaluation_venue: parsed.data.evaluation_venue || null,
    mentor_comment: parsed.data.mentor_comment || null,
    issued_by: auth.user.id,
  });

  if (error) {
    if (error.code === "23505") {
      return { ok: false, message: "이미 사용 중인 고유 인증 번호입니다." };
    }
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return {
    ok: true,
    message:
      parsed.data.cert_tier === "offline_official"
        ? `컴파즈플레이 오프라인 공인인증(${autoSerial})을 발급했습니다.`
        : `단계별 자격 인증(${autoSerial})을 발급했습니다.`,
  };
}

export async function deletePortalCertification(
  certId: string
): Promise<RoadmapAdminActionResult> {
  const auth = await requireTeacher();
  if ("error" in auth) {
    return { ok: false, message: auth.error ?? "권한 오류가 발생했습니다." };
  }

  const { error } = await auth.supabase
    .from("portal_certifications")
    .delete()
    .eq("id", certId);

  if (error) {
    return { ok: false, message: error.message };
  }

  revalidateRoadmapViews();
  return { ok: true, message: "인증 기록을 삭제했습니다." };
}

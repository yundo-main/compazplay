"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { studentStepUpdateSchema } from "@/lib/roadmap-utils";
import type { StepStatus } from "@/lib/roadmap-types";

export interface RoadmapActionResult {
  ok: boolean;
  message: string;
}

export async function updateMyStepProgress(input: {
  studentRoadmapId: string;
  stepId?: string | null;
  progressId?: string | null;
  status: StepStatus;
  studentNote?: string | null;
}): Promise<RoadmapActionResult> {
  if (!isSupabaseConfigured()) {
    return {
      ok: true,
      message: "초안 미리보기 모드에 반영되었습니다 (Supabase 연결 시 DB에 영구 저장됩니다).",
    };
  }

  const parsed = studentStepUpdateSchema.safeParse({
    student_roadmap_id: input.studentRoadmapId,
    step_id: input.stepId ?? undefined,
    progress_id: input.progressId ?? undefined,
    status: input.status,
    student_note: input.studentNote ?? "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "입력값을 확인해 주세요.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, message: "로그인이 필요합니다." };
  }

  const completedAt = parsed.data.status === "completed" ? new Date().toISOString() : null;
  const noteValue = parsed.data.student_note || null;

  if (parsed.data.progress_id) {
    const { error } = await supabase
      .from("portal_student_step_progress")
      .update({
        status: parsed.data.status,
        student_note: noteValue,
        completed_at: completedAt,
      })
      .eq("id", parsed.data.progress_id)
      .eq("user_id", user.id);

    if (error) {
      return { ok: false, message: error.message };
    }
  } else if (parsed.data.step_id) {
    const { data: existing } = await supabase
      .from("portal_student_step_progress")
      .select("id")
      .eq("student_roadmap_id", parsed.data.student_roadmap_id)
      .eq("step_id", parsed.data.step_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing?.id) {
      const { error } = await supabase
        .from("portal_student_step_progress")
        .update({
          status: parsed.data.status,
          student_note: noteValue,
          completed_at: completedAt,
        })
        .eq("id", existing.id)
        .eq("user_id", user.id);

      if (error) {
        return { ok: false, message: error.message };
      }
    } else {
      const { error } = await supabase.from("portal_student_step_progress").insert({
        student_roadmap_id: parsed.data.student_roadmap_id,
        user_id: user.id,
        step_id: parsed.data.step_id,
        status: parsed.data.status,
        student_note: noteValue,
        completed_at: completedAt,
      });

      if (error) {
        return { ok: false, message: error.message };
      }
    }
  } else {
    return { ok: false, message: "업데이트할 단계 정보가 부족합니다." };
  }

  revalidatePath("/roadmap");
  revalidatePath("/");
  return { ok: true, message: "학습 진도를 저장했습니다." };
}

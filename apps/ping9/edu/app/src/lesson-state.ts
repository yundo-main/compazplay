// 레슨 진행 상태 자동 저장 (E6.155) — 레슨 플레이 중 Document를 서버 lesson_states에 올린다.
// 게스트는 서버 행을 쓸 수 없으니(RLS가 본인 auth 행만 허용) 저장하지 않는다.
// 실패는 조용히 로그만 — 저장이 안 돼도 플레이는 계속되어야 한다.

import type { TopologyDocument } from "@ping9/shared";
import { supabase, type EduSession } from "./auth";

export interface LessonState {
  readonly document: TopologyDocument;
  readonly updatedAt: string;
}

/** 저장된 진행을 가져온다 — 없으면 null. 게스트·미설정이면 항상 null */
export async function pullLessonState(session: EduSession, lessonId: string): Promise<LessonState | null> {
  if (session.guest || supabase === undefined) return null;
  const { data, error } = await supabase.from("lesson_states")
    .select("document,updated_at")
    .eq("lesson_id", lessonId)
    .maybeSingle();
  if (error !== null) {
    console.warn("레슨 진행 불러오기 실패 —", lessonId, error.message);
    return null;
  }
  if (data === null) return null;
  return { document: data["document"] as TopologyDocument, updatedAt: String(data["updated_at"]) };
}

/** 진행을 서버에 올린다 — RLS가 본인 행만 허용하므로 user_id는 세션 것 */
export async function pushLessonState(session: EduSession, lessonId: string, document: TopologyDocument): Promise<boolean> {
  if (session.guest || supabase === undefined) return false;
  const { error } = await supabase.from("lesson_states").upsert(
    { user_id: session.id, lesson_id: lessonId, document, updated_at: new Date().toISOString() },
    { onConflict: "user_id,lesson_id" },
  );
  if (error !== null) {
    console.warn("레슨 진행 저장 실패 —", lessonId, error.message);
    return false;
  }
  return true;
}

/** 저장된 진행을 지운다 — 리셋·통과로 처음 상태로 돌아갈 때 */
export async function clearLessonState(session: EduSession, lessonId: string): Promise<void> {
  if (session.guest || supabase === undefined) return;
  const { error } = await supabase.from("lesson_states").delete()
    .eq("user_id", session.id).eq("lesson_id", lessonId);
  if (error !== null) console.warn("레슨 진행 삭제 실패 —", lessonId, error.message);
}

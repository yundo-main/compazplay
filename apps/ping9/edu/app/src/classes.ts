// 반(클래스)·과제·채점 시도·계정 상태 — 학생 학습 앱과 레슨 노출 제어가 쓰는 데이터 접근.
// 관리자·교사 전용 콘솔 기능은 compazplay 통합 관리자(/admin)로 이관되었으며,
// 전부 RLS 아래에서 돈다.

import type { GradeResult } from "@ping9/edu-core";
import { supabase, type EduSession } from "./auth";

export interface EduClass {
  readonly id: string;
  readonly name: string;
  readonly joinCode: string;
  readonly memberCount: number;
}

export interface Assignment {
  readonly id: string;
  readonly classId: string;
  readonly lessonId: string;
  readonly dueAt: string | null;
}

function ready(session: EduSession | null): boolean {
  return session !== null && !session.guest && supabase !== undefined;
}

// ── 반 목록·레슨 노출 (학생 + 레슨 목록 인라인 노출 제어) ────

/** 내가 다루는 반 목록 + 멤버 수 — 관리자는 전부, 교사는 배정된 반만 (RLS가 거른다, E6.39) */
export async function listTeachingClasses(session: EduSession): Promise<EduClass[]> {
  if (!ready(session)) return [];
  const { data } = await supabase!
    .from("classes")
    .select("id,name,join_code,class_members(count)")
    .order("created_at");
  return (data ?? []).map((row) => ({
    id: String(row["id"]),
    name: String(row["name"]),
    joinCode: String(row["join_code"]),
    memberCount: ((row["class_members"] as { count: number }[] | null)?.[0]?.count) ?? 0,
  }));
}

// ── 학생 ────────────────────────────────────────────────

/** 참가 코드로 반에 들어간다 — 성공하면 null */
export async function joinClassByCode(code: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("join_class", { code: code.trim().toLowerCase() });
  return error === null ? null : error.message.includes("invalid join code") ? "코드가 맞지 않아요" : error.message;
}

/** 내가 들어간 반 목록 */
export async function listJoinedClasses(session: EduSession): Promise<EduClass[]> {
  if (!ready(session)) return [];
  const { data } = await supabase!
    .from("class_members")
    .select("classes(id,name,join_code)")
    .eq("user_id", session.id);
  return (data ?? [])
    .map((row) => {
      const raw = row["classes"] as unknown;
      const cls = (Array.isArray(raw) ? raw[0] : raw) as { id: string; name: string; join_code: string } | null | undefined;
      return cls == null ? null : { id: String(cls.id), name: String(cls.name), joinCode: String(cls.join_code), memberCount: 0 };
    })
    .filter((cls): cls is EduClass => cls !== null);
}

/** 여러 반의 과제 목록 */
export async function listAssignments(classIds: readonly string[]): Promise<Assignment[]> {
  if (supabase === undefined || classIds.length === 0) return [];
  const { data } = await supabase.from("assignments").select("id,class_id,lesson_id,due_at").in("class_id", [...classIds]).order("created_at");
  return (data ?? []).map((row) => ({
    id: String(row["id"]),
    classId: String(row["class_id"]),
    lessonId: String(row["lesson_id"]),
    dueAt: row["due_at"] === null ? null : String(row["due_at"]),
  }));
}

/** 반 랭킹 한 줄 — 순위는 완료 레슨 수 내림차순 */
export interface LeaderboardEntry {
  readonly userId: string;
  readonly displayName: string;
  readonly passedCount: number;
}

/** 반 멤버별 완료 레슨 수 — `class_leaderboard` RPC가 반 멤버에만 열어 준다.
 *  RPC가 아직 DB에 없으면(마이그레이션 미적용) null을 돌려준다 (E6.36) */
export async function classLeaderboard(classId: string): Promise<LeaderboardEntry[] | null> {
  if (supabase === undefined) return null;
  const { data, error } = await supabase.rpc("class_leaderboard", { cls: classId });
  if (error !== null) return null;
  return (data ?? []).map((row: Record<string, unknown>) => ({
    userId: String(row["user_id"]),
    displayName: String(row["display_name"] ?? "학생"),
    passedCount: Number(row["passed_count"] ?? 0),
  }));
}

// ── 계정 탈퇴·복구 (E6.132) ─────────────────────────────

/** 계정 탈퇴 — 본인 계정을 15일 유예로 넘긴다. 유예 중 로그인하면 복구할 수 있다 (E6.132) */
export async function withdrawAccount(): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("withdraw_account");
  return error ? `탈퇴에 실패했어요 — ${error.message}` : null;
}

/** 본인의 탈퇴 유예 상태 — 완전 삭제 시각을 돌려준다. null이면 정상 계정 (E6.132) */
export async function myWithdrawal(): Promise<string | null> {
  if (supabase === undefined) return null;
  const { data } = await supabase.rpc("my_withdrawal");
  return data === null || data === undefined ? null : String(data);
}

/** 탈퇴 복구 — 유예 행을 지우면 계정이 그대로 되살아난다 (E6.132) */
export async function cancelWithdrawal(): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("cancel_withdrawal");
  return error ? `복구에 실패했어요 — ${error.message}` : null;
}

// ── 학생 승인 (E6.38) ───────────────────────────────────

/** 내 학생 승인 여부 — approved_students에 본인 행이 있으면 true */
export async function myStudentApproved(): Promise<boolean> {
  if (supabase === undefined) return true;
  const { data } = await supabase.from("approved_students").select("user_id").limit(1);
  return (data ?? []).length > 0;
}

/** 학생 가입 신청 — 성공하면 null */
export async function requestStudent(): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("request_student");
  return error?.message ?? null;
}

/** 채점 시도를 기록한다 — 막힘 분석과 선생님 진도에 쓰인다 */
export function recordAttempt(lessonId: string, result: GradeResult, session: EduSession | null): void {
  if (!ready(session) || supabase === undefined) return;
  void supabase.from("attempts").insert({
    user_id: session!.id,
    lesson_id: lessonId,
    ok: result.ok,
    failed_checks: result.results.filter((checkResult) => !checkResult.ok).map((checkResult) => checkResult.detail),
  }).then(({ error }) => { if (error !== null) console.warn("시도 기록 실패 —", lessonId, error.message); });
}

/** 레슨별 표시 반 — 행이 있으면 그 반에게만 보인다 (E6.74) */
export interface LessonClassRow {
  readonly lessonId: string;
  readonly classId: string;
}

/** 레슨↔반 매핑 전체 — null이면 테이블이 없어 제한이 없는 것으로 본다 */
export async function listLessonClasses(): Promise<LessonClassRow[] | null> {
  if (supabase === undefined) return null;
  const { data, error } = await supabase.from("lesson_classes").select("lesson_id,class_id");
  if (error !== null) return null;
  return (data ?? []).map((row) => ({ lessonId: String(row.lesson_id), classId: String(row.class_id) }));
}

/** 레슨의 표시 반을 켜고 끈다 — 배정 교사·관리자만 RLS가 허용한다 */
export async function setLessonClass(lessonId: string, classId: string, on: boolean): Promise<string | null> {
  if (supabase === undefined) return "DB가 설정되지 않았어요";
  const { error } = on
    ? await supabase.from("lesson_classes").upsert({ lesson_id: lessonId, class_id: classId })
    : await supabase.from("lesson_classes").delete().eq("lesson_id", lessonId).eq("class_id", classId);
  return error === null ? null : error.message;
}

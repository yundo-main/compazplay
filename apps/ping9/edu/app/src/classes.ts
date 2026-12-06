// 반(클래스)·과제·채점 시도 — 교사 대시보드와 학생의 반 참가·과제가 쓰는 데이터 접근.
// 전부 RLS 아래에서 돈다: 교사는 본인 반, 학생은 본인 행·소속 반만 보인다.

import type { GradeResult } from "@ping9/edu-core";
import { supabase, type EduSession } from "./auth";

export interface EduClass {
  readonly id: string;
  readonly name: string;
  readonly joinCode: string;
  readonly memberCount: number;
}

export interface ClassMember {
  readonly userId: string;
  readonly displayName: string;
}

export interface Assignment {
  readonly id: string;
  readonly classId: string;
  readonly lessonId: string;
  readonly dueAt: string | null;
}

/** 학생 진도표 — 학생 id → 통과한 레슨 id 집합 */
export type ProgressMatrix = ReadonlyMap<string, ReadonlySet<string>>;

export interface FailedCheckStat {
  readonly lessonId: string;
  readonly label: string;
  readonly count: number;
}

function ready(session: EduSession | null): boolean {
  return session !== null && !session.guest && supabase !== undefined;
}

/** 참가 코드 — 교사가 학생에게 나눠 주는 8자리 */
function joinCode(): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return [...bytes].map((byte) => alphabet[byte % alphabet.length]).join("");
}

// ── 교사 ────────────────────────────────────────────────

export async function createClass(session: EduSession, name: string): Promise<string | null> {
  if (!ready(session)) return "로그인이 필요해요";
  const { error } = await supabase!.from("classes").insert({ name, join_code: joinCode(), teacher_id: session.id });
  return error?.message ?? null;
}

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

/** 반 이름 변경 — 배정 교사·관리자 (E6.39) */
export async function renameClass(classId: string, name: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.from("classes").update({ name: name.trim() }).eq("id", classId);
  return error?.message ?? null;
}

export async function listMembers(classId: string): Promise<ClassMember[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.from("class_members").select("user_id,display_name").eq("class_id", classId).order("joined_at");
  return (data ?? []).map((row) => ({ userId: String(row["user_id"]), displayName: String(row["display_name"] ?? "학생") }));
}

export async function createAssignment(classId: string, lessonId: string, dueAt: string | null): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.from("assignments").upsert(
    { class_id: classId, lesson_id: lessonId, due_at: dueAt },
    { onConflict: "class_id,lesson_id" },
  );
  return error?.message ?? null;
}

export async function removeAssignment(id: string): Promise<void> {
  if (supabase === undefined) return;
  await supabase.from("assignments").delete().eq("id", id);
}

/** 반 학생들의 진도 — RLS가 교사에게 멤버 행을 열어 준다 */
export async function progressOfMembers(memberIds: readonly string[]): Promise<ProgressMatrix> {
  if (supabase === undefined || memberIds.length === 0) return new Map();
  const { data } = await supabase.from("progress").select("user_id,lesson_id").in("user_id", [...memberIds]);
  const matrix = new Map<string, Set<string>>();
  for (const row of data ?? []) {
    const userId = String(row["user_id"]);
    const set = matrix.get(userId) ?? new Set<string>();
    set.add(String(row["lesson_id"]));
    matrix.set(userId, set);
  }
  return matrix;
}

/** 반 학생들의 최근 실패 시도를 조건별로 묶는다 — "어디서 막히는가" 분석용 */
export async function failedCheckStats(memberIds: readonly string[]): Promise<FailedCheckStat[]> {
  if (supabase === undefined || memberIds.length === 0) return [];
  const { data } = await supabase.from("attempts").select("lesson_id,failed_checks").in("user_id", [...memberIds]).eq("ok", false).order("created_at", { ascending: false }).limit(200);
  const stats = new Map<string, FailedCheckStat>();
  for (const row of data ?? []) {
    const lessonId = String(row["lesson_id"]);
    const labels = row["failed_checks"];
    for (const label of Array.isArray(labels) ? labels : []) {
      const key = `${lessonId}|${String(label)}`;
      stats.set(key, { lessonId, label: String(label), count: (stats.get(key)?.count ?? 0) + 1 });
    }
  }
  return [...stats.values()].sort((a, b) => b.count - a.count);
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

// ── 교사 승인 (E6.37) ───────────────────────────────────

export interface TeacherRequest {
  readonly id: string;
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly createdAt: string;
}

const toRequest = (row: Record<string, unknown>): TeacherRequest => ({
  id: String(row["id"]),
  userId: String(row["user_id"]),
  displayName: String(row["display_name"] ?? "사용자"),
  email: String(row["email"] ?? ""),
  createdAt: String(row["created_at"]),
});

/** 교사 신청 — 성공하면 null */
export async function requestTeacher(): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("request_teacher");
  return error?.message ?? null;
}

/** 내 최근 신청 상태 (pending·approved·rejected) — 신청한 적 없으면 null */
export async function myTeacherRequestStatus(): Promise<string | null> {
  if (supabase === undefined) return null;
  const { data } = await supabase.from("teacher_requests").select("status").order("created_at", { ascending: false }).limit(1);
  const row = data?.[0];
  return row === undefined ? null : String(row["status"]);
}

/** 대기 중인 교사 신청 목록 — 관리자만 결과가 온다 */
export async function pendingTeacherRequests(): Promise<TeacherRequest[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("pending_teacher_requests");
  return (data ?? []).map(toRequest);
}

/** 신청 승인·거절 — approve=true면 교사로 만든다 */
export async function decideTeacherRequest(id: string, approve: boolean): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc(approve ? "approve_teacher" : "reject_teacher", { req: id });
  return error?.message ?? null;
}

// ── 반 배정·학생 관리 (E6.39) ───────────────────────────

export interface TeacherInfo {
  readonly userId: string;
  readonly displayName: string;
}

const toTeacherInfo = (row: Record<string, unknown>): TeacherInfo => ({
  userId: String(row["user_id"]),
  displayName: String(row["display_name"] ?? "교사"),
});

/** 승인된 교사 + 관리자 목록 — 배정 드롭다운용, 관리자만 결과가 온다 */
export async function listApprovedTeachers(): Promise<TeacherInfo[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("list_teachers");
  return (data ?? []).map(toTeacherInfo);
}

/** 반에 배정된 교사 목록 */
export async function classTeachers(classId: string): Promise<TeacherInfo[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("class_teachers_list", { cls: classId });
  return (data ?? []).map(toTeacherInfo);
}

export async function assignTeacher(classId: string, teacherId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("assign_teacher", { cls: classId, teacher: teacherId });
  return error?.message ?? null;
}

export async function unassignTeacher(classId: string, teacherId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("unassign_teacher", { cls: classId, teacher: teacherId });
  return error?.message ?? null;
}

export interface UserInfo {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
}

/** 반 추가 후보 — 승인된 학생 중 아직 이 반에 없는 사람 (관리자 또는 이 반 교사, E6.124) */
export async function classMemberCandidates(classId: string): Promise<TeacherInfo[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("class_member_candidates", { cls: classId });
  return (data ?? []).map(toTeacherInfo);
}

/** 학생을 참가 코드 없이 반에 직접 넣는다 — 관리자 또는 이 반 교사 (E6.124) */
export async function addClassMember(classId: string, userId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("add_class_member", { cls: classId, target: userId });
  return error?.message ?? null;
}

/** 임명 후보 — 아직 교사·관리자가 아닌 사용자 전체. 관리자만 결과가 온다 */
export async function listUsers(): Promise<UserInfo[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("list_users");
  return (data ?? []).map((row: Record<string, unknown>) => ({
    userId: String(row["user_id"]),
    displayName: String(row["display_name"] ?? "사용자"),
    email: String(row["email"] ?? ""),
  }));
}

/** 신청 없이 사용자를 바로 교사로 임명 — 학생 승인도 함께 처리된다 (관리자 전용) */
export async function promoteTeacher(userId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("promote_teacher", { target: userId });
  return error?.message ?? null;
}

/** 등급 변경 — 관리자 전용. 본인 등급은 바꿀 수 없다 */
export async function changeRole(userId: string, role: "teacher" | "student" | "admin" | "demote-admin"): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const rpc = role === "teacher" ? "promote_teacher" : role === "admin" ? "promote_admin" : role === "demote-admin" ? "demote_admin" : "demote_teacher";
  const { error } = await supabase.rpc(rpc, { target: userId });
  return error?.message ?? null;
}

export interface AdminUser {
  readonly userId: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: "admin" | "teacher" | "student" | "unapproved";
  readonly classCount: number;
  /** 탈퇴 유예 중이면 완전 삭제 시각 — null이면 정상 계정 (E6.132) */
  readonly deleteAfter: string | null;
}

/** 전체 사용자 목록 — 관리자의 사용자 메뉴용. 관리자만 결과가 온다 */
export async function adminUsers(): Promise<AdminUser[] | null> {
  if (supabase === undefined) return null;
  const { data, error } = await supabase.rpc("admin_users");
  if (error !== null) return null;
  return (data ?? []).map((row: Record<string, unknown>) => ({
    userId: String(row["user_id"]),
    displayName: String(row["display_name"] ?? "사용자"),
    email: String(row["email"] ?? ""),
    role: String(row["role"]) as AdminUser["role"],
    classCount: Number(row["class_count"] ?? 0),
    deleteAfter: row["delete_after"] === null || row["delete_after"] === undefined ? null : String(row["delete_after"]),
  }));
}

/** 관리자의 사용자 이름 변경 — auth 메타데이터와 명단·신청 사본을 함께 바꾼다 (E6.122) */
export async function adminSetDisplayName(userId: string, name: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("admin_set_display_name", { target: userId, new_name: name.trim() });
  return error?.message ?? null;
}

/** 학생 진도 초기화 — 그 학생의 progress 행을 전부 지운다 */
export async function resetStudentProgress(userId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.from("progress").delete().eq("user_id", userId);
  return error?.message ?? null;
}

/** 학생을 반에서 제거한다 */
export async function removeMember(classId: string, userId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.from("class_members").delete().eq("class_id", classId).eq("user_id", userId);
  return error?.message ?? null;
}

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

/** 관리자 강제 탈퇴 — 유예 없이 즉시 삭제한다 (E6.132) */
export async function adminWithdrawUser(userId: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc("admin_withdraw_user", { target: userId });
  return error ? `탈퇴에 실패했어요 — ${error.message}` : null;
}

/** 학생 한 명의 최근 실패 시도를 조건별로 묶는다 — 성취도 상세용 */
export async function studentFailedStats(userId: string): Promise<FailedCheckStat[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.from("attempts").select("lesson_id,failed_checks").eq("user_id", userId).eq("ok", false).order("created_at", { ascending: false }).limit(50);
  const stats = new Map<string, FailedCheckStat>();
  for (const row of data ?? []) {
    const lessonId = String(row["lesson_id"]);
    for (const label of Array.isArray(row["failed_checks"]) ? row["failed_checks"] : []) {
      const key = `${lessonId}|${String(label)}`;
      stats.set(key, { lessonId, label: String(label), count: (stats.get(key)?.count ?? 0) + 1 });
    }
  }
  return [...stats.values()].sort((a, b) => b.count - a.count);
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

/** 대기 중인 학생 신청 목록 — 교사·관리자만 결과가 온다 */
export async function pendingStudentRequests(): Promise<TeacherRequest[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.rpc("pending_student_requests");
  return (data ?? []).map(toRequest);
}

/** 학생 신청 승인·거절 */
export async function decideStudentRequest(id: string, approve: boolean): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.rpc(approve ? "approve_student" : "reject_student", { req: id });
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

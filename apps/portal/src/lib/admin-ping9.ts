"use client";

import { createClient } from "@/lib/supabase/client";

export interface AdminUserRow {
  readonly userId: string;
  readonly email: string;
  readonly name: string;
  readonly role: "admin" | "teacher" | "student" | "unapproved";
  readonly withdrawAt: string | null;
}

export interface PendingRequestRow {
  readonly id: string;
  readonly userId: string;
  readonly email: string;
  readonly name: string;
  readonly createdAt: string;
}

export interface EduClassRow {
  readonly id: string;
  readonly name: string;
  readonly joinCode: string;
  readonly createdAt: string;
}

export interface ClassMemberRow {
  readonly userId: string;
  readonly displayName: string;
}

export interface TeacherOptionRow {
  readonly userId: string;
  readonly email: string;
  readonly name: string;
}

export interface AssignmentRow {
  readonly id: string;
  readonly classId: string;
  readonly lessonId: string;
  readonly dueAt: string | null;
}

export interface FailedCheckStatRow {
  readonly lessonId: string;
  readonly checkLabel: string;
  readonly failures: number;
}

export interface LessonClassRow {
  readonly lessonId: string;
  readonly classId: string;
}

export type NoticeScope = "global" | "class" | "teacher";

export interface NoticeRow {
  readonly id: string;
  readonly scope: NoticeScope;
  readonly classId: string | null;
  readonly className: string | null;
  readonly title: string;
  readonly body: string;
  readonly authorId: string | null;
  readonly createdAt: string;
}

export interface QnaPostRow {
  readonly id: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly title: string;
  readonly body: string;
  readonly createdAt: string;
  readonly answers: number;
}

export interface QnaCommentRow {
  readonly id: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly body: string;
  readonly createdAt: string;
  readonly parentId: string | null;
}

function generateJoinCode(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)] ?? "a";
  }
  return code;
}

export async function writeAdminAuditLog(
  action: string,
  opts?: {
    targetUserId?: string | null;
    targetClassId?: string | null;
    payload?: Record<string, unknown>;
  }
): Promise<void> {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("portal_admin_audit_logs").insert({
      actor_id: user.id,
      action,
      target_user_id: opts?.targetUserId ?? null,
      target_class_id: opts?.targetClassId ?? null,
      payload: opts?.payload ?? {},
    });
  } catch {
    // 007 마이그레이션 미적용 환경에서도 기존 동작은 막지 않는다
  }
}

/* -------------------------------------------------------------------------- */
/* 1. 사용자 · 권한 · 승인                                                    */
/* -------------------------------------------------------------------------- */

export async function listAdminUsers(): Promise<{
  users: AdminUserRow[];
  error: string | null;
}> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("admin_users");
  if (error) {
    return { users: [], error: error.message };
  }
  const rows = ((data as Array<Record<string, unknown>> | null) ?? []).map((r) => ({
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "탐험가"),
    role: (r.role as AdminUserRow["role"]) ?? "unapproved",
    withdrawAt: r.withdraw_at ? String(r.withdraw_at) : null,
  }));
  return { users: rows, error: null };
}

export async function setUserDisplayName(
  userId: string,
  newName: string
): Promise<string | null> {
  const trimmed = newName.trim();
  if (!trimmed) return "이름을 입력해 주세요.";
  const supabase = createClient();
  const { error } = await supabase.rpc("admin_set_display_name", {
    target: userId,
    new_name: trimmed,
  });
  if (error) return error.message;
  await writeAdminAuditLog("user.rename", {
    targetUserId: userId,
    payload: { newName: trimmed },
  });
  return null;
}

export async function changeUserRole(
  userId: string,
  role: "teacher" | "student" | "admin" | "demote-admin"
): Promise<string | null> {
  const supabase = createClient();
  const rpcName =
    role === "teacher"
      ? "promote_teacher"
      : role === "student"
        ? "demote_teacher"
        : role === "admin"
          ? "promote_admin"
          : "demote_admin";
  const { error } = await supabase.rpc(rpcName, { target: userId });
  if (error) return error.message;
  await writeAdminAuditLog("role.change", {
    targetUserId: userId,
    payload: { role },
  });
  return null;
}

export async function withdrawUserByAdmin(userId: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc("admin_withdraw_user", { target: userId });
  if (error) return error.message;
  await writeAdminAuditLog("user.withdraw", { targetUserId: userId });
  return null;
}

export async function listPendingStudentRequests(): Promise<PendingRequestRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("pending_student_requests");
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "학생"),
    createdAt: String(r.created_at ?? ""),
  }));
}

export async function decideStudentRequest(
  requestId: string,
  approve: boolean
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc(
    approve ? "approve_student" : "reject_student",
    { req: requestId }
  );
  if (error) return error.message;
  await writeAdminAuditLog(approve ? "student.approve" : "student.reject", {
    payload: { requestId },
  });
  return null;
}

export async function listPendingTeacherRequests(): Promise<PendingRequestRow[]> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("pending_teacher_requests");
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((r) => ({
    id: String(r.id),
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "교사"),
    createdAt: String(r.created_at ?? ""),
  }));
}

export async function decideTeacherRequest(
  requestId: string,
  approve: boolean
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc(
    approve ? "approve_teacher" : "reject_teacher",
    { req: requestId }
  );
  if (error) return error.message;
  await writeAdminAuditLog(approve ? "teacher.approve" : "teacher.reject", {
    payload: { requestId },
  });
  return null;
}

/* -------------------------------------------------------------------------- */
/* 2. 반(학급) · 교사 배정 · 멤버 · 진도 · 막힘                               */
/* -------------------------------------------------------------------------- */

export async function listAdminClasses(): Promise<EduClassRow[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("classes")
    .select("id, name, join_code, created_at")
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    joinCode: String(r.join_code),
    createdAt: String(r.created_at),
  }));
}

export async function createEduClass(name: string): Promise<string | null> {
  const trimmed = name.trim();
  if (!trimmed) return "반 이름을 입력해 주세요.";
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "로그인이 필요합니다.";
  const { error } = await supabase.from("classes").insert({
    name: trimmed,
    join_code: generateJoinCode(),
    teacher_id: user.id,
  });
  if (error) return error.message;
  await writeAdminAuditLog("class.create", { payload: { name: trimmed } });
  return null;
}

export async function renameEduClass(
  classId: string,
  name: string
): Promise<string | null> {
  const trimmed = name.trim();
  if (!trimmed) return "새 반 이름을 입력해 주세요.";
  const supabase = createClient();
  const { error } = await supabase
    .from("classes")
    .update({ name: trimmed })
    .eq("id", classId);
  if (error) return error.message;
  await writeAdminAuditLog("class.rename", {
    targetClassId: classId,
    payload: { name: trimmed },
  });
  return null;
}

export async function listClassMembers(classId: string): Promise<ClassMemberRow[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("class_members")
    .select("user_id, display_name")
    .eq("class_id", classId)
    .order("joined_at", { ascending: true });
  return (data ?? []).map((r) => ({
    userId: String(r.user_id),
    displayName: String(r.display_name ?? "학생"),
  }));
}

export async function listMemberCandidates(
  classId: string
): Promise<TeacherOptionRow[]> {
  const supabase = createClient();
  const { data } = await supabase.rpc("class_member_candidates", { cls: classId });
  return ((data as Array<Record<string, unknown>> | null) ?? []).map((r) => ({
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "학생"),
  }));
}

export async function addMemberToClass(
  classId: string,
  userId: string
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc("add_class_member", {
    cls: classId,
    target: userId,
  });
  if (error) return error.message;
  await writeAdminAuditLog("class.member.add", {
    targetClassId: classId,
    targetUserId: userId,
  });
  return null;
}

export async function removeMemberFromClass(
  classId: string,
  userId: string
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase
    .from("class_members")
    .delete()
    .eq("class_id", classId)
    .eq("user_id", userId);
  if (error) return error.message;
  await writeAdminAuditLog("class.member.remove", {
    targetClassId: classId,
    targetUserId: userId,
  });
  return null;
}

export async function listApprovedTeachers(): Promise<TeacherOptionRow[]> {
  const supabase = createClient();
  const { data } = await supabase.rpc("list_teachers");
  return ((data as Array<Record<string, unknown>> | null) ?? []).map((r) => ({
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "교사"),
  }));
}

export async function listClassTeachers(classId: string): Promise<TeacherOptionRow[]> {
  const supabase = createClient();
  const { data } = await supabase.rpc("class_teachers_list", { cls: classId });
  return ((data as Array<Record<string, unknown>> | null) ?? []).map((r) => ({
    userId: String(r.user_id),
    email: String(r.email ?? ""),
    name: String(r.display_name ?? r.email ?? "교사"),
  }));
}

export async function assignTeacherToClass(
  classId: string,
  teacherId: string
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc("assign_teacher", {
    cls: classId,
    teacher: teacherId,
  });
  if (error) return error.message;
  await writeAdminAuditLog("class.teacher.assign", {
    targetClassId: classId,
    targetUserId: teacherId,
  });
  return null;
}

export async function unassignTeacherFromClass(
  classId: string,
  teacherId: string
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.rpc("unassign_teacher", {
    cls: classId,
    teacher: teacherId,
  });
  if (error) return error.message;
  await writeAdminAuditLog("class.teacher.unassign", {
    targetClassId: classId,
    targetUserId: teacherId,
  });
  return null;
}

export async function listMembersProgress(
  memberIds: readonly string[]
): Promise<Map<string, Set<string>>> {
  const matrix = new Map<string, Set<string>>();
  if (memberIds.length === 0) return matrix;
  const supabase = createClient();
  const { data } = await supabase
    .from("progress")
    .select("user_id, lesson_id")
    .in("user_id", [...memberIds]);
  for (const row of data ?? []) {
    const uid = String(row.user_id);
    const lid = String(row.lesson_id);
    let set = matrix.get(uid);
    if (!set) {
      set = new Set<string>();
      matrix.set(uid, set);
    }
    set.add(lid);
  }
  return matrix;
}

export async function listFailedCheckStats(
  memberIds: readonly string[]
): Promise<FailedCheckStatRow[]> {
  if (memberIds.length === 0) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("attempts")
    .select("lesson_id, failed_checks")
    .in("user_id", [...memberIds])
    .eq("ok", false)
    .order("created_at", { ascending: false })
    .limit(200);

  const counts = new Map<string, FailedCheckStatRow>();
  for (const row of data ?? []) {
    const lid = String(row.lesson_id);
    const checks = Array.isArray(row.failed_checks)
      ? (row.failed_checks as unknown[])
      : [];
    for (const c of checks) {
      const label = String(c);
      const key = `${lid}::${label}`;
      const cur = counts.get(key);
      counts.set(key, {
        lessonId: lid,
        checkLabel: label,
        failures: (cur?.failures ?? 0) + 1,
      });
    }
  }
  return [...counts.values()].sort((a, b) => b.failures - a.failures).slice(0, 12);
}

export async function resetMemberProgress(userId: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("progress").delete().eq("user_id", userId);
  if (error) return error.message;
  await writeAdminAuditLog("progress.reset", { targetUserId: userId });
  return null;
}

/* -------------------------------------------------------------------------- */
/* 3. Ping9 과제 · 레슨 반별 노출                                             */
/* -------------------------------------------------------------------------- */

export async function listClassAssignments(
  classIds: readonly string[]
): Promise<AssignmentRow[]> {
  if (classIds.length === 0) return [];
  const supabase = createClient();
  const { data } = await supabase
    .from("assignments")
    .select("id, class_id, lesson_id, due_at")
    .in("class_id", [...classIds])
    .order("created_at", { ascending: false });
  return (data ?? []).map((r) => ({
    id: String(r.id),
    classId: String(r.class_id),
    lessonId: String(r.lesson_id),
    dueAt: r.due_at ? String(r.due_at) : null,
  }));
}

export async function upsertClassAssignment(
  classId: string,
  lessonId: string,
  dueAt: string | null
): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("assignments").upsert(
    { class_id: classId, lesson_id: lessonId, due_at: dueAt },
    { onConflict: "class_id,lesson_id" }
  );
  if (error) return error.message;
  await writeAdminAuditLog("assignment.upsert", {
    targetClassId: classId,
    payload: { lessonId, dueAt },
  });
  return null;
}

export async function deleteClassAssignment(id: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("assignments").delete().eq("id", id);
  if (error) return error.message;
  await writeAdminAuditLog("assignment.delete", { payload: { id } });
  return null;
}

export async function listLessonClasses(): Promise<{
  rows: LessonClassRow[];
  error: string | null;
}> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("lesson_classes")
    .select("lesson_id, class_id");
  if (error) return { rows: [], error: error.message };
  return {
    rows: (data ?? []).map((r) => ({
      lessonId: String(r.lesson_id),
      classId: String(r.class_id),
    })),
    error: null,
  };
}

export async function toggleLessonClass(
  lessonId: string,
  classId: string,
  on: boolean
): Promise<string | null> {
  const supabase = createClient();
  const res = on
    ? await supabase
        .from("lesson_classes")
        .upsert({ lesson_id: lessonId, class_id: classId })
    : await supabase
        .from("lesson_classes")
        .delete()
        .eq("lesson_id", lessonId)
        .eq("class_id", classId);
  if (res.error) return res.error.message;
  await writeAdminAuditLog("lesson.toggle", {
    targetClassId: classId,
    payload: { lessonId, on },
  });
  return null;
}

/* -------------------------------------------------------------------------- */
/* 4. 소통: 공지사항 & Q&A                                                    */
/* -------------------------------------------------------------------------- */

export async function listNotices(): Promise<{
  items: NoticeRow[];
  error: string | null;
}> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("notices")
    .select("id, scope, class_id, title, body, author_id, created_at, classes(name)")
    .order("created_at", { ascending: false });
  if (error) return { items: [], error: error.message };
  const items = (data ?? []).map((row) => {
    const raw = row.classes as unknown;
    const cls = (Array.isArray(raw) ? raw[0] : raw) as { name: string } | null | undefined;
    return {
      id: String(row.id),
      scope: row.scope as NoticeScope,
      classId: row.class_id ? String(row.class_id) : null,
      className: cls?.name ? String(cls.name) : null,
      title: String(row.title),
      body: String(row.body),
      authorId: row.author_id ? String(row.author_id) : null,
      createdAt: String(row.created_at),
    };
  });
  return { items, error: null };
}

export async function createNotice(
  scope: NoticeScope,
  classId: string | null,
  title: string,
  body: string
): Promise<string | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "로그인이 필요합니다.";
  const { error } = await supabase.from("notices").insert({
    scope,
    class_id: scope === "class" ? classId : null,
    title: title.trim(),
    body: body.trim(),
    author_id: user.id,
  });
  if (error) return error.message;
  await writeAdminAuditLog("notice.create", {
    targetClassId: scope === "class" ? classId : null,
    payload: { scope, title: title.trim() },
  });
  return null;
}

export async function deleteNotice(id: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("notices").delete().eq("id", id);
  return error ? error.message : null;
}

export async function listQnaPosts(): Promise<{
  items: QnaPostRow[];
  error: string | null;
}> {
  const supabase = createClient();
  const postsRes = await supabase
    .from("qna_posts")
    .select("id, user_id, author_name, title, body, created_at")
    .order("created_at", { ascending: false });
  if (postsRes.error) return { items: [], error: postsRes.error.message };
  const commentsRes = await supabase.from("qna_comments").select("post_id");
  const counts = new Map<string, number>();
  for (const row of commentsRes.data ?? []) {
    const pid = String(row.post_id);
    counts.set(pid, (counts.get(pid) ?? 0) + 1);
  }
  return {
    items: (postsRes.data ?? []).map((row) => ({
      id: String(row.id),
      authorId: String(row.user_id),
      authorName: String(row.author_name ?? "학생"),
      title: String(row.title),
      body: String(row.body),
      createdAt: String(row.created_at),
      answers: counts.get(String(row.id)) ?? 0,
    })),
    error: null,
  };
}

export async function listQnaComments(postId: string): Promise<QnaCommentRow[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("qna_comments")
    .select("id, user_id, author_name, body, created_at, parent_id")
    .eq("post_id", postId)
    .order("created_at", { ascending: true });
  return (data ?? []).map((row) => ({
    id: String(row.id),
    authorId: String(row.user_id),
    authorName: String(row.author_name ?? "관리자"),
    body: String(row.body),
    createdAt: String(row.created_at),
    parentId: row.parent_id ? String(row.parent_id) : null,
  }));
}

export async function createQnaComment(
  postId: string,
  body: string,
  parentId: string | null = null
): Promise<string | null> {
  const trimmed = body.trim();
  if (!trimmed) return "답변 내용을 입력해 주세요.";
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "로그인이 필요합니다.";
  const authorName =
    (user.user_metadata?.display_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "관리자";
  const { error } = await supabase.from("qna_comments").insert({
    post_id: postId,
    user_id: user.id,
    author_name: authorName,
    body: trimmed,
    parent_id: parentId,
  });
  return error ? error.message : null;
}

export async function deleteQnaPost(id: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("qna_posts").delete().eq("id", id);
  return error ? error.message : null;
}

export async function deleteQnaComment(id: string): Promise<string | null> {
  const supabase = createClient();
  const { error } = await supabase.from("qna_comments").delete().eq("id", id);
  return error ? error.message : null;
}

export async function getSignupApprovalRequired(): Promise<boolean> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("get_signup_approval_required");
  if (error) return false;
  return Boolean(data);
}

export async function setSignupApprovalRequired(
  enabled: boolean
): Promise<{ enabled: boolean; error: string | null }> {
  const supabase = createClient();
  const { data, error } = await supabase.rpc("set_signup_approval_required", {
    enabled,
  });
  if (error) {
    return { enabled: !enabled, error: error.message };
  }
  return { enabled: Boolean(data), error: null };
}

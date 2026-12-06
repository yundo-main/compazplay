// 교사 대시보드 (`#/dashboard`, role=teacher) — 반 관리·학생 진도표·과제·막힘 분석.
// 학생 대시보드와 같은 스타일, 진도 데이터는 RLS 아래 반 멤버 것만 읽는다.

import type { Lesson } from "@ping9/edu-core";
import { useEffect, useState } from "react";
import type { EduSession } from "./auth";
import {
  adminUsers,
  assignTeacher,
  changeRole,
  classTeachers,
  createAssignment,
  createClass,
  decideStudentRequest,
  failedCheckStats,
  listApprovedTeachers,
  listAssignments,
  listLessonClasses,
  listMembers,
  addClassMember,
  adminSetDisplayName,
  adminWithdrawUser,
  classMemberCandidates,
  listTeachingClasses,
  pendingStudentRequests,
  progressOfMembers,
  removeAssignment,
  removeMember,
  renameClass,
  resetStudentProgress,
  setLessonClass,
  studentFailedStats,
  unassignTeacher,
  type Assignment,
  type ClassMember,
  type EduClass,
  type FailedCheckStat,
  type LessonClassRow,
  type ProgressMatrix,
  type AdminUser,
  type TeacherInfo,
  type TeacherRequest,
} from "./classes";
import { ADV_ORDER, IP_ORDER, LAYER_ORDER, LEVEL_LABELS, LEVEL_ORDER, PROTOCOL_ORDER, UNIT_ORDER, UNIT_TITLES } from "./lesson-list";
import { BaseConverter } from "./base-converter";
import { NoticeSection } from "./notices";
import { EduShell, teacherNav } from "./shell";
import { QnaBoard } from "./qna";
import { WithdrawButton } from "./withdraw";
import { CalendarSection } from "./calendar";
import { ThemePick } from "./theme-pick";

/** 레슨 제목을 "짧은 이름"과 "—" 뒤 부제로 나눈다 — 노출 레슨 정사각 카드의 개행용 (E6.141) */
function mainTitle(title: string): string {
  const dash = title.indexOf(" — ");
  return dash < 0 ? title : title.slice(0, dash);
}
function subTitle(title: string): string | undefined {
  const dash = title.indexOf(" — ");
  return dash < 0 ? undefined : title.slice(dash + 3);
}

function lessonTitle(lessons: readonly Lesson[], id: string): string {
  return lessons.find((lesson) => lesson.id === id)?.title ?? id;
}

/** 진도표 열 번호 — "N1-1"처럼 단원 약호+단원 내 번호 (E6.92) */
function lessonNo(lesson: Lesson): string {
  const short = (UNIT_TITLES[lesson.unit] ?? lesson.unit).split(" ")[0]!;
  return `${short}-${lesson.order}`;
}

/** 진도표 열 순서 — 일반→계층→응용 단원 순, 단원 안에선 order 순 */
function lessonSortKey(unitSeq: ReadonlyMap<string, number>, lesson: Lesson): number {
  return (unitSeq.get(lesson.unit) ?? 999) * 100 + lesson.order;
}

export function TeacherDashboard({ session, lessons, section, onSignOut }: {
  readonly session: EduSession;
  readonly lessons: readonly Lesson[];
  /** 사이드바가 요청한 대시보드 섹션 (`#/dashboard@<섹션>`) — 없으면 맨 위 */
  readonly section?: string;
  readonly onSignOut: () => void;
}) {
  const [classes, setClasses] = useState<EduClass[]>([]);
  const [selected, setSelected] = useState<EduClass | null>(null);
  const [members, setMembers] = useState<ClassMember[]>([]);
  const [matrix, setMatrix] = useState<ProgressMatrix>(new Map());
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [blocked, setBlocked] = useState<FailedCheckStat[]>([]);
  const [newClassName, setNewClassName] = useState("");
  const [assignLesson, setAssignLesson] = useState("");
  const [assignDue, setAssignDue] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  // 학생 신청 대기 목록 — 승인 메뉴에서만 가져온다. 교사+관리자가 본다 (E6.38)
  const [studentRequests, setStudentRequests] = useState<TeacherRequest[]>([]);
  // 반 관리 — 이름 변경·교사 배정(관리자)·학생 상세 (E6.39)
  const [renameValue, setRenameValue] = useState("");
  const [teachers, setTeachers] = useState<TeacherInfo[]>([]);
  const [assigned, setAssigned] = useState<TeacherInfo[]>([]);
  // 반 직접 배정 후보 — 반을 열 때 불러온다 (E6.124)
  const [memberCandidates, setMemberCandidates] = useState<TeacherInfo[]>([]);
  const [detail, setDetail] = useState<ClassMember | null>(null);
  const [detailStats, setDetailStats] = useState<FailedCheckStat[]>([]);
  const [allUsers, setAllUsers] = useState<AdminUser[] | null>(null);
  // 사용자 이름 인라인 수정 — 수정 중인 userId와 입력값 (E6.122)
  const [renameTarget, setRenameTarget] = useState<string | null>(null);
  const [userRename, setUserRename] = useState("");
  // admin_users RPC 실패(마이그레이션 미실행)면 true — 조용한 빈 화면 대신 안내를 보인다
  const [usersFailed, setUsersFailed] = useState(false);
  // 반별 노출 레슨 — null이면 lesson_classes 테이블 없음. 관리자만 관리한다 (E6.82, E6.88)
  const [lessonRows, setLessonRows] = useState<LessonClassRow[] | null>(null);
  const [lessonNote, setLessonNote] = useState<string | null>(null);
  // 노출 레슨 목록의 트랙 탭 — 레슨 목록(#/lessons)과 같은 분류 (E6.88)
  const [pickTrack, setPickTrack] = useState<"all" | "general" | "layers" | "protocols" | "ipaddr" | "advanced" | "levels">("all");
  const isAdmin = session.role === "admin";

  const refreshClasses = async () => setClasses(await listTeachingClasses(session));
  useEffect(() => { void refreshClasses(); }, [session]);
  useEffect(() => {
    if (!isAdmin) return;
    void listLessonClasses().then(setLessonRows);
  }, [isAdmin, section]);
  useEffect(() => {
    if ((section === "users" || section === "approve" || section === "admin") && isAdmin) {
      void adminUsers().then((list) => {
        if (list === null) setUsersFailed(true);
        else { setAllUsers(list); setUsersFailed(false); }
      });
    }
    if (section !== "approve" && section !== "admin" && !(section === "users" && isAdmin)) return;
    void pendingStudentRequests().then(setStudentRequests);
  }, [section, session]);

  const decide = async (id: string, approve: boolean) => {
    setMessage(await decideStudentRequest(id, approve));
    setStudentRequests(await pendingStudentRequests());
    if (session.role === "admin") setAllUsers((await adminUsers()) ?? allUsers);
  };

  // 사용자 목록의 반 배정 — 행 드롭다운에서 반을 고르면 바로 넣는다 (E6.125)
  const assignToClass = async (userId: string, classId: string) => {
    setMessage(await addClassMember(classId, userId) ?? "반에 넣었어요");
    setAllUsers((await adminUsers()) ?? allUsers);
  };

  const saveUserName = async (userId: string) => {
    const error = await adminSetDisplayName(userId, userRename);
    setMessage(error ?? "이름을 바꿨어요");
    setRenameTarget(null);
    if (error === null) setAllUsers((await adminUsers()) ?? allUsers);
  };

  // 학생 이름 변경 — 진도표 행과 상세 패널 양쪽에서 쓴다. 교사는 자기 반 학생만 (E6.122)
  const saveMemberName = async (member: ClassMember) => {
    if (selected === null) return;
    const error = await adminSetDisplayName(member.userId, userRename);
    setMessage(error ?? "이름을 바꿨어요");
    setRenameTarget(null);
    if (error === null) {
      const memberList = await listMembers(selected.id);
      setMembers(memberList);
      const fresh = memberList.find((m) => m.userId === member.userId);
      if (fresh !== undefined && detail?.userId === member.userId) setDetail(fresh);
    }
  };

  const setRole = async (userId: string, role: "teacher" | "student" | "admin" | "demote-admin") => {
    if (role === "demote-admin" && !window.confirm("관리자 권한을 해제할까요?")) return;
    setMessage(await changeRole(userId, role) ?? "역할을 바꿨어요");
    setAllUsers((await adminUsers()) ?? allUsers);
    setStudentRequests(await pendingStudentRequests());
  };

  // 관리자 강제 탈퇴 — 유예 없이 즉시 삭제된다 (E6.132)
  const withdrawUser = async (u: AdminUser) => {
    if (!window.confirm(`${u.displayName}을(를) 즉시 탈퇴시킬까요? 계정과 데이터가 바로 삭제되고 되돌릴 수 없어요`)) return;
    setMessage(await adminWithdrawUser(u.userId) ?? "탈퇴시켰어요");
    setAllUsers((await adminUsers()) ?? allUsers);
  };

  // 등급 버튼 — 역할마다 가능한 변경만 보인다, 본인 행엔 버튼 없음 (E6.39)
  const roleButtons = (u: AdminUser) => {
    if (u.userId === session.id) return <span className="edu-chip-sub">나</span>;
    return (
      <>
        {u.role !== "teacher" && u.role !== "admin" && (
          <button type="button" className="edu-btn edu-role-btn edu-role-up" onClick={() => void setRole(u.userId, "teacher")}>▲ 교사로</button>
        )}
        {u.role === "teacher" && (
          <button type="button" className="edu-btn edu-role-btn" onClick={() => void setRole(u.userId, "student")}>▼ 학생으로</button>
        )}
        {u.role !== "admin" && (
          <button type="button" className="edu-btn edu-role-btn edu-role-admin" onClick={() => void setRole(u.userId, "admin")}>★ 관리자로</button>
        )}
        {u.role === "admin" && (
          <button type="button" className="edu-btn edu-role-btn edu-role-danger" onClick={() => void setRole(u.userId, "demote-admin")}>✕ 해제</button>
        )}
      </>
    );
  };

  const requestList = (list: TeacherRequest[]) => list.length === 0 ? (
    <p className="edu-note">대기 중인 신청이 없어요</p>
  ) : (
    <ul className="edu-lessons">
      {list.map((req) => (
        <li key={req.id} className="edu-lesson-row">
          <span className="edu-mark">○</span>
          <span>{req.displayName}{req.email !== "" ? ` (${req.email})` : ""}</span>
          <span className="edu-when">
            {new Date(req.createdAt).toLocaleDateString("ko-KR")}{" "}
            <button type="button" className="edu-link-btn" onClick={() => void decide(req.id, true)}>승인</button>
            {" "}
            <button type="button" className="edu-link-btn" onClick={() => void decide(req.id, false)}>거절</button>
          </span>
        </li>
      ))}
    </ul>
  );

  const openClass = async (cls: EduClass) => {
    setSelected(cls);
    setDetail(null);
    setRenameValue(cls.name);
    const memberList = await listMembers(cls.id);
    setMembers(memberList);
    setMemberCandidates(await classMemberCandidates(cls.id));
    const ids = memberList.map((member) => member.userId);
    setMatrix(await progressOfMembers(ids));
    setAssignments(await listAssignments([cls.id]));
    setBlocked(await failedCheckStats(ids));
    if (isAdmin) {
      setAssigned(await classTeachers(cls.id));
      setTeachers(await listApprovedTeachers());
    }
  };

  // 학생 상세 — 진도 행을 누르면 그 학생의 성취도 패널이 열린다 (E6.39)
  const openStudent = async (member: ClassMember) => {
    setDetail(member);
    setDetailStats(await studentFailedStats(member.userId));
  };

  const rename = async () => {
    if (selected === null) return;
    setMessage(await renameClass(selected.id, renameValue));
    void refreshClasses();
    setSelected({ ...selected, name: renameValue.trim() });
  };

  const toggleAssign = async (teacherId: string, assign: boolean) => {
    if (selected === null) return;
    setMessage(await (assign ? assignTeacher(selected.id, teacherId) : unassignTeacher(selected.id, teacherId)));
    setAssigned(await classTeachers(selected.id));
  };

  /** 이 레슨이 선택된 반에 보이는가 — 제한 행이 없으면 전체 공개라 보임 */
  const lessonVisibleTo = (lessonId: string, classId: string) => {
    const allowed = new Set((lessonRows ?? []).filter((row) => row.lessonId === lessonId).map((row) => row.classId));
    return allowed.size === 0 || allowed.has(classId);
  };

  /** 반에 대한 레슨 노출을 실제로 반영한다 — lesson_classes 행을 맞춰 넣는다 (E6.88) */
  const applyLessonVisible = async (lessonId: string, classId: string, on: boolean): Promise<string | null> => {
    const allowed = new Set((lessonRows ?? []).filter((row) => row.lessonId === lessonId).map((row) => row.classId));
    const visible = allowed.size === 0 || allowed.has(classId);
    if (on === visible) return null;
    let err: string | null = null;
    if (!on) {
      if (allowed.size === 0) {
        // 전체 공개 → 이 반만 빼고 나머지 반 전부를 허용 목록으로
        for (const cls of classes) {
          if (cls.id === classId) continue;
          err ??= await setLessonClass(lessonId, cls.id, true);
        }
      } else {
        err = await setLessonClass(lessonId, classId, false);
      }
    } else {
      err = await setLessonClass(lessonId, classId, true);
      // 모든 반이 허용됐으면 행을 지워 전체 공개로 되돌린다
      if (err === null && allowed.size + 1 === classes.length) {
        for (const id of allowed) err ??= await setLessonClass(lessonId, id, false);
        err ??= await setLessonClass(lessonId, classId, false);
      }
    }
    return err;
  };

  const toggleLessonForClass = async (lessonId: string) => {
    if (selected === null || lessonRows === null) return;
    setLessonNote((await applyLessonVisible(lessonId, selected.id, !lessonVisibleTo(lessonId, selected.id)))
      ?? "노출 설정을 저장했어요");
    setLessonRows(await listLessonClasses());
  };

  /** 현재 탭에 보이는 레슨 전체를 이 반에 켜거나 끈다 (E6.89) */
  const toggleTrackForClass = async (on: boolean) => {
    if (selected === null || lessonRows === null) return;
    const ids = [...new Set(pickGroups.flatMap((group) => group.list.map((lesson) => lesson.id)))];
    let err: string | null = null;
    for (const id of ids) err ??= await applyLessonVisible(id, selected.id, on);
    setLessonNote(err ?? `${ids.length}개 레슨의 노출을 저장했어요`);
    setLessonRows(await listLessonClasses());
  };

  const resetProgress = async () => {
    if (detail === null || selected === null) return;
    if (!window.confirm(`${detail.displayName}의 진도를 전부 초기화할까요?`)) return;
    setMessage(await resetStudentProgress(detail.userId));
    setMatrix(await progressOfMembers(members.map((m) => m.userId)));
  };

  // 직접 배정 — 후보 드롭다운에서 고르면 바로 넣는다 (E6.124)
  const addMember = async (userId: string) => {
    if (selected === null) return;
    setMessage(await addClassMember(selected.id, userId) ?? "학생을 반에 넣었어요");
    await openClass(selected);
  };

  const kickMember = async () => {
    if (detail === null || selected === null) return;
    if (!window.confirm(`${detail.displayName}을(를) ${selected.name}에서 제거할까요?`)) return;
    setMessage(await removeMember(selected.id, detail.userId));
    setDetail(null);
    await openClass(selected);
  };

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setMessage("참가 코드를 복사했어요");
    } catch {
      setMessage("복사가 막혔어요 — 코드를 직접 적어 주세요");
    }
  };

  const addClass = async () => {
    const error = await createClass(session, newClassName.trim());
    setMessage(error);
    if (error === null) { setNewClassName(""); void refreshClasses(); }
  };

  const addAssignment = async () => {
    if (selected === null || assignLesson === "") return;
    const error = await createAssignment(selected.id, assignLesson, assignDue === "" ? null : new Date(assignDue).toISOString());
    setMessage(error);
    if (error === null) {
      setAssignLesson("");
      setAssignDue("");
      setAssignments(await listAssignments([selected.id]));
    }
  };

  const doneCount = members.filter((member) => matrix.get(member.userId)?.size).length;
  // 진도표의 단원 열 순서 — 일반→계층→응용 (E6.92)
  const matrixUnitSeq = new Map([...UNIT_ORDER, ...LAYER_ORDER, "p1-app"].map((u, i) => [u, i]));

  // 섹션별 조각 — 사이드바 메뉴마다 독립 화면으로 재사용한다 (E6.27)
  const classList = (
    <ul className="edu-lessons">
      {classes.map((cls) => (
        <li key={cls.id} className="edu-lesson-row">
          <span className={`edu-mark${selected?.id === cls.id ? " done" : ""}`}>{selected?.id === cls.id ? "●" : "○"}</span>
          <button type="button" onClick={() => void openClass(cls)}>{cls.name}</button>
          <span className="edu-when">코드 <code className="edu-code">{cls.joinCode}</code>{" "}
            <button type="button" className="edu-link-btn has-tip" onClick={() => void copyCode(cls.joinCode)}>복사<i className="tb-tip" role="tooltip">참가 코드를 클립보드에 복사합니다</i></button>
            {" "}· 학생 {cls.memberCount}명</span>
        </li>
      ))}
    </ul>
  );
  const matrixSec = selected !== null && (
    <div className="edu-sec">
      <div className="edu-unit-head">
        <b className="edu-eyebrow">{selected.name} — 학생 진도표</b>
        <span className="edu-chip-sub">참가 코드 <code className="edu-code">{selected.joinCode}</code></span>
      </div>
      <section className="edu-card">
        {members.length === 0 ? (
          <p className="edu-note">아직 학생이 없어요 — 참가 코드를 나눠 주세요</p>
        ) : (
          <div className="edu-matrix-wrap">
            <table className="edu-matrix">
              <thead>
                <tr>
                  <th>학생</th>
                  {[...lessons].sort((a, b) => lessonSortKey(matrixUnitSeq, a) - lessonSortKey(matrixUnitSeq, b)).map((lesson) => (
                    <th key={lesson.id}>
                      <span className="edu-tip">
                        {lessonNo(lesson)}
                        <span className="edu-tip-body">
                          <b>{lesson.title}</b>
                          {lesson.summary !== undefined && <small>{lesson.summary}</small>}
                        </span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.userId}>
                    <td>
                      {renameTarget === member.userId ? (
                        <span className="edu-join-row">
                          <input value={userRename} maxLength={40} onChange={(event) => setUserRename(event.target.value)} />
                          <button type="button" className="edu-btn-pop" disabled={userRename.trim() === ""} onClick={() => void saveMemberName(member)}>변경</button>
                          <button type="button" className="edu-btn" onClick={() => setRenameTarget(null)}>취소</button>
                        </span>
                      ) : (
                        <>
                          <button type="button" className="edu-link-btn" onClick={() => void openStudent(member)}>{member.displayName}</button>
                          {" "}<button type="button" className="edu-icon-btn has-tip" onClick={() => { setRenameTarget(member.userId); setUserRename(member.displayName); }}>✎<i className="tb-tip" role="tooltip">이 학생의 표시 이름을 바꿉니다</i></button>
                        </>
                      )}
                    </td>
                    {[...lessons].sort((a, b) => lessonSortKey(matrixUnitSeq, a) - lessonSortKey(matrixUnitSeq, b)).map((lesson) => (
                      <td key={lesson.id} className={matrix.get(member.userId)?.has(lesson.id) ? "ok" : ""}>
                        {matrix.get(member.userId)?.has(lesson.id) ? "✓" : "·"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {memberCandidates.length > 0 && (
          <div className="edu-join-row">
            <select defaultValue="" onChange={(event) => { const id = event.target.value; event.target.value = ""; if (id !== "") void addMember(id); }}>
              <option value="" disabled>학생 추가…</option>
              {memberCandidates.map((c) => (
                <option key={c.userId} value={c.userId}>{c.displayName}</option>
              ))}
            </select>
            <span className="edu-chip-sub">참가 코드 없이 바로 넣어요</span>
          </div>
        )}
      </section>
    </div>
  );
  // 반 관리 — 이름 변경·교사 배정·노출 레슨 체크 (E6.39·E6.88). 노출 체크는 관리자만
  const lessonsByUnit = new Map<string, Lesson[]>();
  for (const lesson of [...lessons].sort((a, b) => a.order - b.order)) {
    const group = lessonsByUnit.get(lesson.unit) ?? [];
    group.push(lesson);
    lessonsByUnit.set(lesson.unit, group);
  }
  // 노출 레슨의 트랙별 그룹 — 레슨 목록의 탭 분류를 그대로 쓴다 (E6.88)
  const lessonsOfUnits = (units: readonly string[]) =>
    units.map((unit) => ({ title: UNIT_TITLES[unit] ?? unit, list: lessonsByUnit.get(unit) ?? [] }))
      .filter((group) => group.list.length > 0);
  const pickGroups: { title: string; list: Lesson[] }[] =
    pickTrack === "general" ? lessonsOfUnits(UNIT_ORDER)
    : pickTrack === "layers" ? lessonsOfUnits(LAYER_ORDER)
    : pickTrack === "advanced" ? lessonsOfUnits(ADV_ORDER)
    : pickTrack === "ipaddr" ? (() => {
        const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
        const list = IP_ORDER.map((id) => byId.get(id)).filter((lesson): lesson is Lesson => lesson !== undefined);
        return list.length === 0 ? [] : [{ title: "IP 주소", list }];
      })()
    : pickTrack === "levels" ? LEVEL_ORDER.map((level) => ({
        title: LEVEL_LABELS[level] ?? level,
        list: lessons.filter((lesson) => lesson.level === level).slice().sort((a, b) => a.order - b.order),
      })).filter((group) => group.list.length > 0)
    : pickTrack === "protocols" ? PROTOCOL_ORDER.map((tag) => ({
        title: tag,
        list: lessons.filter((lesson) => (lesson.tags ?? []).includes(tag)),
      })).filter((group) => group.list.length > 0)
    : [...lessonsByUnit.entries()].map(([unit, list]) => ({ title: UNIT_TITLES[unit] ?? unit, list }));
  const manageSec = selected !== null && (
    <div className="edu-sec">
      <b className="edu-eyebrow">{selected.name} — 반 설정</b>
      <section className="edu-card">
        <b className="edu-card-title">이름</b>
        <div className="edu-join-row">
          <input value={renameValue} maxLength={60} onChange={(event) => setRenameValue(event.target.value)} />
          <button type="button" className="edu-btn-pop" disabled={renameValue.trim() === "" || renameValue.trim() === selected.name} onClick={() => void rename()}>이름 변경</button>
        </div>
        {isAdmin && (
          <>
            <b className="edu-card-title">배정된 교사</b>
            {assigned.length === 0 && <p className="edu-note">배정된 교사가 없어요</p>}
            {assigned.length > 0 && (
              <ul className="edu-lessons">
                {assigned.map((t) => (
                  <li key={t.userId} className="edu-lesson-row">
                    <span className="edu-mark">●</span>
                    <span>{t.displayName}</span>
                    <span className="edu-when">
                      <button type="button" className="edu-link-btn" onClick={() => void toggleAssign(t.userId, false)}>배정 해제</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="edu-join-row">
              <select defaultValue="" onChange={(event) => { const id = event.target.value; event.target.value = ""; if (id !== "") void toggleAssign(id, true); }}>
                <option value="" disabled>교사 배정…</option>
                {teachers.filter((t) => !assigned.some((a) => a.userId === t.userId)).map((t) => (
                  <option key={t.userId} value={t.userId}>{t.displayName}</option>
                ))}
              </select>
            </div>
          </>
        )}
      </section>
    </div>
  );
  // 노출 레슨 — 반 설정에서 분리한 독립 섹션, 관리자만 (E6.88·E6.123)
  const visibleCount = selected === null ? 0 : lessons.filter((lesson) => lessonVisibleTo(lesson.id, selected.id)).length;
  const exposeSec = selected !== null && isAdmin && (
    <div className="edu-sec">
      <div className="edu-unit-head">
        <b className="edu-eyebrow">{selected.name} — 노출 레슨</b>
        <span className="edu-chip-sub">{visibleCount} / {lessons.length}개 노출</span>
      </div>
      <section className="edu-card">
        {lessonRows === null ? (
          <p className="edu-note edu-note-err">레슨-반 표를 못 불러왔어요 — Supabase에서 <code>edu/db/lesson-classes.sql</code>을 실행했는지 확인해 주세요</p>
        ) : (
          <>
            <p className="edu-note">체크한 레슨만 이 반 학생에게 보여요 — 전부 체크하면 전체 공개와 같아요</p>
            <div className="edu-tabs edu-track-tabs" role="tablist">
              {([["all", "전체"], ["general", "일반"], ["levels", "단계별"], ["layers", "네트워크 모델"], ["protocols", "프로토콜"], ["ipaddr", "IP 주소"], ["advanced", "심화"]] as const).map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={pickTrack === key}
                  className={`edu-tab edu-tab-track${pickTrack === key ? " on" : ""}`}
                  onClick={() => setPickTrack(key)}>
                  {label}
                </button>
              ))}
            </div>
            {(() => {
              const ids = [...new Set(pickGroups.flatMap((group) => group.list.map((lesson) => lesson.id)))];
              const allOn = ids.length > 0 && ids.every((id) => lessonVisibleTo(id, selected.id));
              return (
                <label className="edu-check edu-check-all">
                  <input type="checkbox" checked={allOn}
                    onChange={(event) => void toggleTrackForClass(event.target.checked)} />
                  <span>이 탭 전체 {ids.length}개 {allOn ? "켜짐" : "일괄 켜기"}</span>
                </label>
              );
            })()}
            {pickGroups.map((group) => (
              <div key={`${pickTrack}|${group.title}`}>
                <b className="edu-card-title edu-card-sub">{group.title}</b>
                <div className="edu-pickgrid">
                  {group.list.map((lesson) => {
                    const on = lessonVisibleTo(lesson.id, selected.id);
                    return (
                      <button key={lesson.id} type="button" className={`edu-pick edu-pick-square${on ? " on" : ""}`}
                        title={lesson.summary ?? lesson.title}
                        onClick={() => void toggleLessonForClass(lesson.id)}>
                        <i className="edu-pick-mark">{on ? "✓" : "·"}</i>
                        <span>{mainTitle(lesson.title)}</span>
                        {subTitle(lesson.title) !== undefined && <i className="edu-pick-sub">{subTitle(lesson.title)}</i>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {lessonNote !== null && <p className="edu-note">{lessonNote}</p>}
          </>
        )}
      </section>
    </div>
  );
  // 학생별 성취도 — 통과 수·막힌 조건 + 진도 초기화·반에서 제거 (E6.39)
  const detailSec = detail !== null && selected !== null && (
    <>
    <div className="edu-sec">
      <b className="edu-eyebrow">{detail.displayName} — 성취도</b>
      <section className="edu-card">
        <p className="edu-note">통과 {matrix.get(detail.userId)?.size ?? 0}개 / {lessons.length}개 레슨</p>
        {detailStats.length > 0 && (
          <ul className="edu-lessons">
            {detailStats.slice(0, 6).map((stat) => (
              <li key={`${stat.lessonId}|${stat.label}`} className="edu-lesson-row">
                <span className="edu-mark bad">✗</span>
                <span>{lessonTitle(lessons, stat.lessonId)} — {stat.label}</span>
                <span className="edu-when">{stat.count}회</span>
              </li>
            ))}
          </ul>
        )}
        <div className="edu-join-row">
          {renameTarget === detail.userId ? (
            <>
              <input value={userRename} maxLength={40} onChange={(event) => setUserRename(event.target.value)} />
              <button type="button" className="edu-btn-pop" disabled={userRename.trim() === ""} onClick={() => void saveMemberName(detail)}>변경</button>
              <button type="button" className="edu-btn" onClick={() => setRenameTarget(null)}>취소</button>
            </>
          ) : (
            <button type="button" className="edu-link-btn" onClick={() => { setRenameTarget(detail.userId); setUserRename(detail.displayName); }}>이름 변경</button>
          )}
          <button type="button" className="edu-link-btn edu-link-danger" onClick={() => void resetProgress()}>진도 초기화</button>
          <button type="button" className="edu-link-btn edu-link-danger" onClick={() => void kickMember()}>반에서 제거</button>
          <button type="button" className="edu-ghost" onClick={() => setDetail(null)}>닫기</button>
        </div>
      </section>
    </div>
    {/* 학생의 학습 기록 캘린더 — 교사·관리자가 멤버의 월별 통과·시도를 본다 (E6.140) */}
    <CalendarSection session={session} lessons={lessons} userId={detail.userId} title={`${detail.displayName}의 학습 기록`} />
    </>
  );
  const assignmentsSec = (
    <div className="edu-sec">
      <b className="edu-eyebrow">과제</b>
      <section className="edu-card">
        {selected === null ? (
          <p className="edu-note">반을 먼저 선택하세요 — 내 반 메뉴에서 고를 수 있어요</p>
        ) : (
          <>
            <div className="edu-join-row">
              <select value={assignLesson} onChange={(event) => setAssignLesson(event.target.value)}>
                <option value="">레슨 선택…</option>
                {[...lessons].sort((a, b) => a.order - b.order).map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>{lesson.title}</option>
                ))}
              </select>
              <input type="date" value={assignDue} onChange={(event) => setAssignDue(event.target.value)} />
              <button type="button" className="edu-btn-pop" disabled={assignLesson === ""} onClick={() => void addAssignment()}>내주기</button>
            </div>
            {assignments.length > 0 && (
              <ul className="edu-lessons">
                {assignments.map((assignment) => (
                  <li key={assignment.id} className="edu-lesson-row">
                    <span className="edu-mark">▸</span>
                    <span>{lessonTitle(lessons, assignment.lessonId)}</span>
                    <span className="edu-when">
                      {assignment.dueAt !== null ? `마감 ${new Date(assignment.dueAt).toLocaleDateString("ko-KR")}` : "마감 없음"}
                      {" · "}{members.filter((m) => matrix.get(m.userId)?.has(assignment.lessonId)).length}/{members.length}명 완료
                      {" "}<button type="button" className="edu-link-btn" onClick={() => { if (window.confirm("과제를 삭제할까요?")) void removeAssignment(assignment.id).then(() => openClass(selected)); }}>삭제</button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </div>
  );
  const blockedSec = selected !== null && blocked.length > 0 && (
    <div className="edu-sec">
      <b className="edu-eyebrow">학생들이 막히는 조건</b>
      <section className="edu-card">
        <ul className="edu-lessons">
          {blocked.slice(0, 8).map((stat) => (
            <li key={`${stat.lessonId}|${stat.label}`} className="edu-lesson-row">
              <span className="edu-mark bad">✗</span>
              <span>{lessonTitle(lessons, stat.lessonId)} — {stat.label}</span>
              <span className="edu-when">{stat.count}회</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );

  // 섹션 화면 — 메뉴는 항상 전부 보이고(토글 없음) 선택 항목만 강조, 내용은 그 섹션만
  if (section !== undefined) {
    return (
      <EduShell session={session} nav={section} items={teacherNav(isAdmin)} onSignOut={onSignOut}>
        {section === "classes" && (
            <>
              <div className="edu-sec">
                <b className="edu-eyebrow">{isAdmin ? "전체 반" : "내 반"}</b>
                <section className="edu-card">
                  {classes.length === 0 ? (
                    <p className="edu-note">{isAdmin ? "아직 반이 없어요 — 아래에서 새로 만들 수 있어요" : "배정된 반이 없어요 — 관리자가 반을 배정하면 여기에 떠요"}</p>
                  ) : classList}
                </section>
                {isAdmin && (
                  <section className="edu-card">
                    <div className="edu-join-row">
                      <input placeholder="새 반 이름 (예: 2학년 3반)" value={newClassName} maxLength={60}
                        onChange={(event) => setNewClassName(event.target.value)} />
                      <button type="button" className="edu-btn-pop" disabled={newClassName.trim() === ""} onClick={() => void addClass()}>만들기</button>
                    </div>
                    {message !== null && <p className="edu-note">{message}</p>}
                  </section>
                )}
              </div>
              {manageSec}
              {exposeSec}
              {matrixSec}
              {detailSec}
              {blockedSec}
            </>
          )}
        {section === "assignments" && assignmentsSec}
        {section === "converter" && <BaseConverter />}
        {section === "settings" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">계정</b>
            <section className="edu-card edu-settings">
              <div className="edu-set-row"><span>이메일</span><span>{session.email}</span></div>
              <div className="edu-set-row"><span>역할</span><span>{isAdmin ? "관리자" : "교사"}</span></div>
              <div className="edu-set-row"><span>테마</span><ThemePick /></div>
              <div className="edu-set-row">
                <span>계정</span>
                <button type="button" className="edu-btn-pop" onClick={onSignOut}>로그아웃</button>
              </div>
              <div className="edu-set-row">
                <span>탈퇴</span>
                <WithdrawButton session={session} onDone={onSignOut} />
              </div>
              <p className="edu-note">탈퇴하면 15일 뒤 계정·만든 반·작성 글이 삭제돼요 — 그 전에 로그인하면 복구할 수 있어요</p>
            </section>
          </div>
        )}
        {section === "notices" && <NoticeSection session={session} classes={classes} />}
        {section === "qna" && <QnaBoard session={session} />}
        {(section === "approve" || section === "admin") && (
          <>
            <div className="edu-sec">
              <b className="edu-eyebrow">학생 신청</b>
              <section className="edu-card">
                {requestList(studentRequests)}
              </section>
            </div>
            {session.role === "admin" && (
              <>
                <div className="edu-sec">
                  <b className="edu-eyebrow">역할 변경</b>
                  <section className="edu-card">
                    {usersFailed ? (
                      <p className="edu-note">사용자 목록을 못 불러왔어요 — Supabase에서 <code>edu/db/class-assignment.sql</code>을 실행했는지 확인해 주세요</p>
                    ) : allUsers === null ? (
                      <div className="edu-skel" aria-hidden="true"><i /><i /><i /></div>
                    ) : (
                      <ul className="edu-lessons">
                        {allUsers.map((u) => (
                          <li key={u.userId} className="edu-lesson-row">
                            <span className="edu-mark">{u.role === "admin" ? "★" : u.role === "teacher" ? "●" : u.role === "student" ? "○" : "·"}</span>
                            <span>{u.displayName}{u.email !== "" ? ` (${u.email})` : ""}</span>
                            <span className="edu-when">
                              <i className="edu-level lvl-tag">{u.role === "admin" ? "관리자" : u.role === "teacher" ? "교사" : u.role === "student" ? "학생" : "미승인"}</i>
                              {" "}{roleButtons(u)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="edu-note">역할 버튼으로 바로 바뀝니다 — 교사 임명은 학생 승인도 함께 처리돼요</p>
                  </section>
                </div>
              </>
            )}
            {message !== null && <section className="edu-card"><p className="edu-note">{message}</p></section>}
          </>
        )}
        {section === "users" && isAdmin && (
          <>
            <div className="edu-sec">
              <b className="edu-eyebrow">학생 신청</b>
              <section className="edu-card">
                {requestList(studentRequests)}
              </section>
            </div>
            {usersFailed && <section className="edu-card"><p className="edu-note">사용자 목록을 못 불러왔어요 — Supabase에서 <code>edu/db/class-assignment.sql</code>을 실행했는지 확인해 주세요</p></section>}
            {message !== null && <section className="edu-card"><p className="edu-note">{message}</p></section>}
            {(["admin", "teacher", "student", "unapproved"] as const).map((group) => {
              const title = group === "admin" ? "관리자" : group === "teacher" ? "교사" : group === "student" ? "학생" : "미승인";
              const mark = group === "admin" ? "★" : group === "teacher" ? "●" : group === "student" ? "○" : "·";
              const list = (allUsers ?? []).filter((u) => u.role === group);
              return (
                <div key={group} className="edu-sec">
                  <b className="edu-eyebrow">{title} <span className="edu-chip-sub">{list.length}명</span></b>
                  <section className="edu-card">
                    {list.length === 0 ? (
                      <p className="edu-note">없어요</p>
                    ) : (
                      <ul className="edu-lessons">
                        {list.map((u) => (
                          <li key={u.userId} className="edu-lesson-row">
                            <span className="edu-mark">{mark}</span>
                            {renameTarget === u.userId ? (
                              <span className="edu-join-row">
                                <input value={userRename} maxLength={40} onChange={(event) => setUserRename(event.target.value)} />
                                <button type="button" className="edu-btn-pop" disabled={userRename.trim() === ""} onClick={() => void saveUserName(u.userId)}>변경</button>
                                <button type="button" className="edu-btn" onClick={() => setRenameTarget(null)}>취소</button>
                              </span>
                            ) : (
                              <span>{u.displayName}{u.email !== "" ? ` (${u.email})` : ""}</span>
                            )}
                            <span className="edu-when">
                              {u.classCount > 0 && `반 ${u.classCount}개 `}
                              {u.deleteAfter !== null && (
                                <span className="edu-chip-sub">
                                  탈퇴 예정 D-{Math.max(0, Math.ceil((Date.parse(u.deleteAfter) - Date.now()) / 86_400_000))}
                                </span>
                              )}
                              {u.userId !== session.id && renameTarget !== u.userId && (
                                <button type="button" className="edu-btn edu-role-btn" onClick={() => { setRenameTarget(u.userId); setUserRename(u.displayName); }}>✎ 이름</button>
                              )}
                              {u.userId !== session.id && renameTarget !== u.userId && (
                                <button type="button" className="edu-role-btn edu-role-danger"
                                  onClick={() => void withdrawUser(u)}>탈퇴</button>
                              )}
                              {(u.role === "student" || u.role === "unapproved") && classes.length > 0 && (
                                <select className="edu-select" defaultValue="" title="반에 바로 넣기"
                                  onChange={(event) => { const id = event.target.value; event.target.value = ""; if (id !== "") void assignToClass(u.userId, id); }}>
                                  <option value="" disabled>반 배정…</option>
                                  {classes.map((cls) => (
                                    <option key={cls.id} value={cls.id}>{cls.name}</option>
                                  ))}
                                </select>
                              )}
                              {roleButtons(u)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </div>
              );
            })}
          </>
        )}
      </EduShell>
    );
  }

  return (
    <EduShell session={session} nav="dashboard" items={teacherNav(isAdmin)} onSignOut={onSignOut}>
      <div className="edu-top">
        <div>
          {/* 이름이 역할과 같으면(예: "관리자") 뒤에 역할을 또 붙이지 않는다 (E6.100) */}
          <h1>{session.name}{session.name === (session.role === "admin" ? "관리자" : "선생님") ? "" : session.role === "admin" ? " 관리자" : " 선생님"}</h1>
          <p className="sub">{session.email} · {session.role === "admin" ? "관리자" : "교사"}</p>
        </div>
      </div>

      <div className="edu-chips">
            <div className="edu-sec">
              <b className="edu-eyebrow">내 반</b>
              <div className="edu-chip" data-level="warn">
                <b>{classes.length}개</b>
                <span className="edu-chip-sub">참가 코드로 학생을 초대</span>
              </div>
            </div>
            <div className="edu-sec">
              <b className="edu-eyebrow">진행 중인 학생</b>
              <div className="edu-chip" data-level={doneCount > 0 ? "good" : "warn"}>
                <b>{selected === null ? "-" : `${doneCount} / ${members.length}`}</b>
                <span className="edu-chip-sub">{selected?.name ?? "반을 선택하세요"}</span>
              </div>
            </div>
            <div className="edu-sec">
              <b className="edu-eyebrow">막힌 조건</b>
              <div className="edu-chip" data-level={blocked.length === 0 ? "good" : "bad"}>
                <b>{selected === null ? "-" : `${blocked.length}종`}</b>
                <span className="edu-chip-sub">실패 시도 기준</span>
              </div>
            </div>
          </div>
          <div className="edu-sec">
            <b className="edu-eyebrow">{isAdmin ? "반 만들기" : "내 반"}</b>
            <section className="edu-card">
              {isAdmin && (
                <div className="edu-join-row">
                  <input placeholder="반 이름 (예: 2학년 3반)" value={newClassName} maxLength={60}
                    onChange={(event) => setNewClassName(event.target.value)} />
                  <button type="button" className="edu-btn-pop" disabled={newClassName.trim() === ""} onClick={() => void addClass()}>만들기</button>
                </div>
              )}
              {message !== null && <p className="edu-note">{message}</p>}
              {classes.length === 0 && !isAdmin && <p className="edu-note">배정된 반이 없어요 — 관리자가 반을 배정하면 여기에 떠요</p>}
              {classes.length > 0 && classList}
            </section>
          </div>
          {manageSec}
          {exposeSec}
          {matrixSec}
          {detailSec}
          {selected !== null && assignmentsSec}
          {blockedSec}
    </EduShell>
  );
}

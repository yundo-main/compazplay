// 학생 대시보드 (`#/dashboard`) — 진도·스트릭·과제가 모이는 화면.
// 스타일은 designed-to-scale.vercel.app의 종이 느낌(cream + mono + pop 버튼)을 따른다 (E4.3 개선).

import type { Lesson } from "@ping9/edu-core";
import { useEffect, useState } from "react";
import { updateDisplayName, type EduSession } from "./auth";
import { classLeaderboard, joinClassByCode, listAssignments, listJoinedClasses, listLessonClasses, type Assignment, type EduClass, type LeaderboardEntry, type LessonClassRow } from "./classes";
import { CISCO_TAG, LessonList, lessonPath, UNIT_ORDER, UNIT_TITLES } from "./lesson-list";
import { QnaBoard } from "./qna";
import { EduShell, studentNav } from "./shell";
import { CalendarSection } from "./calendar";
import { LessonCard, LAYER_ORDER, PROTOCOL_ORDER, ADV_ORDER, IP_ORDER } from "./lesson-list";
import { BaseConverter } from "./base-converter";
import { NoticeSection } from "./notices";
import { TopologyThumb } from "./topology-thumb";
import { WithdrawButton } from "./withdraw";
import { ThemePick } from "./theme-pick";
import { AntarcticSlgDashboard } from "./slg-antarctic-dashboard";

/** 마지막 활동일부터 거슬러 올라가는 연속 학습일 */
function streak(passed: ReadonlyMap<string, string>): number {
  const days = new Set([...passed.values()].map((iso) => iso.slice(0, 10)));
  if (days.size === 0) return 0;
  const latest = [...days].sort().at(-1)!;
  let count = 0;
  const cursor = new Date(`${latest}T00:00:00`);
  while (days.has(cursor.toISOString().slice(0, 10))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

/** 최근 7일(오늘 포함)의 학습 도장 — 스트릭 칩의 미니 주간표 */
function weekDots(passed: ReadonlyMap<string, string>): { label: string; active: boolean; today: boolean }[] {
  const days = new Set([...passed.values()].map((iso) => iso.slice(0, 10)));
  const names = ["일", "월", "화", "수", "목", "금", "토"];
  const out = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const active = days.has(d.toISOString().slice(0, 10));
    out.push({ label: names[d.getDay()]!, active, today: i === 0 });
  }
  return out;
}

/** 과제 마감 라벨 — 지남·오늘은 bad, 3일 이내는 warn */
function dueLabel(dueAt: string | null): { text: string; level: "bad" | "warn" | "" } {
  if (dueAt === null) return { text: "마감 없음", level: "" };
  const left = Math.ceil((new Date(dueAt).getTime() - Date.now()) / 86_400_000);
  if (left < 0) return { text: `${-left}일 지남`, level: "bad" };
  if (left === 0) return { text: "오늘 마감", level: "bad" };
  if (left <= 3) return { text: `D-${left} 마감`, level: "warn" };
  return { text: `D-${left} · ${new Date(dueAt).toLocaleDateString("ko-KR")}`, level: "" };
}

export function Dashboard({ session, lessons, passed, onPick, section, onSignOut }: {
  readonly session: EduSession;
  readonly lessons: readonly Lesson[];
  readonly passed: ReadonlyMap<string, string>;
  readonly onPick: (lesson: Lesson) => void;
  /** 사이드바가 요청한 대시보드 섹션 (`#/dashboard@<섹션>`) — 없으면 맨 위 */
  readonly section?: string;
  readonly onSignOut: () => void;
}) {
  const [classes, setClasses] = useState<EduClass[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [joinCode, setJoinCode] = useState("");
  const [joinMessage, setJoinMessage] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState(session.name);
  // 단원별 진도 행 클릭 → 로드맵의 그 단원 팝업을 열고 스크롤하는 신호 (E6.29)
  const [focus, setFocus] = useState<{ unit: string; nonce: number } | null>(null);
  // 주간 학습 목표 (최근 7일 활동 일수 기준) — 브라우저 저장 (E6.30)
  const [weeklyGoal, setWeeklyGoal] = useState(() => {
    const v = Number(localStorage.getItem("ping9-weekly-goal"));
    return v >= 1 && v <= 7 ? v : 3;
  });
  // 레슨별 표시 반 — 레슨 id → 반 id 집합. 없는 레슨은 전체 공개 (E6.74)
  const [lessonClasses, setLessonClasses] = useState<ReadonlyMap<string, ReadonlySet<string>>>(new Map());
  // 반 랭킹 — 반 id → 순위표. null은 RPC 실패(마이그레이션 미적용 등) (E6.36)
  const [boards, setBoards] = useState<Record<string, LeaderboardEntry[] | null>>({});
  // 기본 홈은 남극 SLG 전술 지도 — 원하면 클래식 목록 보기로 토글 가능
  const [classicView, setClassicView] = useState(false);

  // 표시 반 매핑 — 게스트도 읽을 수 있어야 제한 레슨을 걸러낸다
  useEffect(() => {
    void listLessonClasses().then((rows: LessonClassRow[] | null) => {
      const map = new Map<string, Set<string>>();
      for (const row of rows ?? []) {
        const set = map.get(row.lessonId) ?? new Set<string>();
        set.add(row.classId);
        map.set(row.lessonId, set);
      }
      setLessonClasses(map);
    });
  }, []);

  useEffect(() => {
    if (session.guest) return;
    void listJoinedClasses(session).then((list) => {
      setClasses(list);
      void listAssignments(list.map((cls) => cls.id)).then(setAssignments);
    });
  }, [session]);

  // 랭킹 화면에 들어갈 때만 반별 순위표를 가져온다
  useEffect(() => {
    if (section !== "ranking" || session.guest) return;
    for (const cls of classes) {
      void classLeaderboard(cls.id).then((entries) => {
        setBoards((prev) => ({ ...prev, [cls.id]: entries }));
      });
    }
  }, [section, classes, session]);

  const setGoal = (goal: number) => {
    setWeeklyGoal(goal);
    localStorage.setItem("ping9-weekly-goal", String(goal));
  };

  // 반 제한 — 매핑이 있는 레슨은 내 반에 걸린 것만 보인다. 게스트는 반이 없어 제한 레슨이 숨겨진다
  const myClassIds = new Set(classes.map((cls) => cls.id));
  const visibleLessons = lessons.filter((lesson) => {
    // 게스트는 초급 레슨만 본다 — 나머지는 가입 유도 (E6.115)
    if (session.guest && lesson.level !== "beginner") return false;
    const allowed = lessonClasses.get(lesson.id);
    return allowed === undefined || [...allowed].some((id) => myClassIds.has(id));
  });

  const totalPassed = visibleLessons.filter((lesson) => passed.has(lesson.id)).length;
  // 이어서 학습은 학습 경로(난이도→단원→순번) 기준 — 지도의 현재 위치와 같은 레슨을 가리킨다 (E6.138)
  const remaining = lessonPath(visibleLessons).filter((lesson) => !passed.has(lesson.id));
  const resume = remaining[0] ?? null;
  const allDone = visibleLessons.length > 0 && totalPassed === visibleLessons.length;
  const days = streak(passed);
  const week = weekDots(passed);
  const weekActive = week.filter((d) => d.active).length;
  const upcoming = remaining.slice(1, 4);

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setJoinMessage("참가 코드를 복사했어요");
    } catch {
      setJoinMessage("복사가 막혔어요 — 코드를 직접 적어 주세요");
    }
  };

  const join = async () => {
    const error = await joinClassByCode(joinCode);
    setJoinMessage(error ?? "반에 들어갔어요");
    if (error === null) {
      setJoinCode("");
      void listJoinedClasses(session).then(setClasses);
      void listAssignments(classes.map((cls) => cls.id)).then(setAssignments);
    }
  };

  const saveName = async () => {
    setEditingName(false);
    if (name.trim() !== "" && name !== session.name) await updateDisplayName(name);
  };

  // 섹션별 조각 — 사이드바 메뉴마다 독립 화면으로 재사용한다 (E6.27)
  // 연속 학습·주간 목표는 정사각형 타일 — 전체 요약과 이어서 학습 화면이 공유한다 (E6.31)
  const streakTile = (
    <div className="edu-card edu-sq" data-level={days > 0 ? "good" : "warn"}>
      <b className="edu-eyebrow">연속 학습</b>
      <b className="edu-sq-num">{days}<small>일</small></b>
      <div className="edu-week">
        {week.map((d, index) => (
          <span key={index} className="edu-day" title={d.active ? "학습함" : "학습 안 함"}>
            <i className={`edu-dot${d.active ? " on" : ""}${d.today ? " today" : ""}`} />
            <em>{d.label}</em>
          </span>
        ))}
      </div>
      <span className="edu-sq-sub">{days > 0 ? "통과한 날이 이어져요" : "첫 통과를 기록해요"}</span>
    </div>
  );
  const goalTile = (
    <div className="edu-card edu-sq" data-level={weekActive >= weeklyGoal ? "good" : "warn"}>
      <b className="edu-eyebrow">주간 목표</b>
      <b className="edu-sq-num">{weekActive}<small> / {weeklyGoal}회</small></b>
      <div className="edu-bar"><i style={{ width: `${Math.min(100, (weekActive / weeklyGoal) * 100)}%` }} /></div>
      <span className="edu-sq-sub">
        {weekActive >= weeklyGoal ? "목표 달성" : `최근 7일 · 목표까지 ${weeklyGoal - weekActive}회`}
        {" "}
        <label className="edu-goal-set">목표
          <select value={weeklyGoal} onChange={(event) => setGoal(Number(event.target.value))}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}회</option>)}
          </select>
        </label>
      </span>
    </div>
  );
  // 이어서 학습 + 다음 레슨을 한 정사각형 그리드로 — 첫 타일이 지금 할 레슨 (E6.30 후속)
  const learnSec = (
    <div className="edu-sec">
      <b className="edu-eyebrow">{totalPassed === 0 ? "시작하기" : "이어서 학습"}</b>
      <div className="edu-next-grid">
        {resume !== null ? (
          <button type="button" className="edu-card edu-next-card edu-now-card" onClick={() => onPick(resume)}>
            <i className="edu-now-tag">{totalPassed === 0 ? "시작" : "지금"}</i>
            <div className="edu-next-thumb"><TopologyThumb document={resume.startDocument} /></div>
            <div className="edu-next-text">
              <b>{resume.title}</b>
              <span>{UNIT_TITLES[resume.unit] ?? resume.unit}{resume.minutes !== undefined ? ` · ~${resume.minutes}분` : ""}</span>
            </div>
          </button>
        ) : allDone ? (
          session.guest ? (
            <button type="button" className="edu-card edu-unit-card edu-total-card edu-next-card"
              onClick={() => { window.location.hash = "#/signup"; }}>
              <span className="edu-unit-card-top"><b>초급 완주</b></span>
              <span className="edu-total-num">✓</span>
              <span className="edu-unit-card-bottom"><em>가입하면 중급·고급·심화가 열려요</em></span>
            </button>
          ) : (
            <div className="edu-card edu-unit-card edu-total-card">
              <span className="edu-unit-card-top"><b>완주</b></span>
              <span className="edu-total-num">✓</span>
              <span className="edu-unit-card-bottom"><em>모든 레슨 완료</em></span>
            </div>
          )
        ) : null}
        {upcoming.map((lesson) => (
          <button key={lesson.id} type="button" className="edu-card edu-next-card" onClick={() => onPick(lesson)}>
            <div className="edu-next-thumb"><TopologyThumb document={lesson.startDocument} /></div>
            <div className="edu-next-text">
              <b>{lesson.title}</b>
              <span>{UNIT_TITLES[lesson.unit] ?? lesson.unit}{lesson.minutes !== undefined ? ` · ~${lesson.minutes}분` : ""}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
  const assignmentRow = (assignment: Assignment) => {
    const lesson = lessons.find((candidate) => candidate.id === assignment.lessonId);
    const cls = classes.find((candidate) => candidate.id === assignment.classId);
    const done = passed.has(assignment.lessonId);
    const due = dueLabel(assignment.dueAt);
    return (
      <li key={assignment.id} className="edu-lesson-row">
        <span className={`edu-mark${done ? " done" : ""}`}>{done ? "✓" : "○"}</span>
        <button type="button" onClick={() => lesson !== undefined && onPick(lesson)} disabled={lesson === undefined}>
          {lesson?.title ?? assignment.lessonId}
        </button>
        <span className={`edu-due${due.level !== "" ? ` ${due.level}` : ""}`}>{cls !== undefined ? `${cls.name} · ` : ""}{due.text}</span>
      </li>
    );
  };
  const pendingAssignments = assignments.filter((assignment) => !passed.has(assignment.lessonId));
  const doneAssignments = assignments.filter((assignment) => passed.has(assignment.lessonId));
  const assignmentsSec = (
    <div className="edu-sec">
      <b className="edu-eyebrow">과제</b>
      <section className="edu-card">
        {assignments.length === 0 ? (
          <p className="edu-note">내려진 과제가 없어요{classes.length === 0 ? " — 반에 들어가면 과제가 보여요" : ""}</p>
        ) : (
          <>
            {pendingAssignments.length === 0 && <p className="edu-note">남은 과제를 다 끝냈어요</p>}
            <ul className="edu-lessons">
              {pendingAssignments.map(assignmentRow)}
            </ul>
            {doneAssignments.length > 0 && (
              <details className="edu-done-group">
                <summary>완료한 과제 {doneAssignments.length}개</summary>
                <ul className="edu-lessons">
                  {doneAssignments.map(assignmentRow)}
                </ul>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
  // 내 반 — 소속 반 목록(반별 과제 완료 성취도 포함) + 참가 코드 입력 + 전체 성취도 (E6.44)
  const joinSec = !session.guest && (
    <div className="edu-sec">
      <b className="edu-eyebrow">내 반</b>
      <section className="edu-card edu-join">
        <div className="edu-join-row">
          <input placeholder="참가 코드" value={joinCode} maxLength={12}
            onChange={(event) => setJoinCode(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") void join(); }} />
          <button type="button" className="edu-btn-pop" onClick={() => void join()}>참가</button>
        </div>
        {joinMessage !== null && <p className="edu-note">{joinMessage}</p>}
        {classes.length === 0 ? (
          <p className="edu-note">들어간 반이 없어요 — 교사가 준 참가 코드를 입력해 보세요</p>
        ) : (
          <ul className="edu-lessons">
            {classes.map((cls) => {
              const mine = assignments.filter((assignment) => assignment.classId === cls.id);
              const done = mine.filter((assignment) => passed.has(assignment.lessonId)).length;
              return (
                <li key={cls.id} className="edu-lesson-row">
                  <span className="edu-mark">●</span>
                  <span>{cls.name}</span>
                  <span className="edu-when">
                    {mine.length === 0 ? "과제 없음" : `과제 ${done}/${mine.length} 완료`} ·{" "}
                    <code className="edu-code">{cls.joinCode}</code>{" "}
                    <button type="button" className="edu-link-btn has-tip" onClick={() => void copyCode(cls.joinCode)}>복사<i className="tb-tip" role="tooltip">참가 코드를 클립보드에 복사합니다</i></button>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <b className="edu-eyebrow">성취도</b>
      <section className="edu-card edu-settings">
        <div className="edu-set-row"><span>레슨 진도</span><span>{totalPassed} / {visibleLessons.length}개 ({visibleLessons.length === 0 ? 0 : Math.round((totalPassed / visibleLessons.length) * 100)}%)</span></div>
        <div className="edu-bar"><i style={{ width: `${lessons.length === 0 ? 0 : (totalPassed / lessons.length) * 100}%` }} /></div>
        <div className="edu-set-row"><span>과제 완료</span><span>{assignments.length === 0 ? "내려진 과제 없음" : `${doneAssignments.length} / ${assignments.length}개`}</span></div>
        <div className="edu-set-row"><span>연속 학습</span><span>{days}일{days === 0 ? " — 오늘 한 레슨으로 시작해요" : "째 이어져요"}</span></div>
      </section>
    </div>
  );

  // 알림 — 지금 데이터로 계산한다 (E6.36): 급한 과제 → 스트릭 위험 → 목표 → 안내
  interface Notice { level: "bad" | "warn" | ""; text: string; hash?: string }
  const notices: Notice[] = [];
  for (const assignment of pendingAssignments) {
    const lesson = lessons.find((candidate) => candidate.id === assignment.lessonId);
    const cls = classes.find((candidate) => candidate.id === assignment.classId);
    const due = dueLabel(assignment.dueAt);
    if (due.level !== "") {
      notices.push({ level: due.level, text: `「${lesson?.title ?? assignment.lessonId}」 과제 — ${due.text}${cls !== undefined ? ` (${cls.name})` : ""}`, hash: "#/dashboard@assignments" });
    }
  }
  if (days > 0 && !(week.at(-1)?.active ?? false)) {
    notices.push({ level: "warn", text: `연속 학습 ${days}일째 — 오늘 레슨 하나면 기록이 이어져요`, hash: "#/dashboard@resume" });
  }
  if (weekActive < weeklyGoal) {
    notices.push({ level: "", text: `주간 목표까지 ${weeklyGoal - weekActive}회 남았어요 (최근 7일 ${weekActive}/${weeklyGoal}회)`, hash: "#/dashboard@resume" });
  }
  if (session.guest) {
    notices.push({ level: "warn", text: "진도가 이 브라우저에만 저장돼요 — 가입하면 계정에 남습니다", hash: "#/signup" });
    notices.push({ level: "", text: `게스트는 초급 레슨 ${visibleLessons.length}개만 열려 있어요 — 가입하면 전체 ${lessons.length}개가 보여요`, hash: "#/signup" });
  } else if (classes.length === 0) {
    notices.push({ level: "", text: "반에 들어가면 과제와 랭킹이 생겨요", hash: "#/dashboard@join" });
  }
  const noticeOrder = { bad: 0, warn: 1, "": 2 } as const;
  notices.sort((a, b) => noticeOrder[a.level] - noticeOrder[b.level]);

  const notifySec = (
    <div className="edu-sec">
      <b className="edu-eyebrow">알림</b>
      <section className="edu-card">
        {notices.length === 0 ? (
          <p className="edu-note">새 알림이 없어요</p>
        ) : (
          <ul className="edu-notices">
            {notices.map((notice, index) => (
              <li key={index} className={`edu-notice${notice.level !== "" ? ` ${notice.level}` : ""}`}>
                <span>{notice.text}</span>
                {notice.hash !== undefined && <a href={notice.hash}>보기</a>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );

  const rankingSec = (
    <div className="edu-sec">
      <b className="edu-eyebrow">반 랭킹</b>
      <p className="edu-note">랭킹에는 닉네임만 표시돼요 — 본명 대신 닉네임을 써 주세요 (<a href="#/dashboard@settings">설정</a>에서 바꿀 수 있어요)</p>
      {session.guest ? (
        <section className="edu-card"><p className="edu-note">랭킹은 반 멤버끼리 비교해요 — <a href="#/signup">가입</a>하고 반에 들어가 보세요</p></section>
      ) : classes.length === 0 ? (
        <section className="edu-card"><p className="edu-note">들어간 반이 없어요 — <a href="#/dashboard@join">반 참가</a>로 코드를 입력하면 랭킹이 생겨요</p></section>
      ) : (
        classes.map((cls) => {
          const board = boards[cls.id];
          return (
            <section key={cls.id} className="edu-card">
              <b className="edu-card-title">{cls.name}</b>
              {board === undefined ? (
                <div className="edu-skel" aria-hidden="true"><i /><i /><i /></div>
              ) : board === null ? (
                <p className="edu-note">랭킹을 아직 불러올 수 없어요</p>
              ) : board.length === 0 ? (
                <p className="edu-note">아직 멤버가 없어요</p>
              ) : (
                <ol className="edu-rank">
                  {board.map((entry, index) => (
                    <li key={entry.userId} className={`edu-rank-row${entry.userId === session.id ? " me" : ""}`}>
                      <i className={`edu-rank-no${index < 3 ? ` top${index + 1}` : ""}`}>{index + 1}</i>
                      <span className="edu-rank-name">{entry.displayName}{entry.userId === session.id ? " (나)" : ""}</span>
                      <b className="edu-rank-pt">{entry.passedCount}개</b>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          );
        })
      )}
    </div>
  );

  const settingsSec = (
    <>
      <div className="edu-sec">
        <b className="edu-eyebrow">설정</b>
        <section className="edu-card edu-settings">
          <div className="edu-set-row">
            <span>표시 이름</span>
            <span className="edu-set-field">
              <input value={name} maxLength={40} disabled={session.guest} placeholder="닉네임"
                onChange={(event) => setName(event.target.value)} />
              {!session.guest && <button type="button" className="edu-btn-pop" onClick={() => void saveName()}>저장</button>}
            </span>
          </div>
          {session.guest ? (
            <p className="edu-note">게스트는 이름을 바꿀 수 없어요</p>
          ) : (
            <p className="edu-note">랭킹에는 이 이름이 보여요 — 본명 대신 닉네임을 써 주세요</p>
          )}
          <div className="edu-set-row">
            <span>주간 학습 목표</span>
            <select className="edu-select" value={weeklyGoal} onChange={(event) => setGoal(Number(event.target.value))}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={n}>{n}회</option>)}
            </select>
          </div>
          <div className="edu-set-row">
            <span>테마</span>
            <ThemePick />
          </div>
        </section>
      </div>
      <div className="edu-sec">
        <b className="edu-eyebrow">계정</b>
        <section className="edu-card edu-settings">
          {session.guest ? (
            <p className="edu-note">게스트로 실습 중 — <a href="#/signup">가입</a>하면 진도·랭킹·반 참가가 계정에 저장돼요</p>
          ) : (
            <>
              <div className="edu-set-row"><span>이메일</span><span>{session.email}</span></div>
              <div className="edu-set-row"><span>역할</span><span>{session.role === "admin" ? "관리자" : session.role === "teacher" ? "교사" : "학생"}</span></div>
              {session.role === "student" && (
                <div className="edu-set-row">
                  <span>반 참가</span>
                  <span className="edu-set-field">
                    <input placeholder="참가 코드" value={joinCode} maxLength={12}
                      onChange={(event) => setJoinCode(event.target.value)}
                      onKeyDown={(event) => { if (event.key === "Enter") void join(); }} />
                    <button type="button" className="edu-btn-pop" disabled={joinCode.trim() === ""} onClick={() => void join()}>참가</button>
                  </span>
                </div>
              )}
              {session.role === "student" && joinMessage !== null && <p className="edu-note">{joinMessage}</p>}
              {session.role === "student" && classes.length > 0 && (
                <p className="edu-note">들어간 반: {classes.map((cls) => cls.name).join(" · ")}</p>
              )}
              <div className="edu-set-row">
                <span>계정</span>
                <button type="button" className="edu-btn-pop" onClick={onSignOut}>로그아웃</button>
              </div>
              <div className="edu-set-row">
                <span>탈퇴</span>
                <WithdrawButton session={session} onDone={onSignOut} />
              </div>
              <p className="edu-note">탈퇴하면 15일 뒤 계정·진도·작성 글이 삭제돼요 — 그 전에 로그인하면 복구할 수 있어요</p>
            </>
          )}
        </section>
      </div>
    </>
  );

  // 섹션 화면 — 메뉴는 항상 전부 보이고(토글 없음) 선택 항목만 강조, 내용은 그 섹션만
  if (section !== undefined) {
    return (
      <EduShell session={session} nav={section === "streak" ? "resume" : section} items={studentNav(session.guest)} onSignOut={onSignOut}>
        {section === "progress" && (
        <>
          <section className="edu-dash-lessons">
            <b className="edu-eyebrow">모험 지도</b>
            <LessonList lessons={visibleLessons} passed={passed} onPick={onPick} focusUnit={focus ?? undefined} />
          </section>
          {learnSec}
          <div className="edu-sq-grid">
            {streakTile}
            {goalTile}
          </div>
          <div className="edu-sec">
            <b className="edu-eyebrow">진도 현황</b>
            <div className="edu-next-grid">
              <div className="edu-card edu-unit-card edu-total-card">
                <span className="edu-unit-card-top"><b>전체</b></span>
                <span className="edu-total-num">{totalPassed}<small> / {visibleLessons.length}</small></span>
                <span className="edu-unit-card-bottom">
                  <div className="edu-bar"><i style={{ width: `${lessons.length === 0 ? 0 : (totalPassed / lessons.length) * 100}%` }} /></div>
                  <em>{allDone ? "커리큘럼 완주" : "레슨 완료"}</em>
                </span>
              </div>
              {UNIT_ORDER.map((unit) => {
                const list = visibleLessons.filter((lesson) => lesson.unit === unit);
                if (list.length === 0) return null;
                const done = list.filter((lesson) => passed.has(lesson.id)).length;
                const complete = done === list.length;
                return (
                  <button key={unit} type="button"
                    className={`edu-card edu-unit-card${complete ? " complete" : ""}`}
                    title="로드맵에서 이 단원 열기"
                    onClick={() => setFocus({ unit, nonce: Date.now() })}>
                    <span className="edu-unit-card-top">
                      <b>{UNIT_TITLES[unit] ?? unit}</b>
                      {complete && <i className="edu-unit-check">✓</i>}
                    </span>
                    <span className="edu-unit-card-bottom">
                      <div className="edu-bar"><i style={{ width: `${(done / list.length) * 100}%` }} /></div>
                      <em>{done} / {list.length}</em>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <CalendarSection session={session} lessons={lessons} />
        </>
      )}

      {/* 이어서 학습 = 지금 할 레슨 + 연속 학습·주간 목표 타일 + 달력 (E6.31 병합 — @streak도 여기로) */}
      {(section === "resume" || section === "streak") && (
        <>
          {learnSec}
          <div className="edu-sq-grid">
            {streakTile}
            {goalTile}
          </div>
          <CalendarSection session={session} lessons={lessons} />
        </>
      )}

        {section === "assignments" && assignmentsSec}
        {section === "join" && joinSec}
        {section === "notify" && notifySec}
        {section === "notices" && <NoticeSection session={session} classes={classes} />}
        {section === "qna" && <QnaBoard session={session} />}
        {section === "calendar" && <CalendarSection session={session} lessons={lessons} />}
        {section === "converter" && <BaseConverter />}
        {section === "ipaddr" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">IP 주소 과정</b>
            <p className="edu-note">클래스·서브넷·VLSM·수퍼네팅 — 주소 체계만 골라 깊게 연습하는 과정이에요</p>
            <div className="edu-grid">
              {IP_ORDER.map((id) => visibleLessons.find((lesson) => lesson.id === id)).filter((lesson): lesson is NonNullable<typeof lesson> => lesson !== undefined).map((lesson) => (
                <LessonCard key={lesson.id} lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
              ))}
            </div>
          </div>
        )}
        {section === "levels" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">단계별 학습</b>
            <p className="edu-note">초급부터 심화까지 난이도 순으로 실습해요 — 지도를 따라가며 한 단계를 끝내고 다음으로 넘어가세요</p>
            <LessonList lessons={visibleLessons} passed={passed} onPick={onPick} defaultTrack="levels" />
          </div>
        )}
        {section === "advanced" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">심화 과정</b>
            <p className="edu-note">로드밸런싱·방화벽·VPN — 일반 과정을 끝낸 뒤 도전하는 심화 트랙이에요</p>
            {ADV_ORDER.filter((unit) => visibleLessons.some((lesson) => lesson.unit === unit)).map((unit) => (
              <section key={unit} className="edu-card edu-layer-unit">
                <b className="edu-card-title">{UNIT_TITLES[unit] ?? unit}</b>
                <div className="edu-grid">
                  {visibleLessons.filter((lesson) => lesson.unit === unit).map((lesson) => (
                    <LessonCard key={lesson.id} lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {section === "cisco" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">Cisco 장비</b>
            <p className="edu-note">Cisco IOS 명령어로 라우터·스위치를 설정하는 문제만 모았어요 — 장비 CLI 연습 과정이에요</p>
            {UNIT_ORDER.filter((unit) => visibleLessons.some((lesson) => lesson.unit === unit && (lesson.tags ?? []).includes(CISCO_TAG))).map((unit) => (
              <section key={unit} className="edu-card edu-layer-unit">
                <b className="edu-card-title">{UNIT_TITLES[unit] ?? unit}</b>
                <div className="edu-grid">
                  {visibleLessons.filter((lesson) => lesson.unit === unit && (lesson.tags ?? []).includes(CISCO_TAG)).map((lesson) => (
                    <LessonCard key={lesson.id} lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {section === "protocols" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">프로토콜 공부</b>
            <p className="edu-note">같은 프로토콜을 쓰는 문제끼리 묶은 로드맵이에요 — 관심 프로토콜만 골라 풀 수 있어요</p>
            {PROTOCOL_ORDER.map((tag) => {
              const hits = visibleLessons.filter((lesson) => (lesson.tags ?? []).includes(tag));
              if (hits.length === 0) return null;
              return (
                <section key={tag} className="edu-card edu-layer-unit">
                  <b className="edu-card-title">{tag}</b>
                  <div className="edu-grid">
                    {hits.map((lesson) => (
                      <LessonCard key={lesson.id} lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
        {section === "layers" && (
          <div className="edu-sec">
            <b className="edu-eyebrow">네트워크 계층 공부</b>
            <p className="edu-note">OSI 7계층과 TCP/IP — 이론과 실습으로 계층별 역할을 익히는 별도 트랙이에요</p>
            {LAYER_ORDER.filter((unit) => visibleLessons.some((lesson) => lesson.unit === unit)).map((unit) => (
              <section key={unit} className="edu-card edu-layer-unit">
                <b className="edu-card-title">{UNIT_TITLES[unit] ?? unit}</b>
                <div className="edu-grid">
                  {visibleLessons.filter((lesson) => lesson.unit === unit).map((lesson) => (
                    <LessonCard key={lesson.id} lesson={lesson} done={passed.has(lesson.id)} onPick={onPick} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
        {section === "ranking" && rankingSec}
        {section === "settings" && settingsSec}
      </EduShell>
    );
  }

  if (!classicView) {
    return (
      <AntarcticSlgDashboard
        session={session}
        visibleLessons={visibleLessons}
        allLessons={lessons}
        passed={passed}
        resume={resume}
        days={days}
        weekActive={weekActive}
        weeklyGoal={weeklyGoal}
        assignments={assignments}
        pendingAssignments={pendingAssignments}
        doneAssignments={doneAssignments}
        classes={classes}
        notices={notices}
        onPick={onPick}
        onSignOut={onSignOut}
        onSwitchClassic={() => setClassicView(true)}
      />
    );
  }

  return (
    <EduShell session={session} nav="dashboard" items={studentNav(session.guest)} onSignOut={onSignOut}>
      <div className="edu-top">
        <div>
          <h1 className="edu-dash-name">
            {editingName ? (
              <input autoFocus value={name} maxLength={40}
                onChange={(event) => setName(event.target.value)}
                onBlur={() => void saveName()}
                onKeyDown={(event) => { if (event.key === "Enter") void saveName(); }} />
            ) : (
              <>{session.name}님
                <span className={`edu-badge${session.guest ? " guest" : ""}`}>{session.guest ? "게스트" : session.role === "admin" ? "관리자" : session.role === "teacher" ? "교사" : "학생"}</span>
                <button type="button" className="edu-name-edit" onClick={() => setEditingName(true)} aria-label="이름 바꾸기">✎</button>
              </>
            )}
          </h1>
          <p className="sub">{session.guest ? "로그인 없이 바로 실습 중" : session.email}</p>
          {session.guest && <p className="edu-note">진도는 이 브라우저에만 저장돼요 — <a href="#/signup">가입</a>하면 계정에 남습니다</p>}
        </div>
        <button type="button" className="edu-btn-pop" onClick={() => setClassicView(false)}>
          ← 남극 SLG 지도로 돌아가기
        </button>
      </div>

      {/* 섹션은 사이드바로 통합됐다 (E6.44) — 바로가기 칩은 없앤다 */}

      {learnSec}
      <div className="edu-sec">
        <b className="edu-eyebrow">학습 현황</b>
        <div className="edu-next-grid">
          <div className="edu-card edu-sq" data-level={allDone ? "good" : "warn"}>
            <b className="edu-eyebrow">진도 현황</b>
            <b className="edu-sq-num">{totalPassed}<small> / {visibleLessons.length}</small></b>
            <div className="edu-bar"><i style={{ width: `${lessons.length === 0 ? 0 : (totalPassed / lessons.length) * 100}%` }} /></div>
            <span className="edu-sq-sub">{allDone ? "커리큘럼 완주" : "레슨 완료"}</span>
          </div>
          {streakTile}
          {goalTile}
          <div className="edu-card edu-sq" data-level={pendingAssignments.length === 0 ? "good" : "warn"}>
            <b className="edu-eyebrow">과제</b>
            <b className="edu-sq-num">{pendingAssignments.length}<small>개 남음</small></b>
            <span className="edu-sq-sub">{classes.length === 0 ? "반에 들어가면 과제가 보여요" : `${classes.length}개 반`}</span>
          </div>
        </div>
      </div>
      <CalendarSection session={session} lessons={lessons} />
      {assignments.length > 0 && assignmentsSec}
      {joinSec}
      <section className="edu-dash-lessons">
        <b className="edu-eyebrow">레슨</b>
        <LessonList lessons={visibleLessons} passed={passed} onPick={onPick} />
      </section>
    </EduShell>
  );
}

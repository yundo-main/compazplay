// PING9 Edu — 네트워크 진도별 학습도구 (Vercel 프로젝트, 이 저장소의 유일한 제품 셸).
// packages의 엔진·editor·edu-core만 쓴다 (edu/README.md 경계 규칙).
// 화면 전환은 해시 라우팅 — `#/lesson/<id>`·`#/lessons`·`#/login`·`#/signup`·`#/dashboard`
// 로그인한 사용자의 홈은 대시보드: 루트로 오면 대시보드로 보내고 레슨 목록은 `#/lessons`에 둔다

import type { Lesson } from "@ping9/edu-core";
import { lazy, Suspense, useEffect, useState } from "react";
import compazUrl from "./assets/compaz-icon.png";
import { onSession, PORTAL_URL, signOut, type EduSession } from "./auth";
import { cancelWithdrawal, myStudentApproved, myWithdrawal, requestStudent } from "./classes";
import { AuthPage } from "./auth-page";
import { Dashboard } from "./dashboard";
import { lessonPath, TeacherLessonList } from "./lesson-list";
// 시뮬레이터(에디터+엔진)는 무겁다 — 레슨·자유 연습에 들어갈 때만 청크를 받는다 (E6.83)
const LessonPlayer = lazy(() => import("./lesson-player").then((m) => ({ default: m.LessonPlayer })));

/** 레슨 목록 JSON(~340KB)도 첫 화면에 안 싣는다 — 대시보드 렌더 전에 받는다 (E6.84) */
let lessonsPromise: Promise<Lesson[]> | null = null;
function loadLessons(): Promise<Lesson[]> {
  lessonsPromise ??= import("@ping9/edu-core").then((m) => [...m.LESSONS]);
  return lessonsPromise;
}
const FreePractice = lazy(() => import("./practice").then((m) => ({ default: m.FreePractice })));
import { loadPassed, markPassed, pullPassed, pushPassed } from "./progress";
import { EduShell, studentNav, teacherNav } from "./shell";
import { TeacherDashboard } from "./teacher-dashboard";

const LESSON_HASH = /^#\/lesson\/(.+)$/;
/** `#/dashboard` 또는 `#/dashboard@<섹션>` — @ 뒤는 사이드바가 가리키는 대시보드 섹션 (E6.20) */
const DASH_HASH = /^#\/dashboard(?:@([a-z]+))?$/;

export function App() {
  const [route, setRoute] = useState(() => window.location.hash);
  const [passed, setPassed] = useState<Map<string, string>>(() => loadPassed());
  const [lessons, setLessons] = useState<Lesson[] | null>(null);
  useEffect(() => { void loadLessons().then(setLessons); }, []);
  const [session, setSession] = useState<EduSession | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  // 학생 승인 여부 — null은 아직 확인 중 (E6.38)
  const [studentApproved, setStudentApproved] = useState<boolean | null>(null);
  // 탈퇴 유예 상태 — undefined는 아직 확인 중, 문자열은 완전 삭제 시각 (E6.132)
  const [withdrawal, setWithdrawal] = useState<string | null | undefined>(undefined);
  useEffect(() => onSession((next) => {
    setSession(next);
    setSessionReady(true);
    if (next !== null && !next.guest) void pullPassed(next).then(setPassed);
  }), []);
  useEffect(() => {
    if (session === null || session.guest || session.role !== "student") return;
    void myStudentApproved().then(setStudentApproved);
  }, [session]);
  useEffect(() => {
    if (session === null || session.guest) { setWithdrawal(null); return; }
    void myWithdrawal().then(setWithdrawal);
  }, [session]);
  useEffect(() => {
    const onHash = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  // 포털(.compazplay.com) 공용 쿠키로 이미 로그인된 사용자가 #/login·#/signup에 머무르지 않도록 대시보드로 보낸다
  useEffect(() => {
    if ((route === "#/login" || route === "#/signup") && session !== null && !session.guest) {
      window.location.hash = "#/dashboard";
    }
  }, [route, session]);

  const openLesson = (lesson: Lesson | null) => {
    window.location.hash = lesson === null ? "#/lessons" : `/lesson/${lesson.id}`;
  };

  // 로그아웃하면 첫 화면(로그인)으로 돌아간다 — 머물던 화면이 세션을 요구할 수 있으므로
  const logout = () => {
    void signOut();
    window.location.hash = "#/login";
  };

  const list = session !== null && (
    <EduShell session={session} nav="lessons"
      items={session.role !== "student" ? teacherNav(session.role === "admin") : studentNav(session.guest)}
      onSignOut={logout}>
      <h1>레슨 목록</h1>
      <p className="sub">네트워크 단계별 학습사이트 — 단원을 골라 실습하고 자동 채점까지 받습니다</p>
      <TeacherLessonList session={session} lessons={lessons ?? []} passed={passed} onPick={openLesson} />
    </EduShell>
  );

  if (route === "#/login" || route === "#/signup") {
    return (
      <AuthPage
        mode={route === "#/signup" ? "signup" : "login"}
        onDone={() => { window.location.hash = "#/dashboard"; }}
      />
    );
  }

  // 세션(계정·게스트) 없이는 어디로도 못 간다 — 로그인 화면이 서비스의 문 (E6.8)
  if (!sessionReady) return null;
  if (session === null) {
    window.location.hash = "#/login";
    return null;
  }

  // 탈퇴 유예 중 — 복구하거나 로그아웃만 가능하다 (E6.132)
  if (!session.guest) {
    if (withdrawal === undefined) return null;
    if (withdrawal !== null) {
      const days = Math.max(0, Math.ceil((Date.parse(withdrawal) - Date.now()) / 86_400_000));
      return (
        <div className="edu-auth">
          <div className="edu-auth-card">
            <div className="edu-auth-body">
              <h1>탈퇴 예정 계정</h1>
              <p className="edu-auth-sub">이 계정은 {days}일 뒤에 완전히 삭제돼요 — 지금 복구하면 진도와 반이 그대로 남아요</p>
              <button type="button" className="edu-auth-submit"
                onClick={() => void cancelWithdrawal().then((err) => { if (err === null) setWithdrawal(null); })}>
                계정 복구
              </button>
              <button type="button" className="edu-guest" onClick={logout}>로그아웃</button>
              <a className="edu-auth-portal" href={PORTAL_URL} title="compazplay 메인 포털로 돌아가기">
                <img src={compazUrl} alt="" />
                <span>← compazplay 포털로 돌아가기</span>
              </a>
            </div>
          </div>
        </div>
      );
    }
  }

  // 미승인 학생은 대기 화면 — 교사/관리자가 승인하면 열린다 (E6.38)
  if (session.role === "student" && !session.guest) {
    if (studentApproved === null) return null;
    if (studentApproved === false) {
      // 소셜 로그인 등 가입 폼을 안 거친 학생은 신청 행이 없을 수 있다 — 대기 화면에서 자동 신청 (E6.38)
      void requestStudent();
      return (
        <div className="edu-auth">
          <div className="edu-auth-card">
            <div className="edu-auth-body">
              <h1>승인 대기 중</h1>
              <p className="edu-auth-sub">교사나 관리자가 가입을 승인하면 학습을 시작할 수 있어요</p>
              <button type="button" className="edu-auth-submit"
                onClick={() => void myStudentApproved().then(setStudentApproved)}>승인 확인</button>
              <button type="button" className="edu-guest" onClick={logout}>로그아웃</button>
              <a className="edu-auth-portal" href={PORTAL_URL} title="compazplay 메인 포털로 돌아가기">
                <img src={compazUrl} alt="" />
                <span>← compazplay 포털로 돌아가기</span>
              </a>
            </div>
          </div>
        </div>
      );
    }
  }

  // 자유 연습 — 레슨·채점 없이 편집기만 연다 (E6.43). 승인 게이트 뒤, 역할 무관
  if (route === "#/practice") {
    return <Suspense fallback={<div className="edu-loading">시뮬레이터를 불러오는 중…</div>}><FreePractice /></Suspense>;
  }

  const dashMatch = DASH_HASH.exec(route);
  if (dashMatch !== null) {
    const section = dashMatch[1];
    if (session.role !== "student") {
      return <TeacherDashboard session={session} lessons={lessons ?? []} section={section} onSignOut={logout} />;
    }
    return <Dashboard session={session} lessons={lessons ?? []} passed={passed} onPick={openLesson}
      section={section} onSignOut={logout} />;
  }

  if (route === "#/lessons") {
    // 학생의 레슨 목록은 진도 현황에 병합됐다 (E6.28) — 교사·관리자만 별도 페이지
    if (session.role === "student") {
      window.location.hash = "#/dashboard@progress";
      return null;
    }
    return list;
  }

  const match = LESSON_HASH.exec(route);
  // 레슨 JSON이 아직 안 왔으면 대기 화면 — 목록이 필요한 모든 화면의 문턱
  if (lessons === null) return <div className="edu-loading">레슨을 불러오는 중…</div>;
  const lesson = match === null ? null : lessons.find((candidate) => candidate.id === match[1]) ?? null;
  // 게스트는 초급만 — 목록 필터와 별개로 직접 URL 접근도 여기서 막고, 다음 레슨도 초급으로 건너뛴다 (E6.115)
  const guestLocked = session?.guest === true && lesson !== null && lesson.level !== "beginner";
  // 다음 레슨은 학습 경로(난이도→단원→순번)의 다음 미통과 노드 — LESSONS 배열 순서는 단원 묶음이라
  // 그대로 쓰면 이미 푼 초급 레슨으로 되돌아간다 (E6.138)
  const path = lessonPath(lessons);
  const pathIndex = lesson === null ? -1 : path.findIndex((candidate) => candidate.id === lesson.id);
  const reachable = (candidate: Lesson) => candidate.id !== lesson?.id
    && (session?.guest !== true || candidate.level === "beginner") && !passed.has(candidate.id);
  const nextLesson = pathIndex < 0 ? null
    : path.slice(pathIndex + 1).find(reachable) ?? path.find(reachable) ?? null;

  if (match !== null && lesson !== null && guestLocked && session !== null) {
    return (
      <EduShell session={session} nav="dashboard" items={studentNav(true)} onSignOut={logout}>
        <div className="edu-sec">
          <b className="edu-eyebrow">{lesson.title}</b>
          <section className="edu-card">
            <p className="edu-note">이 레슨은 게스트에겐 닫혀 있어요 — 게스트는 초급 레슨만 열립니다. <a href="#/signup">가입</a>하면 전체가 보여요</p>
            <p className="edu-note"><a className="edu-btn" href="#/dashboard">← 대시보드로 돌아가기</a></p>
          </section>
        </div>
      </EduShell>
    );
  }
  if (match !== null && lesson !== null) {
    return (
      <Suspense fallback={<div className="edu-loading">시뮬레이터를 불러오는 중…</div>}>
      <LessonPlayer
        lesson={lesson}
        nextLesson={nextLesson}
        session={session}
        onExit={() => openLesson(null)}
        onPassed={(id) => {
          const next = markPassed(id);
          setPassed(next);
          if (session !== null && !session.guest) {
            void pushPassed(id, next.get(id)!, session);
            // 완료할 때마다 서버 진도와 동기화 — 이전에 기록 실패한 완료도 다시 올린다 (E6.133)
            void pullPassed(session).then(setPassed);
          }
        }}
        onNext={openLesson}
      />
      </Suspense>
    );
  }

  // 게이트를 지나면 세션은 항상 있다 — 나머지 경로는 전부 대시보드로
  window.location.hash = "#/dashboard";
  return null;
}

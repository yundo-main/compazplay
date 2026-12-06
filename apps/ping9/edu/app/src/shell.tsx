// edu 셸 레이아웃 — 왼쪽 사이드바(로고·메뉴·사용자) + 오른쪽 콘텐츠 (E6.17).
// 메뉴는 대시보드 섹션 링크(`#/dashboard@과제` 같은 앵커)와 페이지 링크가 섞인다 (E6.20).
// 같은 해시를 다시 누르면 그 섹션으로 스크롤한다.

import logoUrl from "@ping9/editor/assets/logo.png";
import compazUrl from "./assets/compaz-icon.png";
import { AboutDialog } from "@ping9/editor";
import type { CSSProperties, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { useState } from "react";
import { PORTAL_URL, type EduSession } from "./auth";

export interface EduNavItem {
  readonly key: string;
  readonly hash: string;
  readonly label: string;
  /** 사이드바 그룹 머리글 — 바뀌는 지점에서 머리글이 붙는다 (E6.158) */
  readonly group?: string;
}

/** 학생용 사이드바 — 전체 + 알림·랭킹·설정 (E6.36). 메뉴가 2개 이상이라
 *  셸이 사이드바를 렌더한다. 진도 현황·이어서 학습·과제·반 참가는 전체 페이지의
 *  바로가기 칩으로 간다 — 섹션 해시(`#/dashboard@progress` 등)는 그대로 동작 */
export const STUDENT_NAV: readonly EduNavItem[] = [
  { key: "dashboard", hash: "#/dashboard", label: "전체" },
  { key: "notices", hash: "#/dashboard@notices", label: "공지사항", group: "소통" },
  { key: "notify", hash: "#/dashboard@notify", label: "알림" },
  { key: "qna", hash: "#/dashboard@qna", label: "Q&A" },
  { key: "resume", hash: "#/dashboard@resume", label: "이어서 학습", group: "학습" },
  { key: "layers", hash: "#/dashboard@layers", label: "계층 공부" },
  { key: "protocols", hash: "#/dashboard@protocols", label: "프로토콜 공부" },
  { key: "ipaddr", hash: "#/dashboard@ipaddr", label: "IP 주소 공부" },
  { key: "advanced", hash: "#/dashboard@advanced", label: "심화 공부" },
  { key: "cisco", hash: "#/dashboard@cisco", label: "Cisco 장비" },
  { key: "levels", hash: "#/dashboard@levels", label: "단계별 학습" },
  { key: "converter", hash: "#/dashboard@converter", label: "진법 변환", group: "도구" },
  { key: "practice", hash: "#/practice", label: "자유 연습" },
  { key: "progress", hash: "#/dashboard@progress", label: "진도 현황", group: "기록" },
  { key: "calendar", hash: "#/dashboard@calendar", label: "학습 기록" },
  { key: "assignments", hash: "#/dashboard@assignments", label: "과제" },
  { key: "join", hash: "#/dashboard@join", label: "내 반" },
  { key: "ranking", hash: "#/dashboard@ranking", label: "랭킹" },
  { key: "settings", hash: "#/dashboard@settings", label: "설정", group: "설정" },
];

/** 학생 메뉴 — 게스트는 반 참가가 없고, 초급만 보이니 심화·Cisco 메뉴도 숨긴다 (E6.115) */
export function studentNav(guest = false): readonly EduNavItem[] {
  return guest
    ? STUDENT_NAV.filter((item) => item.key !== "join" && item.key !== "advanced" && item.key !== "cisco")
    : STUDENT_NAV;
}

/** 교사용 사이드바 — 교사 대시보드의 섹션 순서 (반 만들기는 내 반 섹션에 병합, E6.63) */
export const TEACHER_NAV: readonly EduNavItem[] = [
  { key: "dashboard", hash: "#/dashboard", label: "전체" },
  { key: "notices", hash: "#/dashboard@notices", label: "공지사항", group: "소통" },
  { key: "qna", hash: "#/dashboard@qna", label: "Q&A" },
  { key: "classes", hash: "#/dashboard@classes", label: "내 반", group: "학급" },
  { key: "assignments", hash: "#/dashboard@assignments", label: "과제" },
  { key: "lessons", hash: "#/lessons", label: "레슨 목록" },
  { key: "converter", hash: "#/dashboard@converter", label: "진법 변환", group: "도구" },
  { key: "practice", hash: "#/practice", label: "자유 연습" },
  { key: "settings", hash: "#/dashboard@settings", label: "설정", group: "설정" },
];

/** 교사·관리자 메뉴 — 맨 아래 승인/사용자를 덧붙인다.
 *  관리자는 학생 신청 승인이 '사용자' 안에 들어간다 (E6.117). 사용자 목록은 관리자 전용
 *  (교사는 배정된 반만 다룬다, E6.39) — 교사의 '승인'은 학생 신청만 보여 주는 별도 메뉴로 남긴다 */
export function teacherNav(admin: boolean): readonly EduNavItem[] {
  const extra = admin
    ? [{ key: "users", hash: "#/dashboard@users", label: "사용자", group: "관리" }]
    : [{ key: "approve", hash: "#/dashboard@approve", label: "승인", group: "관리" }];
  return [...TEACHER_NAV, ...extra];
}

/** 이미 그 해시에 있을 때의 클릭 — 페이지 이동이 아니라 섹션 스크롤로 처리한다 */
function scrollInto(item: EduNavItem, event: MouseEvent<HTMLAnchorElement>): void {
  if (window.location.hash !== item.hash) return;
  event.preventDefault();
  const section = item.hash.split("@")[1];
  if (section === undefined) window.scrollTo({ top: 0, behavior: "smooth" });
  else document.getElementById(`edu-sec-${section}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

const SIDE_W_KEY = "ping9-edu-side-w";

export function EduShell({ session, nav, items, onSignOut, children }: {
  readonly session: EduSession;
  readonly nav: string;
  readonly items: readonly EduNavItem[];
  readonly onSignOut: () => void;
  readonly children: ReactNode;
}) {
  const role = session.guest ? "게스트" : session.role === "admin" ? "관리자" : session.role === "teacher" ? "교사" : "학생";
  const [aboutOpen, setAboutOpen] = useState(false);
  // 사이드바 넓이 — 오른쪽 가장자리를 잡아 끌어 조절한다. localStorage에 남는다
  const [sideWidth, setSideWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(SIDE_W_KEY));
      return Number.isFinite(saved) && saved > 0 ? Math.min(480, Math.max(160, saved)) : 220;
    } catch { return 220; }
  });
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startW = sideWidth;
    const move = (next: PointerEvent) => {
      const w = Math.min(480, Math.max(160, startW + next.clientX - startX));
      setSideWidth(w);
      try { localStorage.setItem(SIDE_W_KEY, String(w)); } catch { /* 저장 실패는 무시 */ }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const about = aboutOpen && (
    <AboutDialog onClose={() => setAboutOpen(false)}
      desc="PING9 Edu — 네트워크 단계별 학습사이트" />
  );
  // 메뉴가 하나뿐이면(학생) 사이드바 대신 얇은 상단 바 — 화면 이동은 페이지의 바로가기 칩이 한다 (E6.35)
  if (items.length <= 1) {
    return (
      <div className="edu-shell edu-shell-bare">
        <header className="edu-topbar">
          <a
            className="edu-portal-back"
            href={PORTAL_URL}
            aria-label="compazplay 메인 포털로 돌아가기"
            title="compazplay 메인 포털로 돌아가기"
          >
            <span className="edu-portal-back-arrow" aria-hidden="true">←</span>
            <img src={compazUrl} alt="" className="edu-portal-back-icon" />
            <span className="edu-portal-back-text">
              <span className="edu-portal-back-label">compazplay</span>
              <span className="edu-portal-realm">남극 Ping9 기지</span>
            </span>
          </a>
          <a className="edu-topbar-brand" href="#/dashboard">
            {/* 아이콘은 PING9에 관하여를 열고, 글자는 대시보드로 간다 (E6.137) */}
            <button type="button" className="edu-brand-icon has-tip" aria-label="PING9에 관하여"
              onClick={(event) => { event.preventDefault(); setAboutOpen(true); }}>
              <img src={logoUrl} alt="" className="edu-logo-default" /><img src={compazUrl} alt="" className="edu-logo-compaz" /><i className="tb-tip tb-tip-l" role="tooltip">PING9에 관하여</i>
            </button>
            <span className="edu-wordmark">PING9 <i>Edu</i></span>
          </a>
          <span className="edu-topbar-user">
            <b>{session.name}{session.name !== role && <i className={`edu-badge${session.guest ? " guest" : ""}`}>{role}</i>}</b>
            <button type="button" className="edu-ghost" onClick={onSignOut}>로그아웃</button>
          </span>
        </header>
        <main className="edu">{children}</main>
        {about}
      </div>
    );
  }
  return (
    <div className="edu-shell">
      <aside className="edu-side" style={{ "--edu-side-w": `${sideWidth}px` } as CSSProperties}>
        <a
          className="edu-portal-back"
          href={PORTAL_URL}
          aria-label="compazplay 메인 포털로 돌아가기"
          title="compazplay 메인 포털로 돌아가기"
        >
          <span className="edu-portal-back-arrow" aria-hidden="true">←</span>
          <img src={compazUrl} alt="" className="edu-portal-back-icon" />
          <span className="edu-portal-back-text">
            <span className="edu-portal-back-label">compazplay</span>
            <span className="edu-portal-realm">남극 Ping9 기지</span>
          </span>
        </a>
        <a className="edu-side-brand" href="#/dashboard">
          <button type="button" className="edu-brand-icon has-tip" aria-label="PING9에 관하여"
            onClick={(event) => { event.preventDefault(); setAboutOpen(true); }}>
            <img src={logoUrl} alt="" className="edu-logo-default" /><img src={compazUrl} alt="" className="edu-logo-compaz" /><i className="tb-tip tb-tip-l" role="tooltip">PING9에 관하여</i>
          </button>
          <span className="edu-wordmark">PING9 <i>Edu</i></span>
        </a>
        <nav className="edu-side-nav">
          {items.map((item, index) => (
            <span key={item.key} style={{ display: "contents" }}>
              {item.group !== undefined && item.group !== items[index - 1]?.group && (
                <b className="edu-side-group">{item.group}</b>
              )}
              <a className={`edu-side-link${item.key === nav ? " on" : ""}`}
                href={item.hash} onClick={(event) => scrollInto(item, event)}>
                {item.label}
              </a>
            </span>
          ))}
        </nav>
        <div className="edu-side-foot">
          <span className="edu-side-user">
            <b>{session.name}{session.name !== role && <i className={`edu-badge${session.guest ? " guest" : ""}`}>{role}</i>}</b>
            {!session.guest && session.email}
            {session.guest && "로그인 없이 실습 중"}
          </span>
          <button type="button" className="edu-ghost" onClick={onSignOut}>로그아웃</button>
        </div>
        <div className="edu-side-resize" onPointerDown={startDrag} />
      </aside>
      <main className="edu">{children}</main>
      {about}
    </div>
  );
}

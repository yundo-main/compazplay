// 학습 기록 캘린더 — 이번 달의 통과·시도를 구글 캘린더식 월 그리드로 (E6.54)
// 날짜를 누르면 그날 통과한 레슨과 시도 수를 보여 준다.

import { useEffect, useMemo, useState } from "react";
import type { Lesson } from "@ping9/edu-core";
import type { EduSession } from "./auth";
import { monthActivity, monthActivityOf, type DayActivity } from "./progress";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function dayKey(year: number, month: number, date: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
}

export function CalendarSection({ session, lessons, userId, title }: {
  readonly session: EduSession;
  readonly lessons: readonly Lesson[];
  /** 있으면 이 사용자의 기록 — 교사·관리자가 학생 캘린더를 볼 때 (E6.140) */
  readonly userId?: string;
  /** 학생 보기일 때 제목 — 없으면 "학습 기록" */
  readonly title?: string;
}) {
  const today = new Date();
  const [ym, setYm] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [days, setDays] = useState<Map<string, DayActivity> | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  useEffect(() => {
    const load = userId === undefined
      ? monthActivity(session, ym.year, ym.month)
      : monthActivityOf(userId, ym.year, ym.month);
    void load.then(setDays);
  }, [session, ym, userId]);

  const titles = useMemo(() => new Map(lessons.map((lesson) => [lesson.id, lesson.title])), [lessons]);

  // 그리드 — 그 달의 첫 날 요일부터 6주(42칸). 이웃 달 날짜는 흐리게
  const cells = useMemo(() => {
    const first = new Date(ym.year, ym.month, 1);
    return Array.from({ length: 42 }, (_, i) => {
      const date = new Date(ym.year, ym.month, 1 - first.getDay() + i);
      return { key: dayKey(date.getFullYear(), date.getMonth(), date.getDate()), date, inMonth: date.getMonth() === ym.month };
    });
  }, [ym]);

  const move = (delta: number) => {
    const next = new Date(ym.year, ym.month + delta, 1);
    setYm({ year: next.getFullYear(), month: next.getMonth() });
    setPicked(null);
  };

  const todayKey = dayKey(today.getFullYear(), today.getMonth(), today.getDate());
  const pickedDay = picked === null ? null : days?.get(picked);

  return (
    <div className="edu-sec">
      <b className="edu-eyebrow">{title ?? "학습 기록"}</b>
      <section className="edu-card edu-cal">
        <div className="edu-cal-head">
          <b className="edu-cal-title">{ym.year}년 {ym.month + 1}월</b>
          <span className="edu-cal-nav">
            <button type="button" onClick={() => move(-1)} aria-label="이전 달">‹</button>
            <button type="button" onClick={() => { setYm({ year: today.getFullYear(), month: today.getMonth() }); setPicked(null); }}>오늘</button>
            <button type="button" onClick={() => move(1)} aria-label="다음 달">›</button>
          </span>
        </div>
        <div className="edu-cal-grid">
          {WEEKDAYS.map((day, index) => (
            <b key={day} className={`edu-cal-wd${index === 0 ? " sun" : index === 6 ? " sat" : ""}`}>{day}</b>
          ))}
          {cells.map((cell) => {
            const day = days?.get(cell.key);
            const events = (day?.passed ?? []).map((id) => ({ kind: "pass", label: titles.get(id) ?? id }));
            for (const id of day?.worked ?? []) events.push({ kind: "work", label: `${titles.get(id) ?? id} 진행` });
            if ((day?.failed ?? 0) > 0) events.push({ kind: "fail", label: `재시도 ${day!.failed}회` });
            const visible = events.slice(0, 3);
            return (
              <button key={cell.key} type="button"
                className={`edu-cal-day${cell.inMonth ? "" : " dim"}${cell.key === todayKey ? " today" : ""}${cell.key === picked ? " pick" : ""}`}
                onClick={() => setPicked(cell.key === picked ? null : cell.key)}>
                <i className="edu-cal-num">{cell.date.getDate()}</i>
                {visible.map((event, index) => (
                  <span key={index} className={`edu-cal-ev ${event.kind}`}>{event.label}</span>
                ))}
                {events.length > visible.length && <span className="edu-cal-ev more">+{events.length - visible.length}개</span>}
              </button>
            );
          })}
        </div>
      </section>
      {picked !== null && (
        <section className="edu-card edu-cal-detail">
          <b className="edu-card-title">{Number(picked.slice(8))}일의 기록</b>
          {pickedDay === null || pickedDay === undefined ? (
            <p className="edu-note">이날은 쉬었어요</p>
          ) : (
            <ul className="edu-notices">
              {pickedDay.passed.map((id, index) => (
                <li key={index} className="edu-notice"><span>✓ {titles.get(id) ?? id} 통과</span></li>
              ))}
              {pickedDay.worked.map((id, index) => (
                <li key={`w${index}`} className="edu-notice"><span>▶ {titles.get(id) ?? id} 진행 저장됨</span></li>
              ))}
              {pickedDay.failed > 0 && <li className="edu-notice warn"><span>채점 {pickedDay.failed}회 아쉽게 실패</span></li>}
            </ul>
          )}
        </section>
      )}
      {session.guest && userId === undefined && <p className="edu-note">게스트는 통과 기록만 이 브라우저에 남아요 — 채점 시도까지 모으려면 가입해 주세요</p>}
    </div>
  );
}

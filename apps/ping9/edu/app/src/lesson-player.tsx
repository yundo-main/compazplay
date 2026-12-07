// 레슨 플레이어 — 시작 토폴로지를 editor 싱글턴에 올리고 EditorApp을 전체 화면으로 띄운다.
// 학생은 본체와 같은 화면에서 장비를 고치고, "채점하기"가 grader로 완료 조건을 평가한다 (E3.3)

import { grade, type GradeResult, type Lesson } from "@ping9/edu-core";
import { EditorApp, simulator } from "@ping9/editor";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import compazUrl from "./assets/compaz-icon.png";
import { PORTAL_URL, type EduSession } from "./auth";
import { checkLabel } from "./check-label";
import { recordAttempt } from "./classes";
import { clearLessonState, pullLessonState, pushLessonState } from "./lesson-state";
import { LessonComments } from "./comments";
import { UNIT_TITLES } from "./lesson-list";
import { Markdown } from "./markdown";

const LEVEL_LABELS: Record<string, string> = {
  beginner: "초급",
  intermediate: "중급",
  advanced: "고급",
  expert: "심화",
};

const BRIEF_W_KEY = "ping9-edu-brief-w";

interface PlayerProps {
  readonly lesson: Lesson;
  readonly nextLesson: Lesson | null;
  readonly session: EduSession | null;
  readonly onExit: () => void;
  readonly onSignOut: (beforeLogout?: () => Promise<void>) => void;
  readonly onPassed: (lessonId: string) => void;
  readonly onNext: (lesson: Lesson) => void;
}

/** 퀴즈 레슨(startDocument 없음)은 시뮬레이터 없이 문제만 푼다 — 모드에 따라 다른 플레이어로 보낸다 */
export function LessonPlayer(props: PlayerProps) {
  return props.lesson.startDocument === undefined ? <QuizPlayer {...props} /> : <SimPlayer {...props} />;
}

function SimPlayer({ lesson, nextLesson, session, onExit, onSignOut, onPassed, onNext }: PlayerProps) {
  const [ready, setReady] = useState(false);
  const [grading, setGrading] = useState(false);
  const [result, setResult] = useState<GradeResult | null>(null);
  const [briefOpen, setBriefOpen] = useState(() => {
    try { return localStorage.getItem("ping9-edu-brief-open") !== "0"; } catch { return true; }
  });
  // 과제(브리프) 패널 넓이 — 오른쪽 가장자리를 잡아 끌어 조절한다. localStorage에 남는다
  const [briefWidth, setBriefWidth] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(BRIEF_W_KEY));
      return Number.isFinite(saved) && saved > 0 ? Math.min(560, Math.max(220, saved)) : 300;
    } catch { return 300; }
  });
  const startBriefDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    const startX = event.clientX;
    const startW = briefWidth;
    const move = (next: PointerEvent) => {
      const w = Math.min(560, Math.max(220, startW + next.clientX - startX));
      setBriefWidth(w);
      try { localStorage.setItem(BRIEF_W_KEY, String(w)); } catch { /* 저장 실패는 무시 */ }
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const [step, setStep] = useState(0);
  const running = useRef(false);
  useEffect(() => {
    try { localStorage.setItem("ping9-edu-brief-open", briefOpen ? "1" : "0"); } catch { /* 저장 실패는 무시 */ }
  }, [briefOpen]);

  // 이어하기 안내 — 서버에 저장된 진행을 불러왔을 때만 뜬다 (E6.155)
  const [resumedAt, setResumedAt] = useState<string | null>(null);
  const sessionId = session?.guest === false ? session.id : null;

  // 레슨 진입 시 토폴로지를 올린다 — 서버에 저장된 진행이 있으면 그걸 이어서 올린다 (E6.155).
  // EditorApp은 스냅샷을 구독하므로 먼저 load하면 그 상태로 그린다
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    setResult(null);
    setStep(0);
    setResumedAt(null);
    void (async () => {
      let document = lesson.startDocument!;
      if (sessionId !== null) {
        const saved = await pullLessonState(session!, lesson.id);
        if (cancelled) return;
        if (saved !== null) {
          document = saved.document;
          setResumedAt(saved.updatedAt);
        }
      }
      if (cancelled) return;
      simulator.load(document);
      setReady(true);
    })();
    return () => { cancelled = true; };
    // session 객체가 아니라 id만 본다 — 세션 재렌더로 레슨이 다시 로드되면 안 된다
  }, [lesson, sessionId]);

  // 자동 저장 — Document는 불변 객체라 참조가 바뀌면 학생이 뭔가 고친 것이다.
  // 마지막 변경 4초 뒤에 올리고, 나갈 때 남은 변경이 있으면 바로 올린다 (E6.155)
  useEffect(() => {
    if (!ready || sessionId === null || session === null) return;
    let timer: number | undefined;
    let dirty = false;
    let lastDocument: unknown = simulator.getSnapshot().document;
    const flush = () => {
      if (!dirty) return;
      dirty = false;
      void pushLessonState(session, lesson.id, simulator.getSnapshot().document);
    };
    const unsubscribe = simulator.subscribe(() => {
      const document = simulator.getSnapshot().document;
      if (document === lastDocument) return;
      lastDocument = document;
      dirty = true;
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, 4000);
    });
    return () => {
      window.clearTimeout(timer);
      flush();
      unsubscribe();
    };
  }, [ready, lesson, sessionId, session]);

  const gradeNow = async () => {
    if (running.current) return;
    running.current = true;
    setGrading(true);
    try {
      const graded = await grade(simulator, lesson);
      setResult(graded);
      recordAttempt(lesson.id, graded, session);
      if (graded.ok) {
        onPassed(lesson.id);
        if (session !== null) void clearLessonState(session, lesson.id);
      }
    } finally {
      running.current = false;
      setGrading(false);
    }
  };

  const passCount = result?.results.filter((checkResult) => checkResult.ok).length ?? 0;

  return (
    <div className="edu-player">
      <div className={`edu-player-body${briefOpen ? "" : " brief-closed"}`}
        style={{ "--edu-brief-w": `${briefWidth}px` } as CSSProperties}>
        {briefOpen && (
          <aside className="edu-brief">
            {resumedAt !== null && (
              <p className="edu-resumed">저장된 진행을 이어서 합니다 — 처음부터 하려면 리셋을 누르세요</p>
            )}
            {lesson.goals !== undefined && lesson.goals.length > 0 && (
              <ul className="edu-goals">
                {lesson.goals.map((goal, index) => (
                  <li key={index}>
                    <button type="button" onClick={() => setStep(goal.step - 1)}
                      className={step === goal.step - 1 ? "on" : ""}>
                      {goal.text}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="edu-step">
              <div className="edu-step-nav">
                <button type="button" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>← 이전</button>
                <span>단계 {step + 1} / {lesson.steps.length}</span>
                <button type="button" disabled={step + 1 >= lesson.steps.length} onClick={() => setStep((value) => value + 1)}>다음 →</button>
              </div>
              <div className="edu-step-dots">
                {lesson.steps.map((stepItem, index) => (
                  <button key={index} type="button" className={index === step ? "on" : ""} onClick={() => setStep(index)}
                    aria-label={stepItem.short ?? `단계 ${index + 1}`} title={stepItem.short} />
                ))}
              </div>
              {lesson.steps[step]!.chapter !== undefined && (
                <span className="edu-eyebrow">{lesson.steps[step]!.chapter}</span>
              )}
              {lesson.steps[step]!.short !== undefined && (
                <b className="edu-step-title">{lesson.steps[step]!.short}</b>
              )}
              <Markdown text={lesson.steps[step]!.text} />
              {lesson.steps[step]!.callout !== undefined && (
                <p className={`edu-callout ${lesson.steps[step]!.callout!.kind}`}>
                  {lesson.steps[step]!.callout!.text}
                </p>
              )}
              {lesson.steps[step]!.hint !== undefined && (
                <details className="edu-hint"><summary>힌트</summary><p>{lesson.steps[step]!.hint}</p></details>
              )}
            </div>
            <h3>완료 조건</h3>
            <ul className="edu-checks">
              {(lesson.checks ?? []).map((check, index) => (
                <li key={index}>{checkLabel(check)}</li>
              ))}
            </ul>
            {result !== null && (
              <div className={`edu-result ${result.ok ? "pass" : "fail"}`}>
                <b>{result.ok ? "레슨 완료" : `${passCount} / ${result.results.length} 통과`}</b>
                <ul className="edu-checks">
                  {result.results.map((checkResult, index) => (
                    <li key={index} className={checkResult.ok ? "ok" : "no"}>
                      {checkResult.ok ? "✓" : "✗"} {checkLabel(checkResult.check)}
                      <span>{checkResult.detail}</span>
                    </li>
                  ))}
                </ul>
                {result.ok && nextLesson !== null && (
                  <button type="button" className="edu-next" onClick={() => onNext(nextLesson)}>
                    다음 레슨 →<span>{nextLesson.title}</span>
                  </button>
                )}
                {result.ok && nextLesson === null && (
                  <p className="edu-all-done">{session?.guest === true ? <a href="#/signup">초급 레슨을 모두 마쳤어요 — 가입하면 중급이 열려요</a> : "모든 레슨을 마쳤어요"}</p>
                )}
              </div>
            )}
            {session !== null && <LessonComments session={session} lessonId={lesson.id} />}
          </aside>
        )}
        {briefOpen && (
          <div className="edu-brief-resize" onPointerDown={startBriefDrag} />
        )}
        {result !== null && (
          <div className={`edu-done ${result.ok ? "pass" : "fail"}`} role="status">
            {result.ok ? (
              <>
                <b>✓ 레슨 완료</b>
                {nextLesson !== null ? (
                  <button type="button" className="edu-done-next" onClick={() => onNext(nextLesson)}>
                    다음 레슨 →<span>{nextLesson.title}</span>
                  </button>
                ) : (
                  <span className="edu-done-all">{session?.guest === true ? <a href="#/signup">초급 완주 — 가입하면 중급·고급·심화가 열려요</a> : "모든 레슨을 마쳤어요"}</span>
                )}
              </>
            ) : (
              <>
                <b>{passCount} / {result.results.length} 통과</b>
                <button type="button" className="edu-done-more" onClick={() => setBriefOpen(true)}>자세히 보기</button>
              </>
            )}
            <button type="button" className="edu-done-x" onClick={() => setResult(null)} aria-label="닫기">×</button>
          </div>
        )}
        {session !== null && (
          <div className="edu-brief-user">
            <span className="edu-brief-email" title={session.guest ? "게스트" : session.email}>
              {session.guest ? "게스트" : session.email}
            </span>
            <button
              type="button"
              className="edu-btn"
              onClick={() => {
                onSignOut(async () => {
                  if (ready && session !== null && !session.guest) {
                    await pushLessonState(session, lesson.id, simulator.getSnapshot().document);
                  }
                });
              }}
            >
              로그아웃
            </button>
          </div>
        )}
        <div className="edu-player-sim">
          {ready && (
            <EditorApp key={lesson.id}
              features={{ fileActions: false, crumb: false }}
              onReset={() => { simulator.load(lesson.startDocument!); setResult(null); setStep(0); }}
              resetTooltip="레슨을 처음 상태로 되돌립니다 — 입력한 설정이 모두 지워집니다"
              resetConfirm={{ title: "레슨을 처음부터 다시 시작할까요?", body: "장비에 입력한 설정이 모두 지워지고 처음 토폴로지로 돌아갑니다. 채점 결과와 단계 진행도 처음으로 돌아갑니다.", confirmLabel: "처음부터 시작" }}
              aboutDesc="PING9 Edu — 네트워크 단계별 학습사이트"
              topbarStart={
                <div className="edu-tb">
                  <a
                    className="edu-portal-pill has-tip"
                    href={PORTAL_URL}
                    aria-label="compazplay 포털로 돌아가기"
                    title="compazplay 포털로 돌아가기"
                  >
                    <img src={compazUrl} alt="" />
                    <span className="edu-portal-realm">남극 Ping9 기지</span>
                    <i className="tb-tip tb-tip-l" role="tooltip">compazplay 메인 포털로 돌아가기</i>
                  </a>
                  <button type="button" className="edu-tb-back" onClick={onExit}>← 목록</button>
                  <span className="edu-tb-unit">{UNIT_TITLES[lesson.unit] ?? lesson.unit}</span>
                  <b className="edu-tb-title">{lesson.title}</b>
                  {lesson.level !== undefined && <i className={`edu-level lvl-${lesson.level}`}>{LEVEL_LABELS[lesson.level] ?? lesson.level}</i>}
                  {lesson.minutes !== undefined && <span className="edu-tb-minutes">~{lesson.minutes}분</span>}
                </div>
              }
              topbarEnd={
                <div className="edu-tb">
                  {/* 문제 풀이 중엔 내보내기·가져오기를 막는다 — 완성된 토폴로지를 불러와 제출하는 우회를 막음 (E6.45). 자유 연습에선 열려 있다 */}
                  <a
                    href={`${PORTAL_URL}/shelter?from=ping9&return=${encodeURIComponent(window.location.href)}`}
                    target="compaz-shelter"
                    rel="noopener noreferrer"
                    className="edu-tb-btn"
                    style={{
                      borderColor: "rgba(240, 184, 75, 0.72)",
                      color: "#ffe8b0",
                      textDecoration: "none",
                    }}
                    title="탐험 중 막혔을 때 컴파즈 쉘터를 소환해 힌트 확인"
                  >
                    ✦ 쉘터 힌트
                  </a>
                  <button type="button" className="edu-tb-btn" onClick={() => setBriefOpen((open) => !open)}>
                    {briefOpen ? "과제 닫기" : "과제 보기"}
                  </button>
                  <button type="button" className="edu-grade" onClick={() => void gradeNow()} disabled={grading}>
                    {grading ? "채점 중…" : "채점하기"}
                  </button>
                </div>
              } />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── 퀴즈 플레이어 (E6.130) ───
// 시뮬레이터 없이 선택지 문제만 푼다 — 모든 문항 정답이면 완료. 진도·과제는 같은
// Lesson 경로를 타므로 채점 기록·완료 표시가 자동으로 붙는다.

function QuizPlayer({ lesson, nextLesson, session, onExit, onPassed, onNext }: PlayerProps) {
  const [step, setStep] = useState(0);
  const [solved, setSolved] = useState<Readonly<Record<number, true>>>({});
  const [wrong, setWrong] = useState<Readonly<Record<number, number>>>({});
  const [result, setResult] = useState<GradeResult | null>(null);

  const quizSteps = lesson.steps.map((item, index) => item.quiz === undefined ? -1 : index).filter((index) => index >= 0);
  const solvedCount = quizSteps.filter((index) => solved[index] === true).length;
  const allDone = quizSteps.every((index) => solved[index] === true);

  useEffect(() => { setStep(0); setSolved({}); setWrong({}); setResult(null); }, [lesson]);
  useEffect(() => {
    if (!allDone || result !== null) return;
    const done: GradeResult = { ok: true, results: [] };
    setResult(done);
    recordAttempt(lesson.id, done, session);
    onPassed(lesson.id);
  }, [allDone, result, lesson, session, onPassed]);

  const pick = (stepIndex: number, choiceIndex: number) => {
    const quiz = lesson.steps[stepIndex]!.quiz!;
    if (solved[stepIndex] === true) return;
    if (choiceIndex === quiz.answer) {
      setSolved((prev) => ({ ...prev, [stepIndex]: true }));
      setWrong((prev) => { const next = { ...prev }; delete next[stepIndex]; return next; });
    } else {
      setWrong((prev) => ({ ...prev, [stepIndex]: choiceIndex }));
    }
  };

  const current = lesson.steps[step]!;
  const needAnswer = current.quiz !== undefined && solved[step] !== true;

  return (
    <div className="edu-player edu-quiz">
      <div className="edu-topbar">
        <a
          className="edu-portal-pill has-tip"
          href={PORTAL_URL}
          aria-label="compazplay 포털로 돌아가기"
          title="compazplay 포털로 돌아가기"
        >
          <img src={compazUrl} alt="" />
          <span className="edu-portal-realm">남극 Ping9 기지</span>
          <i className="tb-tip tb-tip-l" role="tooltip">compazplay 메인 포털로 돌아가기</i>
        </a>
        <button type="button" className="edu-tb-back" onClick={onExit}>← 목록</button>
        <span className="edu-tb-unit">{UNIT_TITLES[lesson.unit] ?? lesson.unit}</span>
        <b className="edu-tb-title">{lesson.title}</b>
        {lesson.level !== undefined && <i className={`edu-level lvl-${lesson.level}`}>{LEVEL_LABELS[lesson.level] ?? lesson.level}</i>}
        {lesson.minutes !== undefined && <span className="edu-tb-minutes">~{lesson.minutes}분</span>}
        <a
          href={`${PORTAL_URL}/shelter?from=ping9&return=${encodeURIComponent(window.location.href)}`}
          target="compaz-shelter"
          rel="noopener noreferrer"
          className="edu-tb-btn"
          style={{
            marginLeft: "auto",
            borderColor: "rgba(240, 184, 75, 0.72)",
            color: "#ffe8b0",
            textDecoration: "none",
          }}
          title="탐험 중 막혔을 때 컴파즈 쉘터를 소환해 힌트 확인"
        >
          ✦ 쉘터 힌트
        </a>
      </div>
      <div className="edu-quiz-body">
        <div className="edu-quiz-panel">
          {lesson.goals !== undefined && lesson.goals.length > 0 && (
            <ul className="edu-goals">
              {lesson.goals.map((goal, index) => (
                <li key={index}>
                  <button type="button" onClick={() => setStep(goal.step - 1)} className={step === goal.step - 1 ? "on" : ""}>
                    {goal.text}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="edu-step">
            <div className="edu-step-nav">
              <button type="button" disabled={step === 0} onClick={() => setStep((value) => value - 1)}>← 이전</button>
              <span>문제 {step + 1} / {lesson.steps.length}</span>
              <button type="button" disabled={needAnswer || step + 1 >= lesson.steps.length} onClick={() => setStep((value) => value + 1)}>
                {needAnswer ? "정답을 골라 주세요" : "다음 →"}
              </button>
            </div>
            <div className="edu-step-dots">
              {lesson.steps.map((stepItem, index) => (
                <button key={index} type="button"
                  className={`${index === step ? "on" : ""}${solved[index] === true ? " done" : ""}`}
                  onClick={() => setStep(index)}
                  aria-label={stepItem.short ?? `문제 ${index + 1}`} title={stepItem.short} />
              ))}
            </div>
            {current.chapter !== undefined && <span className="edu-eyebrow">{current.chapter}</span>}
            {current.short !== undefined && <b className="edu-step-title">{current.short}</b>}
            <Markdown text={current.text} />
            {current.callout !== undefined && (
              <p className={`edu-callout ${current.callout.kind}`}>{current.callout.text}</p>
            )}
            {current.quiz !== undefined && (
              <div className="edu-quiz-opts">
                {current.quiz.choices.map((choice, index) => {
                  const state = solved[step] === true && index === current.quiz!.answer ? "ok"
                    : wrong[step] === index ? "no" : "";
                  return (
                    <button key={index} type="button" className={`edu-quiz-opt ${state}`}
                      disabled={solved[step] === true} onClick={() => pick(step, index)}>
                      {choice}
                    </button>
                  );
                })}
                {wrong[step] !== undefined && (
                  <p className="edu-quiz-why">{current.quiz.explain ?? "다시 생각해 보세요"}</p>
                )}
                {solved[step] === true && <p className="edu-quiz-why edu-quiz-ok">정답입니다</p>}
              </div>
            )}
            {current.hint !== undefined && (
              <details className="edu-hint"><summary>힌트</summary><p>{current.hint}</p></details>
            )}
          </div>
          <h3>완료 조건</h3>
          <ul className="edu-checks">
            <li>모든 문항에 정답 ({solvedCount} / {quizSteps.length})</li>
          </ul>
          {result !== null && (
            <div className="edu-result pass">
              <b>레슨 완료</b>
              {nextLesson !== null ? (
                <button type="button" className="edu-next" onClick={() => onNext(nextLesson)}>
                  다음 레슨 →<span>{nextLesson.title}</span>
                </button>
              ) : (
                <p className="edu-all-done">{session?.guest === true ? <a href="#/signup">초급 레슨을 모두 마쳤어요 — 가입하면 중급이 열려요</a> : "모든 레슨을 마쳤어요"}</p>
              )}
            </div>
          )}
          {session !== null && <LessonComments session={session} lessonId={lesson.id} />}
        </div>
      </div>
    </div>
  );
}

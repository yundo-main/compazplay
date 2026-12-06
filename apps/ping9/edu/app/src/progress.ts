// 레슨 진도 — 게스트·비로그인은 브라우저 localStorage, 계정 로그인이면 Supabase progress 테이블에도 쓴다.
// 로그인하면 서버 진도를 가져와 로컬과 합집합으로 맞춘다 (기기 간 진도가 따라오는 경로).
// 값은 레슨 id → 통과 시각(ISO)의 맵이다

import { supabase, type EduSession } from "./auth";

const KEY = "ping9-edu-progress";

export function loadPassed(): Map<string, string> {
  try {
    const raw = localStorage.getItem(KEY);
    const list: unknown = raw === null ? {} : JSON.parse(raw);
    if (Array.isArray(list)) {
      // 옛 형식(레슨 id 배열) — 시각이 없으니 지금으로 채운다
      const now = new Date().toISOString();
      return new Map(list.filter((item): item is string => typeof item === "string").map((id) => [id, now]));
    }
    if (typeof list === "object" && list !== null) {
      return new Map(Object.entries(list).filter((entry): entry is [string, string] => typeof entry[1] === "string"));
    }
    return new Map();
  } catch {
    return new Map();
  }
}

export function markPassed(lessonId: string): Map<string, string> {
  const passed = loadPassed();
  passed.set(lessonId, new Date().toISOString());
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(passed)));
  return passed;
}

/** 통과를 서버에도 기록한다 — 게스트·미설정이면 아무것도 안 한다. RLS가 본인 행만 허용한다.
 *  실패는 조용히 삼키지 않고 로그를 남긴다 — 로컬 진도는 있으니 pullPassed가 나중에 다시 올린다 */
export async function pushPassed(lessonId: string, passedAt: string, session: EduSession): Promise<boolean> {
  if (session.guest || supabase === undefined) return false;
  const { error } = await supabase.from("progress").upsert(
    { user_id: session.id, lesson_id: lessonId, passed_at: passedAt },
    { onConflict: "user_id,lesson_id" },
  );
  if (error !== null) {
    console.warn("진도 저장 실패 —", lessonId, error.message);
    return false;
  }
  return true;
}

/** 서버 진도를 가져와 로컬과 합집합 — 로그인 직후와 완료할 때마다 부른다.
 *  로컬에만 남은 완료를 서버로 밀어 넣어 이전에 실패한 기록을 자가 치유한다 */
export async function pullPassed(session: EduSession): Promise<Map<string, string>> {
  if (session.guest || supabase === undefined) return loadPassed();
  const { data, error } = await supabase.from("progress").select("lesson_id,passed_at");
  if (error !== null) {
    console.warn("진도 불러오기 실패 —", error.message);
    return loadPassed();
  }
  const remote = new Map<string, string>(
    (data ?? []).map((row) => [String(row["lesson_id"]), String(row["passed_at"])]),
  );
  const merged = new Map([...loadPassed(), ...remote]);
  localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(merged)));
  // 로컬에만 있던 통과도 서버로 올려 다음 기기에서도 보이게 한다
  for (const [lessonId, passedAt] of merged) {
    if (!remote.has(lessonId)) void pushPassed(lessonId, passedAt, session);
  }
  return merged;
}

/** 하루의 학습 기록 — 통과한 레슨과 채점 시도 수 (E6.54 학습 기록 캘린더) */
export interface DayActivity {
  readonly passed: readonly string[];
  readonly attempts: number;
  readonly failed: number;
  /** 그날 자동 저장된 레슨 진행 — 레슨 id (E6.155) */
  readonly worked: readonly string[];
}

interface ActivityRows {
  readonly progress: readonly { readonly lesson_id: string; readonly passed_at: string }[];
  readonly attempts: readonly { readonly lesson_id: string; readonly ok: boolean; readonly created_at: string }[];
  readonly states: readonly { readonly lesson_id: string; readonly updated_at: string }[];
}

/** progress+attempts 행 묶음을 날짜별 활동으로 — 본인·학생 조회가 같은 조립을 쓴다 (E6.140) */
function collectDays(rows: ActivityRows, start: Date, end: Date): Map<string, DayActivity> {
  const days = new Map<string, { passed: string[]; attempts: number; failed: number; worked: string[] }>();
  const put = (iso: string, lessonId: string, kind: "passed" | "ok" | "fail" | "work") => {
    const date = new Date(iso);
    if (date < start || date >= end) return;
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const day = days.get(key) ?? { passed: [], attempts: 0, failed: 0, worked: [] };
    if (kind === "passed") day.passed.push(lessonId);
    else if (kind === "ok") day.attempts += 1;
    else if (kind === "fail") day.failed += 1;
    else if (!day.worked.includes(lessonId) && !day.passed.includes(lessonId)) day.worked.push(lessonId);
    days.set(key, day);
  };
  for (const row of rows.progress) put(row.passed_at, row.lesson_id, "passed");
  for (const row of rows.attempts) put(row.created_at, row.lesson_id, row.ok === true ? "ok" : "fail");
  for (const row of rows.states) put(row.updated_at, row.lesson_id, "work");
  return new Map([...days].map(([key, day]) => [key, day as DayActivity]));
}

/** 서버에서 한 사용자의 월 활동 행을 읽는다 — userId가 없으면 본인(RLS 기본), 있으면 그 학생(교사·관리자 RLS) */
async function activityRows(start: Date, end: Date, userId?: string): Promise<ActivityRows> {
  let progress = supabase!.from("progress").select("lesson_id,passed_at")
    .gte("passed_at", start.toISOString()).lt("passed_at", end.toISOString());
  let attempts = supabase!.from("attempts").select("lesson_id,ok,created_at")
    .gte("created_at", start.toISOString()).lt("created_at", end.toISOString());
  let states = supabase!.from("lesson_states").select("lesson_id,updated_at")
    .gte("updated_at", start.toISOString()).lt("updated_at", end.toISOString());
  if (userId !== undefined) {
    progress = progress.eq("user_id", userId);
    attempts = attempts.eq("user_id", userId);
    states = states.eq("user_id", userId);
  }
  const [progressResult, attemptsResult, statesResult] = await Promise.all([progress, attempts, states]);
  if (statesResult.error !== null) console.warn("레슨 진행 활동 조회 실패 —", statesResult.error.message);
  return {
    progress: (progressResult.data ?? []) as ActivityRows["progress"],
    attempts: (attemptsResult.data ?? []) as ActivityRows["attempts"],
    states: statesResult.error === null ? (statesResult.data ?? []) as ActivityRows["states"] : [],
  };
}

/** 월별 학습 기록 — 날짜 키(`yyyy-mm-dd`) → 활동. 로그인은 서버 진도+시도, 게스트는 로컬 통과만 */
export async function monthActivity(session: EduSession, year: number, month: number): Promise<Map<string, DayActivity>> {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  if (session.guest || supabase === undefined) {
    const progress = [...loadPassed()].map(([lessonId, iso]) => ({ lesson_id: lessonId, passed_at: iso }));
    return collectDays({ progress, attempts: [], states: [] }, start, end);
  }
  return collectDays(await activityRows(start, end), start, end);
}

/** 학생 한 명의 월별 학습 기록 — 교사·관리자가 학생 캘린더를 볼 때. RLS가 담당 반 멤버 행만 연다 (E6.140) */
export async function monthActivityOf(userId: string, year: number, month: number): Promise<Map<string, DayActivity>> {
  const start = new Date(year, month, 1);
  const end = new Date(year, month + 1, 1);
  if (supabase === undefined) return new Map();
  return collectDays(await activityRows(start, end, userId), start, end);
}

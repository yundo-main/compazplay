// 공지사항 섹션 — 전체·클래스별·교사 대상 탭 (E6.53)
// 학생·교사 대시보드가 공용으로 쓴다. 읽기 범위는 RLS가 거르고,
// 쓰기는 관리자(모든 범위)·배정 교사(자기 반)만 가능하다.

import { useEffect, useState } from "react";
import { supabase, type EduSession } from "./auth";
import type { EduClass } from "./classes";

export type NoticeScope = "global" | "class" | "teacher";

export interface Notice {
  readonly id: string;
  readonly scope: NoticeScope;
  readonly classId: string | null;
  readonly className: string | null;
  readonly title: string;
  readonly body: string;
  readonly authorId: string | null;
  readonly createdAt: string;
}

function ready(session: EduSession | null): boolean {
  return session !== null && !session.guest && supabase !== undefined;
}

/** 내게 보이는 공지 목록 — RLS가 범위(전체·내 반·교사용)를 거른다. 실패하면 error에 메시지 */
export async function listNotices(session: EduSession): Promise<{ items: Notice[]; error: string | null }> {
  if (!ready(session)) return { items: [], error: null };
  const { data, error } = await supabase!
    .from("notices")
    .select("id,scope,class_id,title,body,author_id,created_at,classes(name)")
    .order("created_at", { ascending: false });
  const items = (data ?? []).map((row) => {
    const raw = row["classes"] as unknown;
    const cls = (Array.isArray(raw) ? raw[0] : raw) as { name: string } | null | undefined;
    return {
      id: String(row["id"]),
      scope: row["scope"] as NoticeScope,
      classId: row["class_id"] === null ? null : String(row["class_id"]),
      className: cls == null ? null : String(cls.name),
      title: String(row["title"]),
      body: String(row["body"]),
      authorId: row["author_id"] === null ? null : String(row["author_id"]),
      createdAt: String(row["created_at"]),
    };
  });
  return { items, error: error?.message ?? null };
}

/** 공지 쓰기 — 관리자는 모든 범위, 교사는 배정 반 공지만 (RLS 검증) */
export async function createNotice(
  session: EduSession,
  scope: NoticeScope,
  classId: string | null,
  title: string,
  body: string,
): Promise<string | null> {
  if (!ready(session)) return "로그인이 필요해요";
  if (title.trim() === "" || body.trim() === "") return "제목과 내용을 적어 주세요";
  const { error } = await supabase!.from("notices").insert({
    scope,
    class_id: scope === "class" ? classId : null,
    title: title.trim(),
    body: body.trim(),
    author_id: session.id,
  });
  return error?.message ?? null;
}

/** 공지 지우기 — 관리자 또는 작성자 본인 */
export async function deleteNotice(id: string): Promise<string | null> {
  if (supabase === undefined) return "로그인이 필요해요";
  const { error } = await supabase.from("notices").delete().eq("id", id);
  return error?.message ?? null;
}


const SCOPE_LABELS: Record<NoticeScope, string> = {
  global: "전체",
  class: "클래스별",
  teacher: "교사 대상",
};

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function NoticeSection({ session, classes }: {
  readonly session: EduSession;
  /** 클래스별 공지 작성·표시 기준 반 — 학생은 들어간 반, 교사는 다루는 반 */
  readonly classes: readonly EduClass[];
}) {
  const isStaff = session.role === "teacher" || session.role === "admin";
  const [items, setItems] = useState<Notice[] | null>(null);
  const [tab, setTab] = useState<NoticeScope>("global");
  const [writing, setWriting] = useState(false);
  const [scope, setScope] = useState<NoticeScope>(session.role === "admin" ? "global" : "class");
  const [classId, setClassId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = () => void listNotices(session).then(({ items: list, error: problem }) => {
    setItems(list);
    if (problem !== null) setError(`공지를 불러오지 못했어요 — ${problem.includes("notices") ? "notices.sql을 Supabase에서 실행해 주세요" : problem}`);
  });
  useEffect(refresh, [session]);

  const shown = (items ?? []).filter((item) => item.scope === tab);

  const submit = async () => {
    setBusy(true);
    const problem = await createNotice(session, scope, scope === "class" ? classId || null : null, title, body);
    setBusy(false);
    if (problem !== null) { setError(problem); return; }
    setTitle(""); setBody(""); setError(null); setWriting(false);
    refresh();
  };

  const remove = async (id: string) => {
    const problem = await deleteNotice(id);
    if (problem !== null) { setError(problem); return; }
    refresh();
  };

  return (
    <div className="edu-sec edu-notice-board">
      <b className="edu-eyebrow">공지사항</b>
      {session.guest ? (
        <section className="edu-card"><p className="edu-note">공지는 로그인해야 볼 수 있어요 — <a href="#/login">로그인</a>해 주세요</p></section>
      ) : (
        <>
          <div className="edu-tabs" role="tablist">
            {(["global", "class", "teacher"] as const)
              .filter((key) => key !== "teacher" || isStaff)
              .map((key) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key}
                  className={`edu-tab${tab === key ? " on" : ""}`} onClick={() => setTab(key)}>
                  {SCOPE_LABELS[key]}
                </button>
              ))}
            {isStaff && (
              <button type="button" className="edu-tab edu-tab-write" onClick={() => setWriting(!writing)}>
                {writing ? "닫기" : "+ 공지 쓰기"}
              </button>
            )}
          </div>

          {writing && isStaff && (
            <section className="edu-card edu-post-form">
              <div className="edu-join-row">
                <select value={scope} onChange={(event) => setScope(event.target.value as NoticeScope)}>
                  {session.role === "admin" && <option value="global">전체</option>}
                  <option value="class">클래스별</option>
                  {session.role === "admin" && <option value="teacher">교사 대상</option>}
                </select>
                {scope === "class" && (
                  <select value={classId} onChange={(event) => setClassId(event.target.value)}>
                    <option value="">반 선택…</option>
                    {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
                  </select>
                )}
                <input value={title} maxLength={80} placeholder="공지 제목"
                  onChange={(event) => setTitle(event.target.value)} />
              </div>
              <textarea value={body} rows={4} placeholder="공지 내용을 적어 주세요"
                onChange={(event) => setBody(event.target.value)} />
              <div className="edu-join-row">
                <button type="button" className="edu-btn-pop"
                  disabled={busy || title.trim() === "" || body.trim() === "" || (scope === "class" && classId === "")}
                  onClick={() => void submit()}>
                  {busy ? "올리는 중…" : "공지 올리기"}
                </button>
              </div>
              {error !== null && <p className="edu-note">{error}</p>}
            </section>
          )}
          {error !== null && !writing && <p className="edu-note">{error}</p>}

          {items === null ? (
            <section className="edu-card"><div className="edu-skel" aria-hidden="true"><i /><i /></div></section>
          ) : shown.length === 0 ? (
            <section className="edu-card"><p className="edu-note">공지가 없어요</p></section>
          ) : (
            shown.map((item) => (
              <section key={item.id} className="edu-card edu-post">
                <div className="edu-post-head">
                  <i className={`edu-post-tag ${item.scope}`}>
                    {item.scope === "class" ? (item.className ?? "반") : SCOPE_LABELS[item.scope]}
                  </i>
                  <b className="edu-post-title">{item.title}</b>
                  <span className="edu-post-meta">{dateLabel(item.createdAt)}</span>
                  {(session.role === "admin" || item.authorId === session.id) && (
                    <button type="button" className="edu-post-del" onClick={() => void remove(item.id)}>삭제</button>
                  )}
                </div>
                <p className="edu-post-body">{item.body}</p>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}

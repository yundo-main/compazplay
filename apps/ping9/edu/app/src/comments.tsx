// 문제별 댓글 — 레슨마다 다는 공개 Q&A (E6.55)
// 로그인한 사용자가 읽고 쓰고, 지우는 건 본인 또는 교사·관리자.

import { useEffect, useState } from "react";
import { supabase, type EduSession } from "./auth";

export interface LessonComment {
  readonly id: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly body: string;
  readonly createdAt: string;
  /** 답글이면 부모 댓글 id — 최상위 댓글은 null (E6.72) */
  readonly parentId: string | null;
}

async function listComments(lessonId: string): Promise<{ items: LessonComment[]; error: string | null }> {
  if (supabase === undefined) return { items: [], error: null };
  const { data, error } = await supabase
    .from("lesson_comments")
    .select("id,user_id,author_name,body,parent_id,created_at")
    .eq("lesson_id", lessonId)
    .order("created_at");
  return {
    items: (data ?? []).map((row) => ({
      id: String(row["id"]),
      authorId: String(row["user_id"]),
      authorName: String(row["author_name"] ?? "학생"),
      body: String(row["body"]),
      createdAt: String(row["created_at"]),
      parentId: row["parent_id"] === null || row["parent_id"] === undefined ? null : String(row["parent_id"]),
    })),
    error: error?.message ?? null,
  };
}

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function LessonComments({ session, lessonId }: {
  readonly session: EduSession;
  readonly lessonId: string;
}) {
  const [items, setItems] = useState<LessonComment[] | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");

  const refresh = () => void listComments(lessonId).then(({ items: list, error: problem }) => {
    setItems(list);
    if (problem !== null) setError(`댓글을 불러오지 못했어요 — ${problem.includes("parent_id") ? "comments-replies.sql을 Supabase에서 실행해 주세요" : problem.includes("lesson_comments") ? "comments.sql을 Supabase에서 실행해 주세요" : problem}`);
  });
  useEffect(refresh, [lessonId]);

  const submit = async (parentId: string | null = null) => {
    if (supabase === undefined) return;
    const body = (parentId === null ? draft : replyDraft).trim();
    setBusy(true);
    const { error: problem } = await supabase.from("lesson_comments")
      .insert({ lesson_id: lessonId, user_id: session.id, author_name: session.name, body, parent_id: parentId });
    setBusy(false);
    if (problem !== null) { setError(problem.message); return; }
    if (parentId === null) { setDraft(""); } else { setReplyDraft(""); setReplyTo(null); }
    setError(null);
    refresh();
  };

  const remove = async (id: string) => {
    if (supabase === undefined) return;
    const { error: problem } = await supabase.from("lesson_comments").delete().eq("id", id);
    if (problem !== null) { setError(problem.message); return; }
    refresh();
  };

  const canDelete = (item: LessonComment) =>
    item.authorId === session.id || session.role === "teacher" || session.role === "admin";

  return (
    <div className="edu-comments">
      <h3>댓글 {items !== null && items.length > 0 ? items.length : ""}</h3>
      {session.guest ? (
        <p className="edu-note">댓글은 로그인해야 볼 수 있어요</p>
      ) : (
        <>
          {items === null ? (
            <div className="edu-skel" aria-hidden="true"><i /><i /></div>
          ) : items.length === 0 ? (
            <p className="edu-note">첫 댓글을 남겨 보세요 — 막히는 부분을 물어봐도 좋아요</p>
          ) : (
            <ul className="edu-comment-list">
              {items.filter((item) => item.parentId === null).map((item) => {
                // 스레드 — 최상위 댓글 아래에 답글·답글의 답글을 평탄하게 붙인다.
                // parentId는 직접 부모를 가리키니, 루트가 아닌 댓글에 단 답글엔 "→ 작성자"를 표시한다 (E6.114)
                const replies: LessonComment[] = [];
                const walk = (parent: LessonComment) => {
                  for (const r of items.filter((c) => c.parentId === parent.id)) {
                    replies.push(r);
                    walk(r);
                  }
                };
                walk(item);
                const authorOf = (id: string | null) => items.find((c) => c.id === id)?.authorName;
                const row = (c: LessonComment, reply: boolean) => (
                  <li key={c.id} className={`edu-comment${reply ? " edu-comment-reply" : ""}`}>
                    <div className="edu-comment-head">
                      <b>{c.authorName}</b>
                      {reply && c.parentId !== item.id && authorOf(c.parentId) !== undefined && (
                        <span>→ {authorOf(c.parentId)}</span>
                      )}
                      <span>{dateLabel(c.createdAt)}</span>
                      <button type="button" className="edu-link-btn"
                        onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyDraft(""); }}>
                        답글
                      </button>
                      {canDelete(c) && (
                        <button type="button" className="edu-post-del" onClick={() => void remove(c.id)}>삭제</button>
                      )}
                    </div>
                    <p>{c.body}</p>
                    {replyTo === c.id && (
                      <div className="edu-comment-form edu-comment-reply-form">
                        <textarea value={replyDraft} rows={2} maxLength={500} autoFocus
                          placeholder={`${c.authorName}에게 답글`}
                          onChange={(event) => setReplyDraft(event.target.value)} />
                        <button type="button" className="edu-btn-pop" disabled={busy || replyDraft.trim() === ""}
                          onClick={() => void submit(c.id)}>
                          {busy ? "…" : "답글 등록"}
                        </button>
                      </div>
                    )}
                  </li>
                );
                return (
                  <li key={item.id}>
                    <ul className="edu-comment-list">{[row(item, false), ...replies.map((r) => row(r, true))]}</ul>
                  </li>
                );
              })}
            </ul>
          )}
          <div className="edu-comment-form">
            <textarea value={draft} rows={2} maxLength={500} placeholder="질문이나 생각을 적어 주세요"
              onChange={(event) => setDraft(event.target.value)} />
            <button type="button" className="edu-btn-pop" disabled={busy || draft.trim() === ""}
              onClick={() => void submit()}>
              {busy ? "…" : "등록"}
            </button>
          </div>
          {error !== null && <p className="edu-note">{error}</p>}
        </>
      )}
    </div>
  );
}

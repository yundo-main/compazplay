// Q&A 게시판 — 레슨과 무관하게 올리는 질문·답변 (E6.118)
// 로그인한 사용자가 읽고 쓰고, 지우는 건 본인 또는 교사·관리자.
// 스레드는 댓글(E6.114)과 같은 규칙: 답글의 답글은 최상위 아래 평탄 + "→ 대상" 표시.

import { useEffect, useState } from "react";
import { supabase, type EduSession } from "./auth";

export interface QnaPost {
  readonly id: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly title: string;
  readonly body: string;
  readonly createdAt: string;
  readonly answers: number;
}

export interface QnaComment {
  readonly id: string;
  readonly authorId: string;
  readonly authorName: string;
  readonly body: string;
  readonly createdAt: string;
  readonly parentId: string | null;
}

async function listPosts(): Promise<{ items: QnaPost[]; error: string | null }> {
  if (supabase === undefined) return { items: [], error: null };
  const posts = await supabase.from("qna_posts")
    .select("id,user_id,author_name,title,body,created_at")
    .order("created_at", { ascending: false });
  if (posts.error !== null) return { items: [], error: posts.error.message };
  const comments = await supabase.from("qna_comments").select("post_id");
  const counts = new Map<string, number>();
  for (const row of comments.data ?? []) {
    const pid = String(row["post_id"]);
    counts.set(pid, (counts.get(pid) ?? 0) + 1);
  }
  return {
    items: (posts.data ?? []).map((row) => ({
      id: String(row["id"]),
      authorId: String(row["user_id"]),
      authorName: String(row["author_name"] ?? "학생"),
      title: String(row["title"]),
      body: String(row["body"]),
      createdAt: String(row["created_at"]),
      answers: counts.get(String(row["id"])) ?? 0,
    })),
    error: null,
  };
}

async function listComments(postId: string): Promise<QnaComment[]> {
  if (supabase === undefined) return [];
  const { data } = await supabase.from("qna_comments")
    .select("id,user_id,author_name,body,parent_id,created_at")
    .eq("post_id", postId).order("created_at");
  return (data ?? []).map((row) => ({
    id: String(row["id"]),
    authorId: String(row["user_id"]),
    authorName: String(row["author_name"] ?? "학생"),
    body: String(row["body"]),
    createdAt: String(row["created_at"]),
    parentId: row["parent_id"] === null || row["parent_id"] === undefined ? null : String(row["parent_id"]),
  }));
}

function dateLabel(iso: string): string {
  return new Date(iso).toLocaleString("ko-KR", { month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export function QnaBoard({ session }: { readonly session: EduSession }) {
  const [posts, setPosts] = useState<QnaPost[] | null>(null);
  const [selected, setSelected] = useState<QnaPost | null>(null);
  const [comments, setComments] = useState<QnaComment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [writing, setWriting] = useState(false);

  const refresh = () => void listPosts().then(({ items, error: problem }) => {
    setPosts(items);
    if (problem !== null) setError(`글을 불러오지 못했어요 — ${problem.includes("qna_") ? "qna.sql을 Supabase에서 실행해 주세요" : problem}`);
  });
  useEffect(refresh, [session.id]);

  const open = (post: QnaPost) => {
    setSelected(post);
    setComments(null);
    void listComments(post.id).then(setComments);
  };

  const submitPost = async () => {
    if (supabase === undefined) return;
    setBusy(true);
    const { error: problem } = await supabase.from("qna_posts")
      .insert({ user_id: session.id, author_name: session.name, title: title.trim(), body: body.trim() });
    setBusy(false);
    if (problem !== null) { setError(problem.message); return; }
    setTitle(""); setBody(""); setWriting(false); setError(null);
    refresh();
  };

  const submitComment = async (parentId: string | null = null) => {
    if (supabase === undefined || selected === null) return;
    const text = (parentId === null ? draft : replyDraft).trim();
    setBusy(true);
    const { error: problem } = await supabase.from("qna_comments")
      .insert({ post_id: selected.id, user_id: session.id, author_name: session.name, body: text, parent_id: parentId });
    setBusy(false);
    if (problem !== null) { setError(problem.message); return; }
    if (parentId === null) { setDraft(""); } else { setReplyDraft(""); setReplyTo(null); }
    setError(null);
    void listComments(selected.id).then(setComments);
    refresh();
  };

  const remove = async (table: "qna_posts" | "qna_comments", id: string) => {
    if (supabase === undefined) return;
    const { error: problem } = await supabase.from(table).delete().eq("id", id);
    if (problem !== null) { setError(problem.message); return; }
    if (table === "qna_posts") { setSelected(null); refresh(); }
    else if (selected !== null) { void listComments(selected.id).then(setComments); refresh(); }
  };

  const canDelete = (authorId: string) =>
    authorId === session.id || session.role === "teacher" || session.role === "admin";

  if (session.guest) {
    return (
      <div className="edu-sec">
        <b className="edu-eyebrow">Q&A</b>
        <section className="edu-card"><p className="edu-note">Q&A는 로그인해야 쓸 수 있어요 — <a href="#/signup">가입</a>하고 질문해 보세요</p></section>
      </div>
    );
  }

  if (selected !== null) {
    const roots = (comments ?? []).filter((c) => c.parentId === null);
    const authorOf = (id: string | null) => comments?.find((c) => c.id === id)?.authorName;
    const thread = (root: QnaComment): QnaComment[] => {
      const out: QnaComment[] = [];
      const walk = (parent: QnaComment) => {
        for (const r of (comments ?? []).filter((c) => c.parentId === parent.id)) {
          out.push(r);
          walk(r);
        }
      };
      walk(root);
      return out;
    };
    const row = (c: QnaComment, root: QnaComment | null) => (
      <li key={c.id} className={`edu-comment${root !== null ? " edu-comment-reply" : ""}`}>
        <div className="edu-comment-head">
          <b>{c.authorName}</b>
          {root !== null && c.parentId !== root.id && authorOf(c.parentId) !== undefined && (
            <span>→ {authorOf(c.parentId)}</span>
          )}
          <span>{dateLabel(c.createdAt)}</span>
          <button type="button" className="edu-link-btn"
            onClick={() => { setReplyTo(replyTo === c.id ? null : c.id); setReplyDraft(""); }}>
            답글
          </button>
          {canDelete(c.authorId) && (
            <button type="button" className="edu-post-del" onClick={() => void remove("qna_comments", c.id)}>삭제</button>
          )}
        </div>
        <p>{c.body}</p>
        {replyTo === c.id && (
          <div className="edu-comment-form edu-comment-reply-form">
            <textarea value={replyDraft} rows={2} maxLength={500} autoFocus
              placeholder={`${c.authorName}에게 답글`}
              onChange={(event) => setReplyDraft(event.target.value)} />
            <button type="button" className="edu-btn-pop" disabled={busy || replyDraft.trim() === ""}
              onClick={() => void submitComment(c.id)}>
              {busy ? "…" : "답글 등록"}
            </button>
          </div>
        )}
      </li>
    );
    return (
      <div className="edu-sec">
        <b className="edu-eyebrow">Q&A</b>
        <section className="edu-card">
          <div className="edu-comment-head">
            <b>{selected.title}</b>
            <span>{selected.authorName} · {dateLabel(selected.createdAt)}</span>
            {canDelete(selected.authorId) && (
              <button type="button" className="edu-post-del" onClick={() => void remove("qna_posts", selected.id)}>삭제</button>
            )}
          </div>
          <p>{selected.body}</p>
        </section>
        <div className="edu-comments">
          <h3>답글 {(comments ?? []).length > 0 ? (comments ?? []).length : ""}</h3>
          {comments === null ? (
            <div className="edu-skel" aria-hidden="true"><i /><i /></div>
          ) : (
            <ul className="edu-comment-list">
              {roots.map((root) => (
                <li key={root.id}>
                  <ul className="edu-comment-list">{[row(root, null), ...thread(root).map((r) => row(r, root))]}</ul>
                </li>
              ))}
            </ul>
          )}
          <div className="edu-comment-form">
            <textarea value={draft} rows={2} maxLength={500} placeholder="답글을 적어 주세요"
              onChange={(event) => setDraft(event.target.value)} />
            <button type="button" className="edu-btn-pop" disabled={busy || draft.trim() === ""}
              onClick={() => void submitComment()}>
              {busy ? "…" : "등록"}
            </button>
          </div>
          {error !== null && <p className="edu-note">{error}</p>}
        </div>
        <p className="edu-note"><button type="button" className="edu-btn" onClick={() => setSelected(null)}>← 목록으로</button></p>
      </div>
    );
  }

  return (
    <div className="edu-sec">
      <b className="edu-eyebrow">Q&A</b>
      <p className="edu-note">막히는 부분·궁금한 것을 자유롭게 물어보세요 — 로그인한 누구나 답글을 달 수 있어요</p>
      <section className="edu-card">
        <div className="edu-comment-head">
          <b>질문하기</b>
          <button type="button" className="edu-link-btn" onClick={() => setWriting(!writing)}>
            {writing ? "접기" : "글쓰기"}
          </button>
        </div>
        {writing && (
          <>
            <div className="edu-comment-form" style={{ marginTop: 8 }}>
              <textarea value={title} rows={1} maxLength={100} placeholder="제목"
                onChange={(event) => setTitle(event.target.value)} />
            </div>
            <div className="edu-comment-form" style={{ marginTop: 6 }}>
              <textarea value={body} rows={3} maxLength={2000} placeholder="내용 — 어디서 막혔는지, 뭘 했는지 써 주세요"
                onChange={(event) => setBody(event.target.value)} />
              <button type="button" className="edu-btn-pop" disabled={busy || title.trim() === "" || body.trim() === ""}
                onClick={() => void submitPost()}>
                {busy ? "…" : "등록"}
              </button>
            </div>
          </>
        )}
      </section>
      {posts === null ? (
        <section className="edu-card"><div className="edu-skel" aria-hidden="true"><i /><i /></div></section>
      ) : posts.length === 0 ? (
        <section className="edu-card"><p className="edu-note">아직 질문이 없어요 — 첫 질문을 올려 보세요</p></section>
      ) : (
        <section className="edu-card">
          <ul className="edu-lessons">
            {posts.map((post) => (
              <li key={post.id} className="edu-lesson-row">
                <span className="edu-mark">?</span>
                <button type="button" className="edu-qna-title" onClick={() => open(post)}>{post.title}</button>
                <span className="edu-when">
                  {post.answers > 0 && <i className="edu-level lvl-tag">답글 {post.answers}</i>}{" "}
                  {post.authorName} · {dateLabel(post.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {error !== null && <section className="edu-card"><p className="edu-note">{error}</p></section>}
    </div>
  );
}

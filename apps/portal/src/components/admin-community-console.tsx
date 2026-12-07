"use client";

import { useCallback, useEffect, useState } from "react";
import { MessageSquare, Plus, RefreshCw, Send, Trash2 } from "lucide-react";
import {
  createNotice,
  createQnaComment,
  deleteNotice,
  deleteQnaComment,
  deleteQnaPost,
  listAdminClasses,
  listNotices,
  listQnaComments,
  listQnaPosts,
  type EduClassRow,
  type NoticeRow,
  type NoticeScope,
  type QnaCommentRow,
  type QnaPostRow,
} from "@/lib/admin-ping9";

interface AdminCommunityConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

const SCOPE_LABELS: Record<NoticeScope, string> = {
  global: "전체 공지",
  class: "반별 공지",
  teacher: "교사 전용",
};

export function AdminCommunityConsole({
  isAdmin,
  supabaseConfigured,
}: AdminCommunityConsoleProps) {
  const [classes, setClasses] = useState<EduClassRow[]>([]);
  const [notices, setNotices] = useState<NoticeRow[]>([]);
  const [posts, setPosts] = useState<QnaPostRow[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<string>("");
  const [comments, setComments] = useState<QnaCommentRow[]>([]);
  const [scope, setScope] = useState<NoticeScope>(isAdmin ? "global" : "class");
  const [noticeClassId, setNoticeClassId] = useState<string>("");
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeBody, setNoticeBody] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    if (!supabaseConfigured) return;
    const [cls, nRes, qRes] = await Promise.all([
      listAdminClasses(),
      listNotices(),
      listQnaPosts(),
    ]);
    setClasses(cls);
    if (cls.length > 0 && !noticeClassId) setNoticeClassId(cls[0].id);
    if (nRes.error) setError(nRes.error);
    if (qRes.error) setError(qRes.error);
    setNotices(nRes.items);
    setPosts(qRes.items);
    if (qRes.items.length > 0 && !selectedPostId) {
      setSelectedPostId(qRes.items[0].id);
    }
  }, [noticeClassId, selectedPostId, supabaseConfigured]);

  const loadComments = useCallback(async (postId: string) => {
    if (!postId || !supabaseConfigured) return;
    const rows = await listQnaComments(postId);
    setComments(rows);
  }, [supabaseConfigured]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (selectedPostId) void loadComments(selectedPostId);
  }, [selectedPostId, loadComments]);

  async function handleCreateNotice(e: React.FormEvent) {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeBody.trim()) return;
    setError(null);
    const err = await createNotice(scope, noticeClassId || null, noticeTitle, noticeBody);
    if (err) {
      setError(err);
      return;
    }
    setNoticeTitle("");
    setNoticeBody("");
    setMessage("공지사항을 등록했습니다.");
    await loadAll();
  }

  async function handleDeleteNotice(id: string) {
    const err = await deleteNotice(id);
    if (err) {
      setError(err);
      return;
    }
    setMessage("공지사항을 삭제했습니다.");
    await loadAll();
  }

  async function handleReply(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPostId || !replyBody.trim()) return;
    const err = await createQnaComment(selectedPostId, replyBody);
    if (err) {
      setError(err);
      return;
    }
    setReplyBody("");
    await Promise.all([loadComments(selectedPostId), loadAll()]);
  }

  async function handleDeletePost(id: string) {
    if (!window.confirm("이 Q&A 게시글을 삭제할까요?")) return;
    const err = await deleteQnaPost(id);
    if (err) {
      setError(err);
      return;
    }
    if (selectedPostId === id) {
      setSelectedPostId("");
      setComments([]);
    }
    await loadAll();
  }

  async function handleDeleteComment(id: string) {
    const err = await deleteQnaComment(id);
    if (err) {
      setError(err);
      return;
    }
    if (selectedPostId) await loadComments(selectedPostId);
  }

  const selectedPost = posts.find((p) => p.id === selectedPostId) ?? null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold">공지사항 · Q&amp;A 통합 관리</h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            전체·반별·교사용 공지를 발행하고 학습자 Q&amp;A 스레드에 답변합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>새로고침</span>
        </button>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-[var(--patina)]/40 bg-[var(--patina-soft)] px-4 py-2.5 text-xs text-[var(--patina)]">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 공지사항 */}
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <h2 className="font-display text-base font-bold">공지사항 ({notices.length})</h2>
          <form onSubmit={handleCreateNotice} className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as NoticeScope)}
                className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
              >
                {isAdmin && <option value="global">전체 공지</option>}
                <option value="class">반별 공지</option>
                {isAdmin && <option value="teacher">교사 전용</option>}
              </select>
              {scope === "class" && (
                <select
                  value={noticeClassId}
                  onChange={(e) => setNoticeClassId(e.target.value)}
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs"
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <input
              type="text"
              value={noticeTitle}
              onChange={(e) => setNoticeTitle(e.target.value)}
              placeholder="공지 제목"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={noticeBody}
              onChange={(e) => setNoticeBody(e.target.value)}
              placeholder="공지 내용을 입력하세요"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>공지 등록</span>
            </button>
          </form>

          <div className="space-y-2 max-h-[380px] overflow-y-auto">
            {notices.map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="rounded bg-[var(--primary)]/15 px-1.5 py-0.5 text-[10px] font-bold text-[var(--primary)]">
                      {SCOPE_LABELS[n.scope]}
                      {n.className ? ` · ${n.className}` : ""}
                    </span>
                    <strong className="truncate">{n.title}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleDeleteNotice(n.id)}
                    className="text-red-500 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[var(--fg-muted)] whitespace-pre-wrap">{n.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Q&A */}
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-bold">Q&amp;A 질문 목록 ({posts.length})</h2>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto">
            {posts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPostId(p.id)}
                className={`w-full text-left rounded-xl border px-3 py-2 text-xs transition cursor-pointer ${
                  selectedPostId === p.id
                    ? "border-[var(--primary)] bg-[var(--primary)]/10"
                    : "border-[var(--border)] bg-[var(--surface-subtle)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="truncate">{p.title}</strong>
                  <span className="font-mono text-[10px] text-[var(--fg-muted)] shrink-0">
                    답변 {p.answers}
                  </span>
                </div>
                <div className="text-[11px] text-[var(--fg-muted)] mt-0.5">{p.authorName}</div>
              </button>
            ))}
          </div>

          {selectedPost && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-sm">{selectedPost.title}</h3>
                  <p className="mt-1 text-xs text-[var(--fg-muted)] whitespace-pre-wrap">
                    {selectedPost.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDeletePost(selectedPost.id)}
                  className="text-red-500 hover:text-red-400 cursor-pointer shrink-0"
                  title="질문 삭제"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2 border-t border-[var(--border)] pt-2.5 max-h-44 overflow-y-auto">
                {comments.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between gap-2 rounded-lg bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                  >
                    <div>
                      <strong className="text-[var(--primary)]">{c.authorName}</strong>
                      <p className="text-[var(--fg-muted)] whitespace-pre-wrap">{c.body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(c.id)}
                      className="text-red-500 hover:text-red-400 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleReply} className="flex items-center gap-2">
                <input
                  type="text"
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  placeholder="관리자 답변 작성..."
                  className="flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[var(--patina)] px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>답변</span>
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

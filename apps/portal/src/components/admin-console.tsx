"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CompassLogo } from "@/components/compass-logo";
import { LogoutConfirmButton } from "@/components/logout-confirm-button";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import {
  AUTH_MODE_LABELS,
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type PortalAccessLog,
  type PortalSite,
} from "@/lib/portal-types";
import {
  createPortalSite,
  deletePortalSite,
  togglePortalSiteActive,
} from "@/app/admin/actions";

interface AdminConsoleProps {
  initialSites: PortalSite[];
  initialLogs: PortalAccessLog[];
  supabaseConfigured: boolean;
  embeddedInShell?: boolean;
}

export function AdminConsole({
  initialSites,
  initialLogs,
  supabaseConfigured,
  embeddedInShell = false,
}: AdminConsoleProps) {
  const router = useRouter();
  const [sites, setSites] = useState<PortalSite[]>(initialSites);
  const [showForm, setShowForm] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setSites(initialSites);
  }, [initialSites]);

  function handleCreate(formData: FormData) {
    setStatusMessage(null);
    setStatusError(false);
    if (!supabaseConfigured) {
      const slug = String(formData.get("slug") ?? "").trim();
      const title = String(formData.get("title") ?? "").trim();
      const url = String(formData.get("url") ?? "").trim();
      if (!slug || !title || !url) return;

      setSites((prev) => [
        {
          id: `draft-${Date.now()}`,
          slug,
          title,
          description: String(formData.get("description") ?? ""),
          url,
          category: (formData.get("category") as PortalSite["category"]) ?? "course",
          badge: String(formData.get("badge") ?? "") || null,
          visibility:
            (formData.get("visibility") as PortalSite["visibility"]) ?? "authenticated",
          auth_mode: (formData.get("auth_mode") as PortalSite["auth_mode"]) ?? "supabase_sso",
          sort_order: Number(formData.get("sort_order") ?? 100),
          is_active: true,
        },
        ...prev,
      ]);
      setShowForm(false);
      setStatusMessage("초안 미리보기 목록에 추가했습니다 (Supabase 연결 시 DB에 영구 저장됩니다).");
      return;
    }

    startTransition(async () => {
      const res = await createPortalSite(formData);
      setStatusMessage(res.message);
      setStatusError(!res.ok);
      if (res.ok) {
        if (res.site) {
          const created = res.site;
          setSites((prev) => {
            const withoutDup = prev.filter((item) => item.id !== created.id);
            return [...withoutDup, created].sort((a, b) => a.sort_order - b.sort_order);
          });
        }
        setShowForm(false);
        router.refresh();
      }
    });
  }

  function handleToggle(site: PortalSite) {
    setStatusMessage(null);
    setStatusError(false);
    const nextActive = !site.is_active;
    if (!supabaseConfigured) {
      setSites((prev) =>
        prev.map((item) => (item.id === site.id ? { ...item, is_active: nextActive } : item))
      );
      setStatusMessage(
        `${site.title}: ${nextActive ? "활성화(미리보기)" : "숨김(미리보기)"}`
      );
      return;
    }

    startTransition(async () => {
      const res = await togglePortalSiteActive(site.id, nextActive);
      setStatusMessage(res.message);
      setStatusError(!res.ok);
      if (res.ok) {
        setSites((prev) =>
          prev.map((item) => (item.id === site.id ? { ...item, is_active: nextActive } : item))
        );
        router.refresh();
      }
    });
  }

  function handleDelete(site: PortalSite) {
    setStatusMessage(null);
    setStatusError(false);
    if (!supabaseConfigured) {
      setSites((prev) => prev.filter((item) => item.id !== site.id));
      setStatusMessage(`${site.title} 항목을 미리보기에서 제거했습니다.`);
      return;
    }

    startTransition(async () => {
      const res = await deletePortalSite(site.id);
      setStatusMessage(res.message);
      setStatusError(!res.ok);
      if (res.ok) {
        setSites((prev) => prev.filter((item) => item.id !== site.id));
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {embeddedInShell ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">
              교육 사이트 · 접속 로그
            </h1>
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              포털에 연결할 교육 사이트를 등록·노출 전환하고 최근 접속 로그를 확인합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{showForm ? "등록 폼 닫기" : "새 교육 사이트 등록"}</span>
          </button>
        </header>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              title="compazplay 메인 페이지로 돌아가기"
              aria-label="compazplay 메인 페이지로 돌아가기"
              className="shrink-0 rounded-full transition hover:opacity-85"
            >
              <CompassLogo className="w-10 h-10" />
            </Link>
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>포털로 돌아가기</span>
              </Link>
              <h1 className="font-display text-2xl font-bold tracking-tight mt-0.5">
                compazplay 관리자 콘솔
              </h1>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                연결할 교육 사이트 등록, 노출/숨김 전환, 접속 로그를 관리합니다.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <nav
              aria-label="관리자 섹션 전환"
              className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs"
            >
              <Link
                href="/admin/trainees"
                className="px-3 py-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
              >
                교육생 관제
              </Link>
              <Link
                href="/admin/roadmaps"
                className="px-3 py-1.5 rounded-lg text-[var(--fg-muted)] hover:text-[var(--fg)] transition"
              >
                교육생 로드맵 관리
              </Link>
              <span className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--primary-fg)] font-semibold">
                교육 사이트 관리
              </span>
            </nav>

            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showForm ? "등록 폼 닫기" : "새 교육 사이트 등록"}</span>
            </button>

            {supabaseConfigured && <LogoutConfirmButton />}
          </div>
        </div>
      )}

      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            statusError
              ? "border-[var(--danger)] bg-[var(--danger)]/10 text-[var(--danger)]"
              : "border-[var(--border)] bg-[var(--surface)]"
          }`}
        >
          {statusMessage}
        </div>
      )}

      {showForm && (
        <form
          action={handleCreate}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div>
            <label className="block text-xs font-medium mb-1">사이트 제목 *</label>
            <input
              name="title"
              required
              placeholder="예: Ping9 Edu"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Slug (/go/slug) *</label>
            <input
              name="slug"
              required
              placeholder="ping9-edu"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-mono focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">대상 URL (https://) *</label>
            <input
              name="url"
              type="url"
              required
              placeholder="https://ping9.compazplay.com"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1">설명</label>
            <input
              name="description"
              placeholder="수강생에게 보여줄 간단한 안내 문구"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">카테고리</label>
            <select
              name="category"
              defaultValue="course"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
            >
              <option value="course">정규 과정</option>
              <option value="lab">실습 랩</option>
              <option value="docs">문서·가이드</option>
              <option value="tool">학습 도구</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">뱃지 (선택)</label>
            <input
              name="badge"
              placeholder="MAIN / NEW"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">접근 범위</label>
            <select
              name="visibility"
              defaultValue="authenticated"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
            >
              <option value="authenticated">전체 회원</option>
              <option value="restricted">기수/권한 전용</option>
              <option value="public">전체 공개</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">인증 방식</label>
            <select
              name="auth_mode"
              defaultValue="supabase_sso"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs"
            >
              <option value="supabase_sso">통합 계정 연동</option>
              <option value="link">외부 링크</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-xl border border-[var(--border)] text-xs cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--primary-fg)] text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              저장하기
            </button>
          </div>
        </form>
      )}

      {/* Sites Table */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="text-sm font-bold">등록된 교육 사이트 ({sites.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-subtle)] text-[var(--fg-muted)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-medium">사이트명 / 경로</th>
                <th className="px-4 py-3 font-medium">카테고리</th>
                <th className="px-4 py-3 font-medium">접근 범위</th>
                <th className="px-4 py-3 font-medium">인증 방식</th>
                <th className="px-4 py-3 font-medium">노출 상태</th>
                <th className="px-4 py-3 font-medium text-right">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {sites.map((site) => (
                <tr key={site.id} className="hover:bg-[var(--bg)]/60 transition">
                  <td className="px-4 py-3">
                    <div className="font-semibold">{site.title}</div>
                    <div className="text-[var(--fg-muted)] font-mono mt-0.5">
                      /go/{site.slug} → {site.url}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{CATEGORY_LABELS[site.category]}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {VISIBILITY_LABELS[site.visibility]}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {AUTH_MODE_LABELS[site.auth_mode]}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        site.is_active ? "text-[var(--success)]" : "text-[var(--fg-muted)]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          site.is_active ? "bg-[var(--success)]" : "bg-[var(--fg-muted)]"
                        }`}
                      />
                      {site.is_active ? "활성" : "숨김"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleToggle(site)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-xs cursor-pointer disabled:opacity-50"
                      >
                        {site.is_active ? "숨기기" : "활성화"}
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDelete(site)}
                        className="p-1.5 rounded-lg border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] cursor-pointer disabled:opacity-50"
                        title="삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Access Logs */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border)]">
          <h2 className="text-sm font-bold">최근 접속 로그</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-subtle)] text-[var(--fg-muted)] border-b border-[var(--border)]">
              <tr>
                <th className="px-4 py-3 font-medium">접속 시각</th>
                <th className="px-4 py-3 font-medium">사용자 ID</th>
                <th className="px-4 py-3 font-medium">사이트</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {initialLogs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-8 text-center text-[var(--fg-muted)]">
                    아직 기록된 접속 로그가 없습니다.
                  </td>
                </tr>
              ) : (
                initialLogs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-[var(--fg-muted)] whitespace-nowrap">
                      {new Date(log.accessed_at).toLocaleString("ko-KR")}
                    </td>
                    <td className="px-4 py-3 font-mono whitespace-nowrap">
                      {log.user_id ?? "-"}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {log.portal_sites?.title ?? log.site_id}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

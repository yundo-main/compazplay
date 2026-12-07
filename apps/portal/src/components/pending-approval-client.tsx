"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Compass,
  LogOut,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface PendingApprovalClientProps {
  userEmail: string;
  initialStatus: string | null;
}

export function PendingApprovalClient({
  userEmail,
  initialStatus,
}: PendingApprovalClientProps) {
  const router = useRouter();
  const [requestStatus, setRequestStatus] = useState<string | null>(initialStatus);
  const [submitting, setSubmitting] = useState(false);
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequestApproval() {
    setSubmitting(true);
    setFeedback(null);
    setError(null);
    try {
      const supabase = createClient();
      const { error: rpcError } = await supabase.rpc("request_student");
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      setRequestStatus("pending");
      setFeedback("승인 요청이 접수되었습니다. 관리자 승인 후 이용할 수 있습니다.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "승인 요청 중 오류가 발생했습니다.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshStatus() {
    setChecking(true);
    setFeedback(null);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("my_portal_access_status");
      if (rpcError) {
        setError(rpcError.message);
        return;
      }
      const row = Array.isArray(data) ? data[0] : null;
      if (row && (!row.approval_required || row.is_approved)) {
        router.push("/");
        router.refresh();
        return;
      }
      setRequestStatus(row?.request_status ?? null);
      setFeedback("아직 관리자 승인이 완료되지 않았습니다.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "상태 확인 중 오류가 발생했습니다.");
    } finally {
      setChecking(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const isPending = requestStatus === "pending";
  const isRejected = requestStatus === "rejected";

  return (
    <div className="min-h-[100dvh] flex items-center justify-center px-4 py-10 bg-[#f6f1e6] text-[#2a2118]">
      <div className="w-full max-w-lg rounded-2xl border border-[#c8b896] bg-[#fbf8f1] p-7 shadow-lg">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c9a35e]/50 bg-[#efe4cc] text-[#8a6523]">
            <Compass className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8a6523]">
              CompaZ Play Portal
            </p>
            <h1 className="text-xl font-bold text-[#2a2118]">
              관리자 승인 대기
            </h1>
          </div>
        </div>

        <div className="rounded-xl border border-[#dfd3b8] bg-[#f4ecdc] px-4 py-3 mb-5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[#6a5a44]">로그인 계정</span>
            <span className="font-semibold text-[#2a2118]">{userEmail}</span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[#6a5a44]">현재 상태</span>
            {isPending ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 border border-amber-300">
                <Clock className="h-3.5 w-3.5" />
                승인 대기 중
              </span>
            ) : isRejected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-800 border border-rose-300">
                <ShieldAlert className="h-3.5 w-3.5" />
                승인 반려됨
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-700 border border-stone-300">
                미신청
              </span>
            )}
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#4f4232] mb-5">
          {isPending
            ? "현재 전체 사이트가 관리자 승인제로 운영 중입니다. 관리자가 가입을 승인하면 CompaZ 포털과 모든 학습 사이트를 바로 이용하실 수 있습니다."
            : isRejected
              ? "이전 이용 승인 요청이 반려되었습니다. 필요 시 다시 승인을 요청하거나 담당 관리자에게 문의해 주세요."
              : "현재 전체 사이트가 관리자 승인제로 운영 중입니다. 아래 버튼을 눌러 이용 승인을 요청해 주세요."}
        </p>

        {feedback && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col gap-2.5">
          {!isPending && (
            <button
              type="button"
              onClick={handleRequestApproval}
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#8a6523] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#75541c] disabled:opacity-60 transition cursor-pointer"
            >
              <Send className="h-4 w-4" />
              {submitting
                ? "승인 요청 중..."
                : isRejected
                  ? "승인 다시 요청하기"
                  : "이용 승인 요청하기"}
            </button>
          )}

          <button
            type="button"
            onClick={handleRefreshStatus}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#c8b896] bg-white px-4 py-2.5 text-sm font-semibold text-[#2a2118] hover:bg-[#f4ecdc] disabled:opacity-60 transition cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "상태 확인 중..." : "승인 상태 새로고침"}
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-transparent px-4 py-2 text-xs font-medium text-[#6a5a44] hover:text-[#2a2118] hover:bg-[#efe7d6] transition cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            다른 계정으로 로그인 (로그아웃)
          </button>
        </div>
      </div>
    </div>
  );
}

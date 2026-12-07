"use client";

import { useEffect, useRef, useState } from "react";
import { Compass, Loader2, LogOut, Save, X } from "lucide-react";

interface LogoutConfirmButtonProps {
  onBeforeLogout?: () => Promise<void> | void;
  hasUnsavedChanges?: boolean;
  variant?: "slg-icon" | "light-pill";
  label?: string;
  className?: string;
}

export function LogoutConfirmButton({
  onBeforeLogout,
  hasUnsavedChanges = false,
  variant = "light-pill",
  label = "로그아웃",
  className,
}: LogoutConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape" && !saving) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, saving]);

  async function handleConfirmLogout() {
    if (saving) return;
    setSaving(true);
    try {
      if (onBeforeLogout) {
        await onBeforeLogout();
      }
    } catch {
      // 저장 시 일시 오류가 나더라도 로그아웃 흐름은 안전하게 계속 진행합니다.
    } finally {
      formRef.current?.submit();
    }
  }

  return (
    <>
      <form ref={formRef} action="/auth/signout" method="post" className="hidden" aria-hidden="true" />

      <button
        type="button"
        onClick={() => setOpen(true)}
        title="로그아웃"
        aria-label="로그아웃"
        className={
          className ??
          (variant === "slg-icon"
            ? "inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-1.5 text-[11px] font-semibold text-[#b8a58b] transition hover:border-[#d96b59] hover:text-[#ffb3a7] cursor-pointer"
            : "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-[var(--border)] hover:border-[var(--danger)] hover:text-[var(--danger)] text-xs font-medium transition cursor-pointer")
        }
      >
        <LogOut className="w-3.5 h-3.5" />
        {variant !== "slg-icon" && <span className="hidden sm:inline">{label}</span>}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[100] bg-black/72 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            if (!saving) setOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            className="w-full max-w-md rounded-2xl border border-[#d4a657]/50 bg-[#140f0b]/96 text-[#f5efe3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#d4a657]/25 bg-[#1b140e] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#f0c97a]" />
                <h2 id="logout-confirm-title" className="font-display text-sm sm:text-base font-bold">
                  활동 내용 저장 후 로그아웃
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg hover:bg-[#2a2017] text-[#c8b89f] hover:text-[#fdf7ea] cursor-pointer disabled:opacity-40"
                aria-label="닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-[#e8dac2]">
                <p className="font-semibold text-[#fdf7ea]">
                  활동 내용을 저장한 뒤 로그아웃하시겠습니까?
                </p>
                <p className="text-xs text-[#b8a58b]">
                  {hasUnsavedChanges
                    ? "작성 중인 학습 메모와 현재 활동 내역을 안전하게 저장한 뒤 초기 로그인 화면으로 이동합니다."
                    : "현재까지의 탐험 활동 기록을 안전하게 저장한 뒤 초기 로그인 화면으로 이동합니다."}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#d4a657]/30 bg-[#1e1712] hover:border-[#f0c97a]/65 text-xs font-semibold text-[#e6dac3] transition cursor-pointer disabled:opacity-40"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleConfirmLogout()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#b58134] via-[#d4a657] to-[#c49141] hover:brightness-110 text-[#191109] text-xs font-bold shadow-md transition cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>저장 후 로그아웃 중...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>저장 후 로그아웃</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// 회원 탈퇴 버튼 — 학생·교사 설정에서 같이 쓴다 (E6.131).
// 확인 창에서 삭제 범위를 알린 뒤 withdraw_account RPC로 본인 계정을 지운다.
import { useState } from "react";
import type { EduSession } from "./auth";
import { withdrawAccount } from "./classes";

export function WithdrawButton({ session, onDone }: {
  readonly session: EduSession;
  /** 탈퇴 성공 후 호출 — 보통 로그아웃 */
  readonly onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);

  async function withdraw(): Promise<void> {
    if (busy) return;
    const teacherish = session.role !== "student";
    const warn = teacherish
      ? "탈퇴하면 계정과 만든 반·학생 배정·작성 글이 15일 뒤 모두 삭제돼요 — 그 전에 로그인하면 복구할 수 있어요. 계속할까요?"
      : "탈퇴하면 계정과 진도·반 참가·작성 글이 15일 뒤 모두 삭제돼요 — 그 전에 로그인하면 복구할 수 있어요. 계속할까요?";
    if (!window.confirm(warn)) return;
    setBusy(true);
    const err = await withdrawAccount();
    if (err !== null) {
      setBusy(false);
      window.alert(err);
      return;
    }
    onDone();
  }

  return (
    <button type="button" className="edu-role-btn edu-role-danger" disabled={busy}
      onClick={() => void withdraw()}>
      {busy ? "탈퇴 처리 중…" : "회원 탈퇴"}
    </button>
  );
}

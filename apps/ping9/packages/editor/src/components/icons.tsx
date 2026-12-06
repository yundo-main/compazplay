// 상단 바 버튼의 공통 아이콘. 유니코드 기호(⤓·⟲ 등)는 폰트마다 크기·기준선이 달라
// 들쭉날쭉해 보여서, 모두 같은 상자(14×14)와 굵기로 그리는 SVG로 통일한다.

import type { ReactNode } from "react";

function Icon({ children }: { readonly children: ReactNode }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** 내보내기 — 아래 화살표 + 받침 */
export function IconExport() {
  return (
    <Icon>
      <path d="M12 3v12" />
      <path d="m6 11 6 6 6-6" />
      <path d="M4 21h16" />
    </Icon>
  );
}

/** 가져오기 — 위 화살표 + 받침 */
export function IconImport() {
  return (
    <Icon>
      <path d="M12 21V9" />
      <path d="m6 13 6-6 6 6" />
      <path d="M4 3h16" />
    </Icon>
  );
}

/** 리셋 — 반시계 회전 화살표 */
export function IconReset() {
  return (
    <Icon>
      <path d="M3 12a9 9 0 1 0 2.6-6.4" />
      <path d="M3 4v5h5" />
    </Icon>
  );
}

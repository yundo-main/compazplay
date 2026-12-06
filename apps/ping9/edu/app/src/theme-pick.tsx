// 테마 전환 세그먼트 — 설정 화면 공용 (학생·교사·관리자, E6.144)
import { useState } from "react";
import { applyTheme, currentTheme } from "./theme";

const THEMES = [
  ["antarctic-slg", "남극 SLG"],
  ["default", "PING9 라이트"],
  ["compaz", "CompaZ"],
] as const;

export function ThemePick() {
  const [theme, setTheme] = useState(() => currentTheme());
  return (
    <div className="edu-theme-pick" role="group" aria-label="테마 선택">
      {THEMES.map(([key, label]) => (
        <button key={key} type="button"
          className={`edu-theme-opt${theme === key ? " on" : ""}`}
          onClick={() => { applyTheme(key); setTheme(key); }}>
          {label}
        </button>
      ))}
    </div>
  );
}

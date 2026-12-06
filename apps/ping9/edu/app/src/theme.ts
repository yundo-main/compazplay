/** 테마 적용 — 새 테마는 themes.css에 [data-theme="이름"] 블록을 추가하면 이 함수로 켤 수 있다 (E6.143) */
const THEME_KEY = "ping9-edu-theme";
export const DEFAULT_THEME = "antarctic-slg";

/** 파비콘도 테마를 따라간다 (E6.147) */
function swapFavicon(name: string): void {
  document.getElementById("edu-favicon")?.setAttribute("href", name === "compaz" ? "/favicon-compaz.png" : "/favicon-ping9.png");
}

/** <html data-theme>을 박아 themes.css의 블록을 켠다. "default"면 라이트 기본 :root 테마 */
export function applyTheme(name: string): void {
  const next = name === "" ? DEFAULT_THEME : name;
  if (next === "default") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = next;
  swapFavicon(next);
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // 저장이 막혀도 이번 세션의 표시는 동작한다
  }
}

/** 현재 활성 테마 이름을 반환한다 */
export function currentTheme(): string {
  return document.documentElement.dataset.theme ?? "default";
}

/** 저장된 테마를 입힌다 — 렌더 전에 호출해 깜빡임을 막는다. 최초 방문은 남극 SLG 테마 적용 */
export function initTheme(): void {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    const active = saved !== null && saved !== "" ? saved : DEFAULT_THEME;
    if (active === "default") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = active;
    swapFavicon(active);
  } catch {
    document.documentElement.dataset.theme = DEFAULT_THEME;
    swapFavicon(DEFAULT_THEME);
  }
}

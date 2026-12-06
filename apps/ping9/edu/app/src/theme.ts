/** 테마 적용 — 새 테마는 themes.css에 [data-theme="이름"] 블록을 추가하면 이 함수로 켤 수 있다 (E6.143) */
const THEME_KEY = "ping9-edu-theme";

/** 파비콘도 테마를 따라간다 (E6.147) */
function swapFavicon(name: string): void {
  document.getElementById("edu-favicon")?.setAttribute("href", name === "compaz" ? "/favicon-compaz.png" : "/favicon-ping9.png");
}

/** <html data-theme>을 박아 themes.css의 블록을 켠다. "default"/빈값이면 기본 :root 테마 */
export function applyTheme(name: string): void {
  if (name === "" || name === "default") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = name;
  swapFavicon(name);
  try {
    if (name === "" || name === "default") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, name);
  } catch {
    // 저장이 막혀도 이번 세션의 표시는 동작한다
  }
}

/** 저장된 테마를 입힌다 — 렌더 전에 호출해 깜빡임을 막는다 */
export function initTheme(): void {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved !== null && saved !== "") document.documentElement.dataset.theme = saved;
    swapFavicon(saved ?? "default");
  } catch {
    // 접근이 막히면 기본 테마
  }
}

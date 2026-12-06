// PING9 Edu(edu/app)가 쓰는 시뮬레이터 화면 패키지 (E3.0 — 옛 본체 apps/web에서 추출).
// editor는 플랫폼을 모른다: 파일 저장·메뉴 같은 플랫폼 동작은 EditorApp의 prop으로 받는다.

export { EditorApp } from "./app";
export type { EditorAppProps, EditorFeatures, MenuActions } from "./app";
export { TOPOLOGY_NAME, simulator, useSnapshot } from "./simulator";
export { IconExport, IconImport, IconReset } from "./components/icons";
export { AboutDialog } from "./components/about-dialog";

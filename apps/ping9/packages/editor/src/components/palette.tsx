// 왼쪽 장비 목록. 시안의 <aside class="palette">와 같은 마크업이고, 아이콘은 T0.6의 장비 아이콘이다.
// 장비는 끌어 놓기로만 추가하고, 케이블 버튼은 연결 도구를 선택/해제한다.
// 여기서 끌어 간 새 장비를 이 목록에 다시 놓으면 추가되지 않는다 (T0.12). 놓았는지는 캔버스가 `zoneRef`의 자리로 판단한다.

import { LIMITS } from "@ping9/shared";
import type { PaletteKind } from "../canvas-interaction";
import { useState, useRef, useEffect, lazy, Suspense } from "react";
import type { ReactNode, RefObject } from "react";

import type { DragCancelState } from "../canvas-interaction";
import { DeviceIcon } from "./device-icons";
import type { RouterCliStyle } from "./device-icons";

// 3D 아이콘은 three를 끌어오므로 지연 로딩한다 (E6.10). features.icons3d가 켜진 셸만 이 모듈을 요청한다
const DeviceIcon3D = lazy(() => import("./device-icon-3d").then((module) => ({ default: module.DeviceIcon3D })));

/** 목록 아래의 안내 한 줄. 평소(idle)에는 비우고, 끌기 취소 중에만 취소하는 방법을 알린다 (T0.50) */
const NOTE: Readonly<Record<DragCancelState, string>> = {
  idle: "",
  armed: "여기로 가져오면 취소",
  over: "놓으면 취소돼요",
};

/** 버튼에 올렸을 때 뜨는 툴팁 (T0.48). `title` 대신 data-tip으로 — 네이티브 툴팁은 늦게 뜬다 */
const TIPS: Readonly<Record<PaletteKind, string>> = {
  pc: "끌어서 배치 — ping·curl 같은 명령을 쓰는 단말",
  server: "끌어서 배치 — HTTP·DNS 같은 서비스를 돌리는 서버",
  switch: "끌어서 배치 — VLAN으로 네트워크를 나누는 L2 스위치",
  l3switch: "끌어서 배치 — VLAN 사이를 라우팅하는 L3 스위치",
  lb: "끌어서 배치 — 요청을 백엔드로 나누는 로드밸런서 (L4·L7)",
  hub: "끌어서 배치 — 들어온 걸 모든 포트로 보내는 허브 (L1)",
  router: "끌어서 배치 — 서로 다른 네트워크를 잇는 라우터 (L3)",
  cloud: "끌어서 배치 — 가상의 인터넷. 포트마다 /30 링크망이 배정되어 붙은 장비 사이를 이어 줍니다",
  vtep: "끌어서 배치 — VXLAN 터널 끝장비. eth0의 LAN을 UDP/4789로 싸서 eth1의 인터넷 너머로 보냅니다",
};

export function Palette({ deviceCount, linkCount = 0, onConnect, cableActive = false, selectActive = false, onSelectTool, onDeviceDragStart,
  dragCancel = "idle", zoneRef, icons3d = false }: {
  readonly deviceCount: number;
  readonly linkCount?: number;
  readonly onConnect: () => void;
  readonly cableActive?: boolean;
  /** 선택 도구: 켜져 있으면 빈 곳 드래그가 범위 선택 (T0.43) */
  readonly selectActive?: boolean;
  readonly onSelectTool?: () => void;
  readonly onDeviceDragStart?: (kind: PaletteKind, cliStyle?: RouterCliStyle) => void;
  /** 새 장비 끌기와 취소 영역의 상태 (T0.12) */
  readonly dragCancel?: DragCancelState;
  readonly zoneRef?: RefObject<HTMLElement | null>;
  /** 도구 아이콘을 3D 스프라이트로 바꾼다 (E6.10 — edu의 features.icons3d) */
  readonly icons3d?: boolean;
}) {
  const used = Math.min(100, (deviceCount / LIMITS.maxDevices) * 100);
  const full = deviceCount >= LIMITS.maxDevices;
  const [switchesOpen, setSwitchesOpen] = useState(false);
  const [routersOpen, setRoutersOpen] = useState(false);

  // 떠 있는 패널의 자리 (E6.158 후속). null이면 CSS의 기본 자리(왼쪽 위). 손잡이를 끌어 옮기고 localStorage에 남긴다
  const POS_KEY = "ping9-palette-pos";
  // 위쪽/아래쪽 가장자리에 붙이면 가로 막대로 바뀐다 (horizontal)
  const [pos, setPos] = useState<{ readonly x: number; readonly y: number; readonly horizontal: boolean } | null>(() => {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (raw !== null) {
        const parsed: unknown = JSON.parse(raw);
        if (typeof parsed === "object" && parsed !== null) {
          const p = parsed as Record<string, unknown>;
          if (typeof p.x === "number" && typeof p.y === "number") return { x: p.x, y: p.y, horizontal: p.horizontal === true };
        }
      }
    } catch { /* 깨진 값은 기본 자리로 */ }
    return null;
  });
  const asideRef = useRef<HTMLElement | null>(null);
  const dragRef = useRef<{ readonly dx: number; readonly dy: number } | null>(null);
  const posRef = useRef(pos);
  posRef.current = pos;

  const setRefs = (el: HTMLElement | null): void => {
    asideRef.current = el;
    if (zoneRef !== undefined) (zoneRef as { current: HTMLElement | null }).current = el;
  };

  /** 화면(작업 영역) 밖으로 나가지 않게 조른다 */
  const clampPos = (x: number, y: number): { readonly x: number; readonly y: number } => {
    const el = asideRef.current;
    const parent = el?.offsetParent ?? null;
    if (!el || !parent) return { x: Math.max(0, x), y: Math.max(0, y) };
    const pr = parent.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(x, pr.width - el.offsetWidth)),
      y: Math.max(0, Math.min(y, pr.height - el.offsetHeight)),
    };
  };
  /** 세로 패널의 가장자리가 이 정도 가까워지면 가로 막대로 붙는다 */
  const EDGE_SNAP = 56;
  /** 가로 막대를 가장자리에서 이 정도보다 멀리 떼면 세로로 돌아간다 (진입보다 커서 진동 방지) */
  const EXIT_SNAP = 120;
  /** 스냅 영역 밖에 나갔다 들어올 때만 붙는다 — 세로 전환 직후 같은 자리에서 다시 붙는 진동을 막는다 */
  const armedRef = useRef(false);
  /** 이번 드래그에서 막 붙은 가장자리. 놓기 전까지 유지한다 — 붙이려고 미는 동작만으로는 포인터가
      가장자리까지 안 가므로, 그 포인터 자리로 해제하면 곧장 세로로 되돌아가 버린다 */
  const dockedRef = useRef<"top" | "bottom" | null>(null);

  const onGripDown = (event: React.PointerEvent): void => {
    if (event.button !== 0) return;
    const el = asideRef.current;
    if (!el) return;
    event.preventDefault();
    (event.target as Element).setPointerCapture(event.pointerId);
    const rect = el.getBoundingClientRect();
    dragRef.current = { dx: event.clientX - rect.left, dy: event.clientY - rect.top };
  };
  const onGripMove = (event: React.PointerEvent): void => {
    const drag = dragRef.current;
    const el = asideRef.current;
    if (!drag || !el) return;
    const parent = el.offsetParent;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const next = { ...clampPos(event.clientX - pr.left - drag.dx, event.clientY - pr.top - drag.dy) };
    const maxY = pr.height - el.offsetHeight;
    let horizontal = posRef.current?.horizontal === true;
    if (!horizontal) {
      // 세로 → 가로: 패널의 가장자리가 보이는 대로 붙는다. 세로 패널은 아래로 끌면 포인터보다
      // 패널이 먼저 바닥에 닿아 멈추므로 포인터 기준으로는 바닥에 붙일 수 없다
      const distTop = next.y;
      const distBottom = maxY - next.y;
      const inSnap = distTop <= EDGE_SNAP || distBottom <= EDGE_SNAP;
      if (inSnap && armedRef.current) {
        horizontal = true;
        dockedRef.current = distTop <= distBottom ? "top" : "bottom";
        next.y = dockedRef.current === "top" ? 0 : maxY;
        armedRef.current = false;
      } else if (!inSnap) {
        armedRef.current = true;
      }
    } else if (dockedRef.current !== null) {
      // 막 붙인 드래그의 끝까지 도킹 유지 — 떼어내려면 놓았다가 다시 잡아 끈다
      next.y = dockedRef.current === "top" ? 0 : maxY;
    } else {
      // 가로 유지/해제: 가장자리에 가까우면 자석처럼 붙고, 충분히 떼면 세로로 돌아간다
      const distTop = next.y;
      const distBottom = maxY - next.y;
      if (Math.min(distTop, distBottom) > EXIT_SNAP) horizontal = false;
      else if (distTop <= EDGE_SNAP) next.y = 0;
      else if (distBottom <= EDGE_SNAP) next.y = maxY;
    }
    setPos({ ...next, horizontal });
  };
  const onGripUp = (event: React.PointerEvent): void => {
    if (dragRef.current === null) return;
    dragRef.current = null;
    dockedRef.current = null;
    (event.target as Element).releasePointerCapture?.(event.pointerId);
    setPos(p => {
      if (p !== null) {
        const clamped = { ...clampPos(p.x, p.y), horizontal: p.horizontal };
        try { localStorage.setItem(POS_KEY, JSON.stringify(clamped)); } catch { /* 사파리 사생창 등은 저장 생략 */ }
        return clamped;
      }
      return p;
    });
  };
  const onGripDoubleClick = (): void => {
    setPos(null);
    try { localStorage.removeItem(POS_KEY); } catch { /* 저장 생략 */ }
  };

  // 창 크기가 바뀌어 패널이 밖으로 밀렸으면 안으로 당긴다. 함수형 갱신이라 자리 값을 deps로 잡지 않는다
  useEffect(() => {
    const pullIn = (): void => setPos(p => (p === null ? p : { ...clampPos(p.x, p.y), horizontal: p.horizontal }));
    pullIn();
    window.addEventListener("resize", pullIn);
    return () => window.removeEventListener("resize", pullIn);
  }, [pos?.horizontal]);

  const tool = (kind: PaletteKind, label: string, cliStyle?: RouterCliStyle, tip?: string): ReactNode => (
    <button key={cliStyle ?? kind} type="button" className="tool device-tool" aria-label={`${label} 추가`}
      data-tip={tip ?? TIPS[kind]} disabled={full} draggable={false}
      onPointerDown={event => {
        if (event.button !== 0 || full) return;
        event.preventDefault();
        onDeviceDragStart?.(kind, cliStyle);
      }}>
      {icon(kind, cliStyle)}{label}
    </button>
  );

  /** 아이콘 한 조각 — icons3d면 지연 로딩되는 3D 스프라이트, 아니면 기존 SVG */
  function icon(kind: PaletteKind, cliStyle?: RouterCliStyle): ReactNode {
    if (!icons3d) return <DeviceIcon kind={kind} cliStyle={cliStyle} />;
    return (
      <Suspense fallback={<DeviceIcon kind={kind} cliStyle={cliStyle} />}>
        <DeviceIcon3D kind={kind} />
      </Suspense>
    );
  }

  return (
    <aside ref={setRefs} className={`palette${pos?.horizontal === true ? " horizontal" : ""}${dragCancel === "idle" ? "" : ` cancel-${dragCancel}`}`}
      style={pos === null ? undefined : { left: `${pos.x}px`, top: `${pos.y}px` }}>
      <div className="palette-grip" role="separator" aria-label="장비 목록 옮기기" title="끌어서 옮기기 · 두 번 누르면 처음 자리"
        onPointerDown={onGripDown} onPointerMove={onGripMove} onPointerUp={onGripUp} onDoubleClick={onGripDoubleClick} />
      <h4 data-tip="장비를 캔버스로 끌어서 배치하세요">장비</h4>
      {tool("pc", "PC")}
      {tool("server", "Server")}
      {/* 스위치는 한 버튼으로 묶는다. 올리거나 누르면 옆에 뜨는 플라이아웃에서 고르고, 마우스가 나가면 닫힌다 — 목록 크기는 안 변한다 (T0.39, T0.55) */}
      <div className="tool-group"
        onPointerEnter={e => { if (e.pointerType === "mouse" && !full && dragCancel === "idle") setSwitchesOpen(true); }}
        onPointerLeave={e => { if (e.pointerType === "mouse") setSwitchesOpen(false); }}>
        <button type="button" className="tool group-tool" aria-label="Switch 종류" aria-expanded={switchesOpen}
          data-tip="올리거나 눌러 스위치 종류를 고릅니다" disabled={full}
          onPointerDown={e => { if (e.pointerType !== "mouse") { e.preventDefault(); setSwitchesOpen(open => !open); } }}
          onClick={e => { if (e.detail === 0) setSwitchesOpen(open => !open); }}>
          {icon("switch")}Switch
        </button>
        {switchesOpen && (
          <div className="switch-flyout" role="group" aria-label="스위치·허브 종류">
            {tool("hub", "L1 Hub")}
            {tool("switch", "L2 Switch")}
            {tool("l3switch", "L3 Switch")}
            {tool("lb", "L4/L7 LB")}
          </div>
        )}
      </div>
      {/* 라우터도 한 버튼 — 플라이아웃에서 CLI 형식을 고른다 (T0.52). 배치한 뒤에도 인스펙터에서 바꿀 수 있다 */}
      <div className="tool-group"
        onPointerEnter={e => { if (e.pointerType === "mouse" && !full && dragCancel === "idle") setRoutersOpen(true); }}
        onPointerLeave={e => { if (e.pointerType === "mouse") setRoutersOpen(false); }}>
        <button type="button" className="tool group-tool" aria-label="Router 종류" aria-expanded={routersOpen}
          data-tip="올리거나 눌러 라우터 CLI 형식을 고릅니다" disabled={full}
          onPointerDown={e => { if (e.pointerType !== "mouse") { e.preventDefault(); setRoutersOpen(open => !open); } }}
          onClick={e => { if (e.detail === 0) setRoutersOpen(open => !open); }}>
          {icon("router")}Router
        </button>
        {routersOpen && (
          <div className="switch-flyout" role="group" aria-label="라우터 CLI 형식">
            {tool("router", "Router (IOS)", "ios", "끌어서 배치 — Cisco식 명령어 (enable · configure terminal)")}
            {tool("router", "Router (VyOS)", "vyos", "끌어서 배치 — VyOS 명령어 (configure → set → commit)")}
            {tool("router", "Router (Linux)", "linux", "끌어서 배치 — 리눅스 명령어 (ip · sysctl)")}
          </div>
        )}
      </div>
      {tool("cloud", "Cloud")}
      {tool("vtep", "VTEP")}
      <p className="palette-note" aria-live="polite">{NOTE[dragCancel]}</p>
      <h4>도구</h4>
      <button type="button" className={selectActive ? "tool select-tool active" : "tool select-tool"}
        aria-label="범위 선택" aria-pressed={selectActive} onClick={onSelectTool}
        data-tip="빈 곳을 끌어 장비와 케이블을 상자로 고릅니다">
        <svg viewBox="0 0 32 32" fill="none" stroke="#3B8EF0" strokeWidth="2">
          <rect x="5" y="6" width="22" height="15" rx="1.5" strokeDasharray="4 3" />
          <path d="M10 10l9 4.5-4 1.2-1.8 3.8z" fill="#3B8EF0" stroke="none" />
        </svg>
        선택{selectActive && <span className="tool-selected">선택됨</span>}
      </button>
      <button type="button" className={cableActive ? "tool cable-tool active" : "tool cable-tool"}
        aria-label="케이블 연결" aria-pressed={cableActive} onClick={onConnect}
        data-tip="장비 두 곳을 차례로 눌러 케이블로 잇습니다"
        disabled={!cableActive && (deviceCount < 2 || linkCount >= LIMITS.maxLinks)}>
        <svg viewBox="0 0 32 32" fill="none" stroke="#DB5B91" strokeWidth="2" strokeLinecap="round">
          <path d="M6 24c6 0 6-16 20-16" />
          <circle cx="6" cy="24" r="2.5" fill="#DB5B91" />
          <circle cx="26" cy="8" r="2.5" fill="#DB5B91" />
        </svg>
        케이블{cableActive && <span className="tool-selected">선택됨</span>}
      </button>
      <div className="quota">
        장비 {deviceCount} / {LIMITS.maxDevices}
        <div className="bar">
          <i style={{ width: `${used}%` }} />
        </div>
      </div>
    </aside>
  );
}

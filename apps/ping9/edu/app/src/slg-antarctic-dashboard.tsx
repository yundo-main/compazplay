import type { Lesson } from "@ping9/edu-core";
import { useEffect, useMemo, useState } from "react";
import compazUrl from "./assets/compaz-icon.png";
import { PORTAL_URL, type EduSession } from "./auth";
import type { Assignment, EduClass } from "./classes";
import { CISCO_TAG, LAYER_ORDER, LessonCard, UNIT_TITLES } from "./lesson-list";
import { ADMIN_PORTAL_URL, isUserViewMode, returnToUnifiedAdmin } from "./shell";
import { AntarcticSlgIntro } from "./slg-antarctic-intro";

const INTRO_SEEN_KEY = "ping9-antarctic-intro-seen-v1";

type SectorKey = "basics" | "switch" | "routing" | "services" | "security" | "layers";
type PanelTab = "sectors" | "missions";
type ModalKind = null | "sector" | "tracks" | "class" | "tools";

interface SectorSpec {
  readonly key: SectorKey;
  readonly name: string;
  readonly shortLabel: string;
  readonly code: string;
  readonly x: number;
  readonly y: number;
  readonly headline: string;
  readonly summary: string;
  readonly match: (lesson: Lesson) => boolean;
}

const HUB_POS = { x: 57, y: 52 };

const SECTORS: readonly SectorSpec[] = [
  {
    key: "basics",
    name: "기초 등대 관측소",
    shortLabel: "기초 관측소",
    code: "N1–N2",
    x: 22,
    y: 19,
    headline: "기초 등대 관측소 · 네트워크 기초 & ARP/MAC",
    summary:
      "남극 기지의 첫 통신 신호를 밝히는 석조 등대 관측소입니다. 케이블 연결, Ping 테스트, ARP 테이블과 MAC 주소 흐름을 실습합니다.",
    match: (l) => l.unit === "n1-basics" || l.unit === "n2-arp",
  },
  {
    key: "switch",
    name: "스위치 빙하항",
    shortLabel: "스위치 빙하항",
    code: "N3–N4",
    x: 15,
    y: 49,
    headline: "스위치 빙하항 · L2 스위치, VLAN & L3 스위치",
    summary:
      "목조 부두와 현수교 통신선이 교차하는 극지 항구입니다. 브로드캐스트 도메인 분할(VLAN), 트렁크 링크, L3 인터-VLAN 라우팅을 정복합니다.",
    match: (l) => l.unit === "n3-vlan" || l.unit === "n4-l3switch",
  },
  {
    key: "routing",
    name: "라우팅 설산 능선",
    shortLabel: "라우팅 능선",
    code: "N5–N7",
    x: 38,
    y: 40,
    headline: "라우팅 설산 능선 · IP 서브넷, 정적·동적 라우팅",
    summary:
      "설산 석조 아치교를 따라 이어지는 중계 항로입니다. IP 서브넷 분할·VLSM 설계부터 정적 라우팅과 RIP 동적 라우팅까지 다룹니다.",
    match: (l) => l.unit === "n5-subnet" || l.unit === "n6-routing" || l.unit === "n7-rip",
  },
  {
    key: "services",
    name: "극지 서비스 기지",
    shortLabel: "서비스 기지",
    code: "N8–N9",
    x: 75,
    y: 46,
    headline: "극지 서비스 기지 · DNS/DHCP/HTTP & 로드밸런싱",
    summary:
      "지열 관측 돔에서 기지 전체의 핵심 네트워크 서비스를 운영하는 구역입니다. DHCP·DNS·웹 서비스와 트래픽 분산(로드밸런싱)을 실습합니다.",
    match: (l) => l.unit === "n8-services" || l.unit === "n9-lb",
  },
  {
    key: "security",
    name: "빙벽 보안 요새",
    shortLabel: "보안 요새",
    code: "N10–N12",
    x: 89,
    y: 59,
    headline: "빙벽 보안 요새 · NAT, 방화벽 & VPN 터널",
    summary:
      "남극 외곽 빙벽 위 석조 성채 요새입니다. 사설망 주소 변환(NAT), 패킷 필터링 방화벽 정책, 암호화 VPN 터널 구축을 마스터합니다.",
    match: (l) => l.unit === "n10-nat" || l.unit === "n11-firewall" || l.unit === "n12-vpn",
  },
  {
    key: "layers",
    name: "오로라 계층 탑",
    shortLabel: "계층·특수 탑",
    code: "L1–L7 · CLI",
    x: 50,
    y: 18,
    headline: "오로라 계층 탑 · OSI 7계층, 응용 프로토콜 & Cisco CLI",
    summary:
      "극지 오로라 아래 솟은 관측탑에서 OSI 7계층 캡슐화, 주요 응용 프로토콜, 그리고 Cisco IOS 장비 CLI 실전 명령어를 집중 훈련합니다.",
    match: (l) =>
      LAYER_ORDER.includes(l.unit) ||
      l.unit === "p1-app" ||
      (l.tags ?? []).includes(CISCO_TAG),
  },
];

export interface SlgNoticeItem {
  readonly level: "bad" | "warn" | "";
  readonly text: string;
  readonly hash?: string;
}

interface AntarcticSlgDashboardProps {
  readonly session: EduSession;
  readonly visibleLessons: readonly Lesson[];
  readonly allLessons: readonly Lesson[];
  readonly passed: ReadonlyMap<string, string>;
  readonly resume: Lesson | null;
  readonly days: number;
  readonly weekActive: number;
  readonly weeklyGoal: number;
  readonly assignments: readonly Assignment[];
  readonly pendingAssignments: readonly Assignment[];
  readonly doneAssignments: readonly Assignment[];
  readonly classes: readonly EduClass[];
  readonly notices: readonly SlgNoticeItem[];
  readonly onPick: (lesson: Lesson) => void;
  readonly onSignOut: () => void;
  readonly onSwitchClassic: () => void;
}

export function AntarcticSlgDashboard({
  session,
  visibleLessons,
  allLessons,
  passed,
  resume,
  days,
  weekActive,
  weeklyGoal,
  assignments,
  pendingAssignments,
  doneAssignments,
  classes,
  notices,
  onPick,
  onSignOut,
  onSwitchClassic,
}: AntarcticSlgDashboardProps) {
  const [selectedSector, setSelectedSector] = useState<SectorKey>("basics");
  const [panelTab, setPanelTab] = useState<PanelTab>("sectors");
  const [briefOpen, setBriefOpen] = useState(true);
  const [activeModal, setActiveModal] = useState<ModalKind>(null);
  const [introOpen, setIntroOpen] = useState(false);

  // 최초 방문 시 오프닝 인트로 자동 표시
  useEffect(() => {
    try {
      if (!localStorage.getItem(INTRO_SEEN_KEY)) {
        setIntroOpen(true);
      }
    } catch {
      // ignore storage error
    }
  }, []);

  // 단축키: Esc 모달 닫기, 1~6 거점 전환
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (introOpen) return;
      if (ev.key === "Escape" && activeModal !== null) {
        setActiveModal(null);
        return;
      }
      if (activeModal !== null) return;
      const idx = Number(ev.key) - 1;
      if (idx >= 0 && idx < SECTORS.length) {
        setSelectedSector(SECTORS[idx]!.key);
        setBriefOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeModal, introOpen]);

  const sectorStats = useMemo(() => {
    return SECTORS.map((sector) => {
      const list = visibleLessons.filter(sector.match);
      const doneCount = list.filter((l) => passed.has(l.id)).length;
      const pct = list.length > 0 ? Math.round((doneCount / list.length) * 100) : 0;
      const nextUnpassed = list.find((l) => !passed.has(l.id)) ?? list[0] ?? null;
      return {
        sector,
        lessons: list,
        doneCount,
        totalCount: list.length,
        pct,
        cleared: list.length > 0 && doneCount === list.length,
        nextUnpassed,
      };
    });
  }, [visibleLessons, passed]);

  const activeStat =
    sectorStats.find((s) => s.sector.key === selectedSector) ?? sectorStats[0]!;

  const totalPassed = visibleLessons.filter((l) => passed.has(l.id)).length;
  const totalPct =
    visibleLessons.length > 0 ? Math.round((totalPassed / visibleLessons.length) * 100) : 0;
  const streakPct = Math.min(100, days * 14);
  const goalPct = Math.min(100, Math.round((weekActive / Math.max(1, weeklyGoal)) * 100));
  const assignPct =
    assignments.length > 0
      ? Math.round((doneAssignments.length / assignments.length) * 100)
      : 100;

  const isStaff = !session.guest && (session.role === "admin" || session.role === "teacher");
  const userTestMode = isStaff && isUserViewMode();

  const roleLabel = session.guest
    ? "게스트 탐험가"
    : session.role === "admin"
      ? "기지 관리자"
      : session.role === "teacher"
        ? "교관"
        : "극지 통신 대원";

  const completeIntro = () => {
    setIntroOpen(false);
    try {
      localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore
    }
  };

  const quickLaunchLesson = activeStat.nextUnpassed ?? resume ?? visibleLessons[0] ?? null;

  return (
    <main className="p9-slg-stage" aria-label="남극 Ping9 기지 전략 지휘소">
      {/* Zone 1: 남극 빙하 전술 지도 */}
      <section className="p9-slg-map-layer" aria-label="남극 Ping9 기지 전술 지도">
        <img
          src="/images/ping9-antarctic-map.jpg"
          alt="남극 Ping9 기지 빙하 전술 지도"
          className="p9-slg-map-img"
        />
        <div className="p9-slg-grid" aria-hidden="true" />
        <div className="p9-slg-vignette" aria-hidden="true" />

        {/* 중앙 성채 → 6대 거점 연결 항로선 (non-scaling-stroke) */}
        <svg
          className="p9-slg-routes"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {sectorStats.map(({ sector, cleared }) => {
            const mx = (HUB_POS.x + sector.x) / 2;
            const my = (HUB_POS.y + sector.y) / 2 - 2.4;
            const isActive = sector.key === selectedSector;
            return (
              <path
                key={`route-${sector.key}`}
                d={`M ${HUB_POS.x} ${HUB_POS.y} Q ${mx} ${my} ${sector.x} ${sector.y}`}
                className={`p9-slg-route${isActive ? " active" : cleared ? " done" : ""}`}
              />
            );
          })}
        </svg>

        {/* 중앙 Ping9 본부 성채 */}
        <button
          type="button"
          className="p9-slg-hub"
          style={{ left: `${HUB_POS.x}%`, top: `${HUB_POS.y}%` }}
          onClick={() => {
            window.location.hash = "#/dashboard@progress";
          }}
          title="Ping9 남극 본부 · 모험 지도 및 전체 진도 현황 열기"
        >
          <span className="p9-slg-hub-ring">
            <img src={compazUrl} alt="Ping9 본부" />
          </span>
          <span className="p9-slg-hub-plate">
            <span>남극 Ping9 본부</span>
            <span className="p9-slg-hub-hq">{totalPct}%</span>
          </span>
        </button>

        {/* 6대 네트워크 통신 거점 마커 */}
        {sectorStats.map(({ sector, pct, cleared, totalCount }, index) => {
          const isActive = sector.key === selectedSector;
          return (
            <button
              key={sector.key}
              type="button"
              style={{ left: `${sector.x}%`, top: `${sector.y}%` }}
              className={`p9-slg-node${isActive ? " active" : ""}${cleared ? " done" : ""}`}
              onClick={() => {
                setSelectedSector(sector.key);
                setBriefOpen(true);
              }}
              aria-label={`${sector.name} (${sector.code}) 선택`}
            >
              <span className="p9-slg-tile">
                <span className="p9-slg-node-core">
                  {cleared ? "✓" : `0${index + 1}`}
                </span>
              </span>
              <span className="p9-slg-node-label">
                <span>{sector.shortLabel}</span>
                <span className="p9-slg-node-pct">
                  {totalCount === 0 ? "잠김" : cleared ? "점령" : `${pct}%`}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      {/* Zone 2: 상단 지휘관 · 4대 남극 지표 HUD 바 */}
      <header className="p9-slg-hud-top">
        <div className="p9-slg-brand-group">
          <a
            href={PORTAL_URL}
            className="p9-slg-portal-btn"
            title="compazplay 메인 포털로 돌아가기"
            aria-label="compazplay 메인 포털로 돌아가기"
          >
            <img src={compazUrl} alt="compazplay" />
            <span className="p9-slg-portal-text">
              <span className="p9-slg-portal-title">compazplay</span>
              <span className="p9-slg-portal-sub">남극 Ping9 기지</span>
            </span>
          </a>

          <div className="p9-slg-commander-meta">
            <strong>{session.name}</strong>
            <span>{roleLabel}</span>
          </div>
        </div>

        {/* 4대 네트워크 탐험 지표 */}
        <div className="p9-slg-metrics" aria-label="남극 기지 4대 지표">
          <div className="p9-slg-metric">
            <div className="p9-slg-metric-row">
              <span className="p9-slg-metric-label">전체 진도</span>
              <span className="p9-slg-metric-val">
                {totalPassed}/{visibleLessons.length}
              </span>
            </div>
            <div className="p9-slg-metric-bar">
              <div
                className="p9-slg-metric-fill"
                style={{ width: `${totalPct}%`, background: "#7bd3f6" }}
              />
            </div>
          </div>

          <div className="p9-slg-metric">
            <div className="p9-slg-metric-row">
              <span className="p9-slg-metric-label">연속 학습</span>
              <span className="p9-slg-metric-val">{days}일</span>
            </div>
            <div className="p9-slg-metric-bar">
              <div
                className="p9-slg-metric-fill"
                style={{ width: `${streakPct}%`, background: "#4cc9b0" }}
              />
            </div>
          </div>

          <div className="p9-slg-metric">
            <div className="p9-slg-metric-row">
              <span className="p9-slg-metric-label">주간 목표</span>
              <span className="p9-slg-metric-val">
                {weekActive}/{weeklyGoal}회
              </span>
            </div>
            <div className="p9-slg-metric-bar">
              <div
                className="p9-slg-metric-fill"
                style={{ width: `${goalPct}%`, background: "#f0b84b" }}
              />
            </div>
          </div>

          <div className="p9-slg-metric">
            <div className="p9-slg-metric-row">
              <span className="p9-slg-metric-label">과제</span>
              <span className="p9-slg-metric-val">
                {assignments.length === 0
                  ? "없음"
                  : `${doneAssignments.length}/${assignments.length}`}
              </span>
            </div>
            <div className="p9-slg-metric-bar">
              <div
                className="p9-slg-metric-fill"
                style={{ width: `${assignPct}%`, background: "#6fbce4" }}
              />
            </div>
          </div>
        </div>

        {/* 우측 컨트롤 */}
        <div className="p9-slg-top-actions">
          {userTestMode ? (
            <button
              type="button"
              className="p9-slg-hud-btn"
              style={{
                borderColor: "rgba(245, 178, 48, 0.88)",
                background: "rgba(245, 178, 48, 0.22)",
                color: "#fff3cf",
              }}
              onClick={returnToUnifiedAdmin}
              title="사용자 화면 테스트 종료 후 통합 관리자로 복귀"
            >
              사용자 테스트 중 · 관리자 복귀 →
            </button>
          ) : isStaff ? (
            <a
              href={ADMIN_PORTAL_URL}
              className="p9-slg-hud-btn"
              style={{
                borderColor: "rgba(180, 210, 240, 0.42)",
                color: "#d9ecff",
                textDecoration: "none",
              }}
              title="compazplay 통합 관리자로 이동"
            >
              통합 관리자 (compazplay.com) →
            </a>
          ) : null}
          <a
            href={`${PORTAL_URL}/shelter?from=ping9&return=${encodeURIComponent(window.location.href)}`}
            target="compaz-shelter"
            rel="noopener noreferrer"
            className="p9-slg-hud-btn"
            style={{
              borderColor: "rgba(240, 184, 75, 0.72)",
              color: "#ffe9b5",
              textDecoration: "none",
            }}
            title="탐험 중 막혔을 때 컴파즈 쉘터를 소환해 단계별 힌트 보기"
          >
            ✦ 쉘터 힌트
          </a>
          <button
            type="button"
            className="p9-slg-hud-btn"
            onClick={() => setIntroOpen(true)}
            title="남극 기지 오프닝 인트로 다시 보기"
          >
            ▶ 인트로
          </button>
          <button
            type="button"
            className="p9-slg-hud-btn"
            onClick={() => setBriefOpen((v) => !v)}
          >
            {briefOpen ? "지도 크게 보기" : "브리핑 열기"}
          </button>
          <button
            type="button"
            className="p9-slg-hud-btn"
            onClick={onSwitchClassic}
            title="기존 목록형 대시보드로 전환"
          >
            목록 보기
          </button>
          <button
            type="button"
            className="p9-slg-hud-btn danger"
            onClick={onSignOut}
          >
            로그아웃
          </button>
        </div>
      </header>

      {/* Zone 3: 우측 전술 패널 (거점 6 / 임무·과제) */}
      <aside className="p9-slg-panel" aria-label="거점 및 임무 패널">
        <div className="p9-slg-panel-tabs">
          <button
            type="button"
            className={`p9-slg-panel-tab${panelTab === "sectors" ? " on" : ""}`}
            onClick={() => setPanelTab("sectors")}
          >
            거점 (6)
          </button>
          <button
            type="button"
            className={`p9-slg-panel-tab${panelTab === "missions" ? " on" : ""}`}
            onClick={() => setPanelTab("missions")}
          >
            임무 ({pendingAssignments.length + notices.length})
          </button>
        </div>

        <div className="p9-slg-panel-body">
          {panelTab === "sectors" ? (
            sectorStats.map(({ sector, doneCount, totalCount, pct, cleared }) => (
              <button
                key={sector.key}
                type="button"
                className={`p9-slg-list-btn${sector.key === selectedSector ? " active" : ""}`}
                onClick={() => {
                  setSelectedSector(sector.key);
                  setBriefOpen(true);
                }}
              >
                <span className="p9-slg-list-main">
                  <span className="p9-slg-list-title">{sector.name}</span>
                  <span className="p9-slg-list-sub">
                    {sector.code} · {doneCount}/{totalCount} 완료
                  </span>
                </span>
                <span className={`p9-slg-pill${cleared ? " done" : ""}`}>
                  {totalCount === 0 ? "잠김" : cleared ? "점령" : `${pct}%`}
                </span>
              </button>
            ))
          ) : (
            <>
              {pendingAssignments.map((a) => {
                const lesson = allLessons.find((l) => l.id === a.lessonId);
                return (
                  <button
                    key={a.id}
                    type="button"
                    className="p9-slg-list-btn"
                    disabled={lesson === undefined}
                    onClick={() => lesson !== undefined && onPick(lesson)}
                  >
                    <span className="p9-slg-list-main">
                      <span className="p9-slg-list-title">
                        {lesson?.title ?? a.lessonId}
                      </span>
                      <span className="p9-slg-list-sub">학급 과제 · 바로 실습</span>
                    </span>
                    <span className="p9-slg-pill warn">과제</span>
                  </button>
                );
              })}

              {notices.slice(0, 4).map((n, idx) => (
                <a
                  key={idx}
                  href={n.hash ?? "#/dashboard@notify"}
                  className="p9-slg-list-btn"
                >
                  <span className="p9-slg-list-main">
                    <span className="p9-slg-list-title">{n.text}</span>
                    <span className="p9-slg-list-sub">기지 알림</span>
                  </span>
                  <span
                    className={`p9-slg-pill${n.level === "bad" ? " bad" : n.level === "warn" ? " warn" : ""}`}
                  >
                    이동
                  </span>
                </a>
              ))}

              <a href={PORTAL_URL} className="p9-slg-list-btn">
                <span className="p9-slg-list-main">
                  <span className="p9-slg-list-title">컴파즈 쉘터</span>
                  <span className="p9-slg-list-sub">www.compazplay.com</span>
                </span>
                <span className="p9-slg-pill">복귀 ↗</span>
              </a>
            </>
          )}
        </div>
      </aside>

      {/* Zone 4: 좌하단 투명 지휘관+핑구 초상화 + 남극 다크 브리핑 창 */}
      <section
        className={`p9-slg-dialogue-layer${briefOpen ? "" : " hidden-brief"}`}
        aria-label="남극 기지 지휘관 브리핑"
      >
        <div className="p9-slg-dialogue-wrap">
          <div className="p9-slg-portrait-wrap" aria-hidden="true">
            <img
              src="/images/ping9-commander.png"
              alt="한결 통신 대장과 핑구"
              className="p9-slg-portrait-img"
            />
          </div>

          <div className="p9-slg-dialogue-box">
            <div className="p9-slg-speaker-row">
              <div className="p9-slg-speaker-left">
                <span className="p9-slg-nameplate">한결 &amp; 핑구</span>
                <span className="p9-slg-role">남극 Ping9 기지 통신 지휘관</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span className="p9-slg-zone-tag">
                  {activeStat.sector.code} · {activeStat.doneCount}/{activeStat.totalCount} 완료 ({activeStat.pct}%)
                </span>
                <button
                  type="button"
                  className="p9-slg-hud-btn"
                  onClick={() => setBriefOpen(false)}
                  aria-label="브리핑 접기"
                >
                  ✕
                </button>
              </div>
            </div>

            <div>
              <h1 className="p9-slg-brief-title">{activeStat.sector.headline}</h1>
              <p className="p9-slg-brief-body">{activeStat.sector.summary}</p>
            </div>

            {/* 해당 거점의 실제 레슨 퀵 출항 칩 */}
            <div className="p9-slg-lesson-strip">
              {activeStat.lessons.length === 0 ? (
                <span style={{ fontSize: 12, color: "#9ab6d4" }}>
                  {session.guest
                    ? "게스트 모드는 초급 레슨만 열려 있습니다. 가입하면 이 거점이 해금됩니다."
                    : "표시 가능한 레슨이 없습니다."}
                </span>
              ) : (
                activeStat.lessons.slice(0, 4).map((lesson) => {
                  const done = passed.has(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      type="button"
                      className={`p9-slg-lesson-chip${done ? " done" : ""}`}
                      onClick={() => onPick(lesson)}
                      title={`${UNIT_TITLES[lesson.unit] ?? lesson.unit} · ${lesson.title}`}
                    >
                      <span>{done ? "✓" : "○"}</span>
                      <span>{lesson.title}</span>
                    </button>
                  );
                })
              )}
              {activeStat.lessons.length > 4 && (
                <button
                  type="button"
                  className="p9-slg-lesson-chip"
                  onClick={() => setActiveModal("sector")}
                >
                  +{activeStat.lessons.length - 4}개 더 보기
                </button>
              )}
            </div>

            <div className="p9-slg-brief-foot">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                <button
                  type="button"
                  className="p9-slg-cta-secondary"
                  onClick={() => setActiveModal("sector")}
                >
                  거점 레슨 전체 ({activeStat.totalCount})
                </button>
                <a href="#/dashboard@progress" className="p9-slg-hud-btn">
                  모험 지도 ↗
                </a>
              </div>

              {quickLaunchLesson !== null ? (
                <button
                  type="button"
                  className="p9-slg-cta-primary"
                  onClick={() => onPick(quickLaunchLesson)}
                >
                  <span>{quickLaunchLesson.title} 실습 출항</span>
                  <span aria-hidden="true">↗</span>
                </button>
              ) : (
                <a href="#/practice" className="p9-slg-cta-primary">
                  자유 연습 시뮬레이터 열기 ↗
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Zone 5: 하단 전략 액션 독 */}
      <nav className="p9-slg-dock" aria-label="남극 Ping9 기지 전략 메뉴">
        <div className="p9-slg-dock-inner">
          <button
            type="button"
            className="p9-slg-orb"
            onClick={() => {
              setActiveModal(null);
              setBriefOpen(true);
            }}
            title="지휘관 브리핑 열기"
          >
            <span aria-hidden="true">🧭</span>
            <span>본부</span>
          </button>

          <div className="p9-slg-dock-bar">
            <button
              type="button"
              className="p9-slg-dock-btn"
              onClick={() => setActiveModal("tracks")}
            >
              <span>학습 트랙</span>
              <span className="p9-slg-dock-badge">{visibleLessons.length}</span>
            </button>

            <a href="#/practice" className="p9-slg-dock-btn">
              <span>자유 연습</span>
            </a>

            <button
              type="button"
              className="p9-slg-dock-btn"
              onClick={() => setActiveModal("class")}
            >
              <span>학급 · 과제</span>
              {pendingAssignments.length > 0 && (
                <span className="p9-slg-dock-badge">{pendingAssignments.length}</span>
              )}
            </button>

            <button
              type="button"
              className="p9-slg-dock-btn"
              onClick={() => setActiveModal("tools")}
            >
              <span>도구 · 기록</span>
            </button>
          </div>

          <button
            type="button"
            className="p9-slg-orb glacier"
            onClick={() => {
              if (resume !== null) onPick(resume);
              else window.location.hash = "#/practice";
            }}
            title={resume !== null ? `다음 추천 레슨 출항: ${resume.title}` : "자유 연습 시뮬레이터"}
          >
            <span aria-hidden="true">✦</span>
            <span>출정</span>
          </button>
        </div>
      </nav>

      {/* 오프닝 인트로 */}
      <AntarcticSlgIntro
        open={introOpen}
        explorerName={session.name}
        totalLessons={visibleLessons.length}
        totalPassed={totalPassed}
        onComplete={completeIntro}
      />

      {/* SLG 모달 (거점 전체 레슨 / 학습 트랙 / 학급·과제 / 도구·기록) */}
      {activeModal !== null && (
        <div
          className="p9-slg-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(ev) => {
            if (ev.target === ev.currentTarget) setActiveModal(null);
          }}
        >
          <div className="p9-slg-modal">
            <div className="p9-slg-modal-head">
              <h2>
                {activeModal === "sector" && `${activeStat.sector.name} · 전체 레슨 (${activeStat.totalCount})`}
                {activeModal === "tracks" && "남극 Ping9 기지 · 전체 학습 트랙"}
                {activeModal === "class" && "학급 · 과제 · 소통 본부"}
                {activeModal === "tools" && "탐험 도구 · 기록 · 설정"}
              </h2>
              <button
                type="button"
                className="p9-slg-hud-btn"
                onClick={() => setActiveModal(null)}
              >
                닫기 ✕
              </button>
            </div>

            <div className="p9-slg-modal-body">
              {activeModal === "sector" && (
                activeStat.lessons.length === 0 ? (
                  <p className="edu-note">
                    {session.guest
                      ? "게스트 계정은 초급 레슨만 열려 있습니다. 회원가입 후 전체 거점을 이용할 수 있습니다."
                      : "이 거점에 표시할 레슨이 없습니다."}
                  </p>
                ) : (
                  <div className="edu-grid">
                    {activeStat.lessons.map((lesson) => (
                      <LessonCard
                        key={lesson.id}
                        lesson={lesson}
                        done={passed.has(lesson.id)}
                        onPick={(picked) => {
                          setActiveModal(null);
                          onPick(picked);
                        }}
                      />
                    ))}
                  </div>
                )
              )}

              {activeModal === "tracks" && (
                <div className="p9-slg-grid-cards">
                  <a href="#/dashboard@resume" className="p9-slg-link-card">
                    <strong>이어서 학습</strong>
                    <span>현재 학습 경로의 다음 미통과 레슨과 연속 학습 스트릭을 확인합니다.</span>
                  </a>
                  <a href="#/dashboard@progress" className="p9-slg-link-card">
                    <strong>모험 지도 &amp; 단원 진도</strong>
                    <span>N1~N12 전체 단원 지도와 단원별 완료 현황을 한눈에 봅니다.</span>
                  </a>
                  <a href="#/dashboard@levels" className="p9-slg-link-card">
                    <strong>단계별 학습</strong>
                    <span>초급 → 중급 → 고급 → 심화 난이도 순으로 차근차근 실습합니다.</span>
                  </a>
                  <a href="#/dashboard@layers" className="p9-slg-link-card">
                    <strong>계층 공부 (OSI 7계층)</strong>
                    <span>물리·데이터링크·네트워크·전송·응용 계층과 캡슐화 과정을 익힙니다.</span>
                  </a>
                  <a href="#/dashboard@protocols" className="p9-slg-link-card">
                    <strong>프로토콜 공부</strong>
                    <span>ICMP, ARP, VLAN, RIP, NAT, DNS, HTTP, VPN 등 프로토콜별로 모았습니다.</span>
                  </a>
                  <a href="#/dashboard@ipaddr" className="p9-slg-link-card">
                    <strong>IP 주소 공부</strong>
                    <span>클래스·서브넷 분할·VLSM·수퍼네팅 주소 체계를 집중 연습합니다.</span>
                  </a>
                  {!session.guest && (
                    <>
                      <a href="#/dashboard@advanced" className="p9-slg-link-card">
                        <strong>심화 공부</strong>
                        <span>로드밸런싱·방화벽·VPN·NAT 실전 보안 및 고가용성 과정입니다.</span>
                      </a>
                      <a href="#/dashboard@cisco" className="p9-slg-link-card">
                        <strong>Cisco 장비 CLI</strong>
                        <span>Cisco IOS 명령어로 라우터·스위치를 직접 구성하는 장비 실습입니다.</span>
                      </a>
                    </>
                  )}
                </div>
              )}

              {activeModal === "class" && (
                <div className="p9-slg-grid-cards">
                  <a href="#/dashboard@assignments" className="p9-slg-link-card">
                    <strong>과제 ({pendingAssignments.length}개 남음)</strong>
                    <span>소속 반에서 배정된 네트워크 실습 과제와 마감일을 확인합니다.</span>
                  </a>
                  {!session.guest && (
                    <a href="#/dashboard@join" className="p9-slg-link-card">
                      <strong>내 반 ({classes.length}개 소속)</strong>
                      <span>참가 코드로 반에 합류하고 반별 과제 달성률을 확인합니다.</span>
                    </a>
                  )}
                  <a href="#/dashboard@ranking" className="p9-slg-link-card">
                    <strong>반 랭킹</strong>
                    <span>같은 반 대원들과 통과한 레슨 수를 비교하며 함께 성장합니다.</span>
                  </a>
                  <a href="#/dashboard@notices" className="p9-slg-link-card">
                    <strong>공지사항</strong>
                    <span>교관 및 기지 운영진의 최신 공지를 확인합니다.</span>
                  </a>
                  <a href="#/dashboard@qna" className="p9-slg-link-card">
                    <strong>Q&amp;A 질문 게시판</strong>
                    <span>막히는 토폴로지나 명령어를 질문하고 답변을 나눕니다.</span>
                  </a>
                  <a href="#/dashboard@notify" className="p9-slg-link-card">
                    <strong>기지 알림 ({notices.length})</strong>
                    <span>마감 임박 과제, 스트릭 유지 알림, 주간 목표 안내를 확인합니다.</span>
                  </a>
                </div>
              )}

              {activeModal === "tools" && (
                <div className="p9-slg-grid-cards">
                  <a href="#/practice" className="p9-slg-link-card">
                    <strong>자유 연습 시뮬레이터</strong>
                    <span>채점 제한 없이 원하는 라우터·스위치·PC 토폴로지를 자유롭게 실험합니다.</span>
                  </a>
                  <a href="#/dashboard@converter" className="p9-slg-link-card">
                    <strong>진법 변환기</strong>
                    <span>2진수·10진수·16진수 및 서브넷 비트 계산을 빠르게 확인합니다.</span>
                  </a>
                  <a href="#/dashboard@calendar" className="p9-slg-link-card">
                    <strong>학습 기록 캘린더</strong>
                    <span>일별 레슨 통과 히스토리와 연속 학습 흐름을 달력으로 확인합니다.</span>
                  </a>
                  <a href="#/dashboard@settings" className="p9-slg-link-card">
                    <strong>설정 · 테마 전환</strong>
                    <span>표시 이름, 주간 목표, 테마(남극 SLG / PING9 라이트 / CompaZ)를 변경합니다.</span>
                  </a>
                  <button
                    type="button"
                    className="p9-slg-link-card"
                    onClick={() => {
                      setActiveModal(null);
                      onSwitchClassic();
                    }}
                  >
                    <strong>클래식 목록 대시보드</strong>
                    <span>기존 사이드바 + 카드 그리드 화면으로 잠시 전환해 확인합니다.</span>
                  </button>
                  <a href={PORTAL_URL} className="p9-slg-link-card">
                    <strong>compazplay 메인 포털 ↗</strong>
                    <span>컴파즈 쉘터 대륙 지도로 돌아가 다른 아카데미로 이동합니다.</span>
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

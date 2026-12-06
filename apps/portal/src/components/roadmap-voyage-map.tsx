"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Clock,
  Compass,
  Flag,
  MessageSquare,
  Moon,
  Snowflake,
  Sparkles,
  Sun,
} from "lucide-react";
import {
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";
import { buildVoyageMapLayout } from "@/lib/voyage-map-layout";
import { matchBundleToRealmKey, EXPLORER_REALMS } from "@/lib/explorer-world";
import { VoyageReliefTerrain } from "@/components/voyage-relief-terrain";

interface RoadmapVoyageMapProps {
  bundle: StudentRoadmapBundle;
  noteDrafts: Record<string, string>;
  onNoteDraftChange: (stepKey: string, value: string) => void;
  onSaveStep: (step: MergedRoadmapStep, nextStatus: StepStatus) => void;
  onBackToWorld?: () => void;
  isPending: boolean;
}

const STATUS_OPTIONS: StepStatus[] = ["todo", "in_progress", "completed", "blocked"];

export function RoadmapVoyageMap({
  bundle,
  noteDrafts,
  onNoteDraftChange,
  onSaveStep,
  onBackToWorld,
  isPending,
}: RoadmapVoyageMapProps) {
  const layout = useMemo(() => buildVoyageMapLayout(bundle.steps), [bundle.steps]);
  const realmKey = useMemo(() => matchBundleToRealmKey(bundle), [bundle]);
  const realm = EXPLORER_REALMS[realmKey];
  const isAntarctica = Boolean(realm.isIce);
  const [chartMode, setChartMode] = useState<"light" | "dark">("light");
  const [selectedKey, setSelectedKey] = useState<string>(
    layout.shipPort?.step.key ?? layout.ports[0]?.step.key ?? ""
  );

  useEffect(() => {
    const stillExists = layout.ports.some((p) => p.step.key === selectedKey);
    if (!stillExists) {
      setSelectedKey(layout.shipPort?.step.key ?? layout.ports[0]?.step.key ?? "");
    }
  }, [layout, selectedKey]);

  const selectedPort =
    layout.ports.find((p) => p.step.key === selectedKey) ??
    layout.shipPort ??
    layout.ports[0] ??
    null;

  const selectedStep = selectedPort?.step ?? null;
  const draftNote = selectedStep
    ? noteDrafts[selectedStep.key] ?? selectedStep.studentNote ?? ""
    : "";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Left: Nautical Sea Chart */}
      <section className="lg:col-span-8 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            {onBackToWorld && (
              <button
                type="button"
                onClick={onBackToWorld}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-semibold transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>세계 지도</span>
              </button>
            )}
            {isAntarctica ? (
              <Snowflake className="w-4 h-4 text-[var(--patina)] shrink-0" />
            ) : (
              <Compass className="w-4 h-4 text-[var(--primary)] shrink-0" />
            )}
            <span className="font-semibold truncate">{realm.name} · 대륙 탐사 지도</span>
            <span className="hidden sm:inline text-[var(--fg-muted)]">
              · 거점을 클릭해 진도와 탐험 일지를 기록하세요
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden md:flex items-center gap-2.5 text-[11px] text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--patina)]" />
                완료
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--primary)]" />
                학습 중
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--danger)]" />
                질문·막힘
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg)]" />
                대기
              </span>
            </div>

            <button
              type="button"
              onClick={() => setChartMode((m) => (m === "light" ? "dark" : "light"))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-[11px] font-medium transition cursor-pointer"
            >
              {chartMode === "light" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>고지도 양피지</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>야간 서재</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div
          className={`${
            chartMode === "dark" ? "voyage-chart-dark" : "voyage-chart-light"
          } p-2.5 sm:p-3.5 overflow-x-auto`}
          style={{ background: "var(--frame-bg)" }}
        >
          <svg
            viewBox="0 0 960 580"
            className="w-full min-w-[660px] h-auto block rounded-2xl"
            style={{
              border: "2px solid var(--frame-border)",
              background: "var(--sea-mid)",
            }}
            role="img"
            aria-label={`${bundle.roadmap.title} 대륙 탐사 지도`}
          >
            <defs>
              <radialGradient id="compazSeaGrad" cx="48%" cy="46%" r="65%">
                <stop offset="0%" style={{ stopColor: "var(--sea-shallow)" }} />
                <stop offset="65%" style={{ stopColor: "var(--sea-mid)" }} />
                <stop offset="100%" style={{ stopColor: "var(--sea-deep)" }} />
              </radialGradient>

              <linearGradient id="compazLandGrad" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" style={{ stopColor: "var(--land-top)" }} />
                <stop offset="55%" style={{ stopColor: "var(--land-fill)" }} />
                <stop offset="100%" style={{ stopColor: "var(--land-mid)" }} />
              </linearGradient>

              <linearGradient id="compazIceLandGrad" x1="12%" y1="8%" x2="88%" y2="92%">
                <stop offset="0%" style={{ stopColor: "var(--ice-top)" }} />
                <stop offset="55%" style={{ stopColor: "var(--ice-fill)" }} />
                <stop offset="100%" style={{ stopColor: "var(--ice-mid)" }} />
              </linearGradient>

              <linearGradient id="compazCliffGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" style={{ stopColor: "var(--land-cliff)" }} />
                <stop offset="100%" style={{ stopColor: "var(--land-cliff-dark)" }} />
              </linearGradient>

              <radialGradient id="compazLighthouseBeam" cx="0%" cy="50%" r="100%">
                <stop offset="0%" style={{ stopColor: "var(--brass-bright)" }} stopOpacity="0.58" />
                <stop offset="100%" style={{ stopColor: "var(--brass-bright)" }} stopOpacity="0" />
              </radialGradient>

              <pattern id="compazWavePattern" width="60" height="36" patternUnits="userSpaceOnUse">
                <path
                  d="M 6 18 Q 14 13, 22 18 T 38 18"
                  fill="none"
                  style={{ stroke: "var(--sea-grid)" }}
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 32 32 Q 40 28, 48 32"
                  fill="none"
                  style={{ stroke: "var(--sea-grid)" }}
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </pattern>

              <pattern
                id="compazFogHatch"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(35)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="10"
                  style={{ stroke: "var(--land-fog-stroke)" }}
                  strokeWidth="0.9"
                  strokeOpacity="0.28"
                />
              </pattern>

              <filter id="compazLandShadow" x="-8%" y="-8%" width="116%" height="116%">
                <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1a120a" floodOpacity="0.18" />
              </filter>

              <clipPath id="compazTravelerSealClip">
                <circle cx="0" cy="0" r="52" />
              </clipPath>

              <clipPath id="compazTravelerPinClip">
                <circle cx="0" cy="-22" r="19" />
              </clipPath>
            </defs>

            {/* 1. Sea Surface & Waves */}
            <rect x="0" y="0" width="960" height="580" fill="url(#compazSeaGrad)" />
            <rect x="0" y="0" width="960" height="580" fill="url(#compazWavePattern)" />

            {/* 2. Latitude / Longitude Grid */}
            <g strokeWidth="1" style={{ stroke: "var(--sea-grid)" }}>
              <line x1="0" y1="116" x2="960" y2="116" />
              <line x1="0" y1="232" x2="960" y2="232" />
              <line x1="0" y1="348" x2="960" y2="348" />
              <line x1="0" y1="464" x2="960" y2="464" />
              <line x1="160" y1="0" x2="160" y2="580" />
              <line x1="320" y1="0" x2="320" y2="580" />
              <line x1="480" y1="0" x2="480" y2="580" />
              <line x1="640" y1="0" x2="640" y2="580" />
              <line x1="800" y1="0" x2="800" y2="580" />
            </g>

            {/* Rhumb Lines radiating from Compass Rose */}
            <g strokeWidth="1" style={{ stroke: "var(--rhumb-line)" }}>
              <line x1="852" y1="488" x2="0" y2="120" />
              <line x1="852" y1="488" x2="220" y2="0" />
              <line x1="852" y1="488" x2="520" y2="0" />
              <line x1="852" y1="488" x2="760" y2="0" />
              <line x1="852" y1="488" x2="0" y2="360" />
              <line x1="852" y1="488" x2="0" y2="510" />
            </g>

            {/* Map Coordinates */}
            <g fontSize="12" fontFamily="monospace" style={{ fill: "var(--ink-muted)" }} opacity="0.72">
              <text x="14" y="111">38°N</text>
              <text x="14" y="227">36°N</text>
              <text x="14" y="343">34°N</text>
              <text x="14" y="459">32°N</text>
              <text x="166" y="22">124°E</text>
              <text x="326" y="22">126°E</text>
              <text x="486" y="22">128°E</text>
              <text x="646" y="22">130°E</text>
            </g>

            {/* Region Name Calligraphy */}
            <g textAnchor="middle" style={{ fill: "var(--ink-muted)" }} opacity="0.56">
              <text
                x="462"
                y="312"
                fontSize="15"
                letterSpacing="5"
                className="font-display"
                fontWeight="700"
              >
                {realm.englishName}
              </text>
              <text x="462" y="331" fontSize="12" letterSpacing="2">
                {realm.name} · {realm.subject}
              </text>
            </g>

            {/* 3-6. High-Precision 2.5D Relief Continents, Mountains, River, Landmarks & Custom Atolls */}
            <VoyageReliefTerrain
              roadmapSlug={bundle.roadmap.slug}
              eastContinentActive={layout.eastContinentActive}
              customAtollCenters={layout.customAtollCenters}
              isAntarctica={isAntarctica}
              continentTitle={realm.name}
            />

            {/* 7. Sea Voyage Routes with subtle floating shadow */}
            <g>
              {layout.routes.map((route) => {
                const stroke =
                  route.state === "completed"
                    ? "var(--route-done)"
                    : route.state === "active"
                      ? "var(--route-active)"
                      : "var(--route-todo)";
                const dash =
                  route.state === "completed"
                    ? undefined
                    : route.state === "active"
                      ? "8 6"
                      : "6 6";
                return (
                  <g key={route.id}>
                    <path
                      d={route.pathD}
                      transform="translate(0, 3)"
                      fill="none"
                      stroke="#1a120a"
                      strokeOpacity="0.16"
                      strokeWidth={route.isBranch ? 2.4 : 3.4}
                      strokeLinecap="round"
                      strokeDasharray={dash}
                    />
                    <path
                      d={route.pathD}
                      fill="none"
                      style={{ stroke }}
                      strokeWidth={route.isBranch ? 2.4 : route.state === "completed" ? 3.8 : 3.2}
                      strokeLinecap="round"
                      strokeDasharray={dash}
                      className={route.state === "active" ? "voyage-route-animated" : undefined}
                    />
                  </g>
                );
              })}
            </g>

            {/* 8. Interactive Port Waypoints */}
            <g>
              {layout.ports.map((port) => {
                const isSelected = port.step.key === selectedStep?.key;
                const status = port.step.effectiveStatus;
                const isDone = status === "completed";
                const isWorking = status === "in_progress";
                const isBlocked = status === "blocked";

                const fillColor = isDone
                  ? "var(--chart-patina)"
                  : isWorking
                    ? "var(--brass)"
                    : isBlocked
                      ? "var(--chart-danger)"
                      : "var(--badge-bg)";
                const strokeColor =
                  isDone || isWorking || isBlocked ? "var(--badge-bg)" : "var(--land-stroke)";
                const markColor = isDone || isWorking || isBlocked ? "#fbf8f1" : "var(--ink-main)";
                const labelW = Math.max(92, port.shortLabel.length * 12 + 20);
                const labelY = port.y + 22;

                return (
                  <g
                    key={port.step.key}
                    className="voyage-port-node"
                    tabIndex={0}
                    role="button"
                    aria-label={`${port.displayIndex}단계 ${port.step.title}`}
                    onClick={() => setSelectedKey(port.step.key)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedKey(port.step.key);
                      }
                    }}
                  >
                    {isWorking && (
                      <circle
                        cx={port.x}
                        cy={port.y}
                        r={18}
                        fill="none"
                        style={{ stroke: "var(--brass-bright)" }}
                        strokeWidth="2.4"
                        className="voyage-active-pulse"
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={port.x}
                        cy={port.y}
                        r={20}
                        fill="none"
                        style={{ stroke: "var(--ink-main)" }}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                    )}
                    <circle
                      cx={port.x}
                      cy={port.y}
                      r={port.step.isCustom ? 12 : 14}
                      style={{ fill: fillColor, stroke: strokeColor }}
                      strokeWidth="2.5"
                    />
                    <text
                      x={port.x}
                      y={port.y + 4.5}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight="700"
                      style={{ fill: markColor, pointerEvents: "none" }}
                    >
                      {isDone ? "✓" : isWorking ? "★" : isBlocked ? "!" : port.displayIndex}
                    </text>

                    <rect
                      x={port.x - labelW / 2}
                      y={labelY}
                      width={labelW}
                      height="22"
                      rx="6"
                      style={{
                        fill: "var(--badge-bg)",
                        stroke: isSelected ? "var(--brass)" : "var(--frame-border)",
                      }}
                      strokeWidth={isSelected ? "1.8" : "1.1"}
                      fillOpacity="0.95"
                    />
                    <text
                      x={port.x}
                      y={labelY + 15}
                      textAnchor="middle"
                      fontSize="12"
                      fontWeight={isSelected ? "700" : "600"}
                      style={{ fill: "var(--ink-main)", pointerEvents: "none" }}
                    >
                      {port.shortLabel}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* 9. Traveler Emblem Pin gliding smoothly to selected/active port */}
            {(selectedPort ?? layout.shipPort) && (
              <g
                style={{
                  transform: `translate(${(selectedPort ?? layout.shipPort)!.x}px, ${(selectedPort ?? layout.shipPort)!.y - 16}px)`,
                  transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                aria-label="현재 여행자 위치"
              >
                <g className="voyage-ship-bob" filter="url(#compazLandShadow)">
                  <path
                    d="M -8 -6 L 0 5 L 8 -6 Z"
                    style={{ fill: "var(--brass-bright)", stroke: "var(--ink-main)" }}
                    strokeWidth="1.1"
                  />
                  <circle
                    cx="0"
                    cy="-22"
                    r="21.5"
                    style={{ fill: "var(--badge-bg)", stroke: "var(--brass-bright)" }}
                    strokeWidth="2.8"
                  />
                  <image
                    href="/images/compaz-traveler-emblem.jpg"
                    x="-22"
                    y="-44"
                    width="44"
                    height="44"
                    preserveAspectRatio="xMidYMid slice"
                    clipPath="url(#compazTravelerPinClip)"
                  />
                  <circle
                    cx="0"
                    cy="-22"
                    r="19"
                    fill="none"
                    style={{ stroke: "var(--brass)" }}
                    strokeWidth="1.2"
                  />
                </g>
              </g>
            )}

            {/* 10. Antique Brass Traveler Compass Seal (Bottom-Right) */}
            <g transform="translate(852, 488)" aria-label="compazplay 여행자 나침반 엠블럼">
              <circle
                cx="0"
                cy="0"
                r="55"
                style={{ fill: "var(--badge-bg)", stroke: "var(--brass)" }}
                strokeWidth="2.2"
                filter="url(#compazLandShadow)"
              />
              <image
                href="/images/compaz-traveler-emblem.jpg"
                x="-60"
                y="-60"
                width="120"
                height="120"
                preserveAspectRatio="xMidYMid slice"
                clipPath="url(#compazTravelerSealClip)"
              />
              <circle
                cx="0"
                cy="0"
                r="52"
                fill="none"
                style={{ stroke: "var(--brass)" }}
                strokeWidth="1.6"
              />
              <text
                x="0"
                y="69"
                textAnchor="middle"
                fontSize="12"
                fontFamily="monospace"
                fontWeight="700"
                style={{ fill: "var(--ink-muted)" }}
              >
                COMPAZ
              </text>
            </g>

            {/* 11. Cartographic Scale Bar (Bottom-Left) */}
            <g transform="translate(24, 526)">
              <rect
                x="0"
                y="0"
                width="172"
                height="34"
                rx="8"
                style={{ fill: "var(--badge-bg)", stroke: "var(--frame-border)" }}
                strokeWidth="1.2"
                fillOpacity="0.92"
              />
              <text
                x="12"
                y="15"
                fontSize="12"
                fontWeight="700"
                className="font-display"
                style={{ fill: "var(--ink-main)" }}
              >
                SCALE · {bundle.stats.completed}/{bundle.stats.total} 거점 통과
              </text>
              <line x1="12" y1="25" x2="158" y2="25" style={{ stroke: "var(--brass)" }} strokeWidth="2" />
              <line x1="12" y1="21" x2="12" y2="29" style={{ stroke: "var(--brass)" }} strokeWidth="2" />
              <line x1="85" y1="22" x2="85" y2="28" style={{ stroke: "var(--brass)" }} strokeWidth="1.5" />
              <line x1="158" y1="21" x2="158" y2="29" style={{ stroke: "var(--brass)" }} strokeWidth="2" />
            </g>
          </svg>
        </div>
      </section>

      {/* Right: Ship's Log Detail Panel */}
      <aside className="lg:col-span-4 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-4 shadow-sm">
        {selectedStep && selectedPort ? (
          <>
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border)]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                  <Flag className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span className="font-mono">
                    {selectedStep.isCustom
                      ? "개별 보충 거점"
                      : `BASE ${String(selectedPort.displayIndex).padStart(2, "0")}`}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold tracking-tight mt-1">
                  {selectedStep.title}
                </h2>
              </div>

              <span
                className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  backgroundColor:
                    selectedStep.effectiveStatus === "completed"
                      ? "var(--patina-soft)"
                      : selectedStep.effectiveStatus === "blocked"
                        ? "rgba(159, 45, 36, 0.12)"
                        : "var(--brass-soft)",
                  color:
                    selectedStep.effectiveStatus === "completed"
                      ? "var(--patina)"
                      : selectedStep.effectiveStatus === "blocked"
                        ? "var(--danger)"
                        : "var(--primary)",
                }}
              >
                {STEP_STATUS_LABELS[selectedStep.effectiveStatus]}
              </span>
            </div>

            {selectedStep.description && (
              <p className="text-xs leading-relaxed text-[var(--fg-muted)]">
                {selectedStep.description}
              </p>
            )}

            {/* Time & Due Metadata */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                <div className="text-[var(--fg-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  <span>예상 시간</span>
                </div>
                <div className="font-semibold mt-0.5">
                  {selectedStep.estimatedHours ? `약 ${selectedStep.estimatedHours}시간` : "자율 학습"}
                </div>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2">
                <div className="text-[var(--fg-muted)] flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  <span>목표 완료일</span>
                </div>
                <div
                  className={`font-semibold font-mono mt-0.5 ${
                    selectedStep.isOverdue ? "text-[var(--danger)]" : ""
                  }`}
                >
                  {selectedStep.dueDate
                    ? `${selectedStep.dueDate}${selectedStep.isOverdue ? " (지연)" : ""}`
                    : "미지정"}
                </div>
              </div>
            </div>

            {/* External / Portal Launch Link */}
            {selectedStep.href && (
              <a
                href={selectedStep.href}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-xs font-semibold transition"
              >
                <span>{selectedStep.hrefLabel ?? "탐사 사이트 열기"}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}

            {/* Ping9 Auto-sync Notice */}
            {selectedStep.linkedLessonId && (
              <div
                className="rounded-xl border border-[var(--patina)]/35 px-3 py-2.5 text-xs"
                style={{ backgroundColor: "var(--patina-soft)" }}
              >
                <div className="font-semibold text-[var(--patina)] flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {selectedStep.ping9Passed
                      ? "Ping9 실습 통과 자동 완료됨"
                      : "Ping9 실습 자동 연동 단계"}
                  </span>
                </div>
                <div className="text-[var(--fg-muted)] font-mono mt-0.5">
                  lesson: {selectedStep.linkedLessonId}
                </div>
              </div>
            )}

            {/* Mentor Feedback */}
            {selectedStep.mentorFeedback && (
              <div
                className="rounded-xl border border-[var(--border-strong)] px-3 py-2.5 text-xs space-y-1"
                style={{ backgroundColor: "var(--brass-soft)" }}
              >
                <div className="font-semibold text-[var(--primary)] flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>멘토(강사) 피드백</span>
                </div>
                <p className="text-[var(--fg)] leading-relaxed whitespace-pre-wrap">
                  {selectedStep.mentorFeedback}
                </p>
              </div>
            )}

            {/* Interactive Status Buttons */}
            <div className="space-y-2">
              <div className="text-xs font-semibold">진도 상태 변경</div>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((st) => {
                  const active = selectedStep.effectiveStatus === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={isPending}
                      onClick={() => onSaveStep(selectedStep, st)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer disabled:opacity-50 ${
                        active
                          ? st === "completed"
                            ? "border-[var(--patina)] bg-[var(--patina)] text-[#fdfaf3]"
                            : st === "blocked"
                              ? "border-[var(--danger)] bg-[var(--danger)] text-[#fdfaf3]"
                              : "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--border-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {STEP_STATUS_LABELS[st]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Student Note */}
            <div className="space-y-2">
              <label htmlFor="voyage-student-note" className="block text-xs font-semibold">
                나의 탐험 일지
              </label>
              <textarea
                id="voyage-student-note"
                rows={2}
                value={draftNote}
                onChange={(e) => onNoteDraftChange(selectedStep.key, e.target.value)}
                placeholder="이 거점에서 배운 내용이나 막힌 점을 기록해 두세요..."
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs focus:outline-none focus:border-[var(--primary)]"
              />
              <button
                type="button"
                disabled={isPending}
                onClick={() => onSaveStep(selectedStep, selectedStep.status)}
                className="w-full py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                탐험 일지 저장
              </button>
            </div>

            {/* Quick Waypoint Jump List */}
            <div className="pt-3 border-t border-[var(--border)] space-y-1.5">
              <div className="text-xs font-semibold text-[var(--fg-muted)]">전체 거점 목록</div>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                {layout.ports.map((p) => {
                  const isCurrent = p.step.key === selectedStep.key;
                  const st = p.step.effectiveStatus;
                  return (
                    <button
                      key={p.step.key}
                      type="button"
                      onClick={() => setSelectedKey(p.step.key)}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left text-xs transition cursor-pointer border ${
                        isCurrent
                          ? "border-[var(--primary)] bg-[var(--bg)] font-semibold"
                          : "border-transparent hover:bg-[var(--bg)]"
                      }`}
                    >
                      <span className="truncate flex items-center gap-1.5">
                        {p.step.isOverdue && (
                          <AlertTriangle className="w-3 h-3 text-[var(--danger)] shrink-0" />
                        )}
                        <span className="truncate">
                          {p.step.isCustom ? "[보충]" : `${p.displayIndex}.`} {p.shortLabel}
                        </span>
                      </span>
                      <span
                        className="shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          backgroundColor:
                            st === "completed"
                              ? "var(--patina-soft)"
                              : st === "blocked"
                                ? "rgba(159, 45, 36, 0.12)"
                                : "var(--surface-subtle)",
                          color:
                            st === "completed"
                              ? "var(--patina)"
                              : st === "blocked"
                                ? "var(--danger)"
                                : "var(--fg-muted)",
                        }}
                      >
                        {STEP_STATUS_LABELS[st]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          <div className="py-10 text-center text-xs text-[var(--fg-muted)]">
            표시할 학습 단계가 아직 등록되지 않았습니다.
          </div>
        )}
      </aside>
    </div>
  );
}

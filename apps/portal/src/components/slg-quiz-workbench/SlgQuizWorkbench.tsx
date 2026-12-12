"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  Play,
  RotateCcw,
  Sparkles,
  Terminal,
  Blocks,
  X,
} from "lucide-react";
import type { SlgQuizWorkbenchProps, SlgThemePreset } from "./types";

const THEME_TOKENS: Record<
  SlgThemePreset,
  {
    stageBg: string;
    panelBg: string;
    slotBg: string;
    brass: string;
    brassBright: string;
    patina: string;
    patinaBright: string;
    borderGold: string;
    borderGoldStrong: string;
  }
> = {
  "arctic-slate": {
    stageBg: "#0d151c",
    panelBg: "rgba(14, 23, 31, 0.91)",
    slotBg: "rgba(9, 16, 23, 0.78)",
    brass: "#d4a657",
    brassBright: "#f2cf84",
    patina: "#48b0a2",
    patinaBright: "#84ece0",
    borderGold: "rgba(212, 166, 87, 0.42)",
    borderGoldStrong: "rgba(242, 207, 132, 0.78)",
  },
  "hexaris-navy": {
    stageBg: "#0b1420",
    panelBg: "rgba(13, 24, 38, 0.91)",
    slotBg: "rgba(8, 15, 25, 0.78)",
    brass: "#d4a657",
    brassBright: "#f4d38a",
    patina: "#3ea6b8",
    patinaBright: "#7ce4f5",
    borderGold: "rgba(212, 166, 87, 0.42)",
    borderGoldStrong: "rgba(244, 211, 138, 0.78)",
  },
  "metrika-ochre": {
    stageBg: "#17120d",
    panelBg: "rgba(26, 20, 14, 0.91)",
    slotBg: "rgba(16, 12, 8, 0.78)",
    brass: "#d9a24e",
    brassBright: "#f5cf84",
    patina: "#57a998",
    patinaBright: "#8be6d3",
    borderGold: "rgba(217, 162, 78, 0.42)",
    borderGoldStrong: "rgba(245, 207, 132, 0.78)",
  },
  "verdigris-isle": {
    stageBg: "#0e1817",
    panelBg: "rgba(14, 27, 25, 0.91)",
    slotBg: "rgba(9, 18, 17, 0.78)",
    brass: "#cfa156",
    brassBright: "#efd08c",
    patina: "#4fb59b",
    patinaBright: "#8ef0d6",
    borderGold: "rgba(207, 161, 86, 0.42)",
    borderGoldStrong: "rgba(239, 208, 140, 0.78)",
  },
};

export function SlgQuizWorkbench({
  theme = "arctic-slate",
  brandSubtitle,
  rankLabel,
  mapBgSrc,
  backHref,
  backLabel = "지도로 돌아가기",
  missionLabel,
  missionSteps,
  activeMissionId,
  onSelectMission,
  metrics,
  leftTitle,
  leftVisualizer,
  mobileStatusSummary,
  rightTitle,
  mentorName,
  mentorRole,
  mentorPortraitSrc,
  missionPrompt,
  blockBuilder,
  onRunCommand,
  onUndo,
  canUndo,
  onResetMission,
  feedback,
  hints,
  isMissionCleared = false,
  onNextMission,
  hasNextMission = false,
}: SlgQuizWorkbenchProps) {
  const t = THEME_TOKENS[theme];
  const [inputMode, setInputMode] = useState<"blocks" | "terminal">("blocks");
  const [mobileTab, setMobileTab] = useState<"visualizer" | "quiz">("quiz");
  const [activeHintLevel, setActiveHintLevel] = useState<number | null>(null);

  const assembledCommand = blockBuilder.selectedBlocks.join(" ").trim();
  const effectiveCommand =
    inputMode === "blocks" ? assembledCommand : blockBuilder.terminalValue.trim();

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!effectiveCommand) return;
    onRunCommand(effectiveCommand);
  };

  const activeHint = hints.find((h) => h.level === activeHintLevel) ?? null;

  return (
    <div
      className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden lg:h-[100dvh] lg:overflow-hidden"
      style={{ backgroundColor: t.stageBg, color: "#f3f1ea" }}
    >
      {/* Background Tactical Map + Vignette */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={mapBgSrc}
          alt=""
          className="h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 45%, rgba(13,21,28,0.42) 0%, rgba(10,17,24,0.86) 100%)",
          }}
        />
      </div>

      {/* Top Strategy SLG HUD Bar */}
      <header
        className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 backdrop-blur-md"
        style={{
          backgroundColor: "rgba(11, 18, 25, 0.94)",
          borderBottom: `1px solid ${t.borderGold}`,
        }}
      >
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-white/5"
            title="compazplay 메인 포털로 이동"
          >
            <div
              className="flex h-8 w-8 items-center justify-center rounded-full border"
              style={{
                borderColor: t.borderGoldStrong,
                background: "rgba(212,166,87,0.14)",
                color: t.brassBright,
              }}
            >
              <Compass className="h-4 w-4" />
            </div>
            <div className="leading-tight">
              <div className="text-xs font-bold tracking-wide text-[#f3f1ea]">
                compazplay · {brandSubtitle}
              </div>
              <div
                className="text-[11px] font-medium"
                style={{ color: t.brassBright }}
              >
                {rankLabel}
              </div>
            </div>
          </Link>
        </div>

        {/* 4 Core SLG Metrics */}
        <div className="hidden flex-wrap items-center gap-3 md:flex">
          {metrics.map((m) => (
            <div
              key={m.key}
              className="min-w-[104px] rounded-lg border px-2.5 py-1"
              style={{
                backgroundColor: "rgba(16, 26, 36, 0.85)",
                borderColor: "rgba(212, 166, 87, 0.25)",
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#b8c7d4]">{m.label}</span>
                <span className="font-mono font-bold tabular-nums text-[#f3f1ea]">
                  {m.value}
                  {typeof m.delta === "number" && m.delta !== 0 ? (
                    <span
                      className="ml-1 text-[10px]"
                      style={{
                        color: m.delta > 0 ? t.patinaBright : "#f08a78",
                      }}
                    >
                      {m.delta > 0 ? `+${m.delta}` : m.delta}
                    </span>
                  ) : null}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.max(0, Math.min(100, m.value))}%`,
                    background:
                      m.tone === "patina"
                        ? `linear-gradient(90deg, ${t.patina}, ${t.patinaBright})`
                        : `linear-gradient(90deg, #9c7231, ${t.brassBright})`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Mission Pill + Back */}
        <div className="flex items-center gap-2">
          <span
            className="rounded-full border px-3 py-1 font-mono text-xs font-semibold tabular-nums"
            style={{
              borderColor: t.borderGoldStrong,
              backgroundColor: "rgba(212,166,87,0.14)",
              color: t.brassBright,
            }}
          >
            {missionLabel}
          </span>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition hover:bg-white/10"
            style={{
              borderColor: t.borderGold,
              backgroundColor: "rgba(18, 29, 39, 0.85)",
              color: "#f3f1ea",
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      {/* Mission Step Selector Bar (when multiple missions exist) */}
      {missionSteps && missionSteps.length > 0 && onSelectMission ? (
        <div
          className="relative z-20 flex items-center gap-2 overflow-x-auto px-4 py-1.5 text-xs"
          style={{
            backgroundColor: "rgba(12, 20, 28, 0.82)",
            borderBottom: "1px solid rgba(212,166,87,0.22)",
          }}
        >
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-[#9db0be]">
            MISSIONS
          </span>
          {missionSteps.map((step, idx) => {
            const isActive = step.id === activeMissionId;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => {
                  setActiveHintLevel(null);
                  onSelectMission(step.id);
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition"
                style={{
                  borderColor: isActive
                    ? t.borderGoldStrong
                    : step.completed
                      ? "rgba(72, 176, 162, 0.55)"
                      : "rgba(212, 166, 87, 0.22)",
                  backgroundColor: isActive
                    ? "rgba(212, 166, 87, 0.22)"
                    : step.completed
                      ? "rgba(72, 176, 162, 0.14)"
                      : "rgba(16, 26, 36, 0.65)",
                  color: isActive ? t.brassBright : "#dce3e8",
                }}
              >
                {step.completed ? (
                  <CheckCircle2
                    className="h-3.5 w-3.5"
                    style={{ color: t.patinaBright }}
                  />
                ) : (
                  <span className="font-mono text-[10px] opacity-75">
                    0{idx + 1}
                  </span>
                )}
                <span>{step.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Mobile Compact Status Bar & Tab Switcher */}
      <div
        className="relative z-20 flex items-center justify-between gap-2 px-4 py-2 lg:hidden"
        style={{
          backgroundColor: "rgba(13, 22, 30, 0.92)",
          borderBottom: `1px solid ${t.borderGold}`,
        }}
      >
        <div className="truncate font-mono text-xs text-[#dce3e8]">
          {mobileStatusSummary}
        </div>
        <div className="flex shrink-0 rounded-lg border border-white/15 bg-black/30 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMobileTab("visualizer")}
            className="rounded-md px-2.5 py-1 font-semibold transition"
            style={{
              backgroundColor:
                mobileTab === "visualizer" ? t.brass : "transparent",
              color: mobileTab === "visualizer" ? "#14100a" : "#dce3e8",
            }}
          >
            저장소 뷰
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("quiz")}
            className="rounded-md px-2.5 py-1 font-semibold transition"
            style={{
              backgroundColor: mobileTab === "quiz" ? t.brass : "transparent",
              color: mobileTab === "quiz" ? "#14100a" : "#dce3e8",
            }}
          >
            퀴즈 응답
          </button>
        </div>
      </div>

      {/* Main 2-Column Split Workbench */}
      <main className="relative z-10 mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 gap-4 p-4 lg:min-h-0 lg:grid-cols-12">
        {/* Left Panel (~54% -> 7/12 cols): Live Domain State Visualizer */}
        <section
          className={`flex flex-col rounded-xl border p-4 shadow-2xl backdrop-blur-md lg:col-span-7 lg:min-h-0 lg:overflow-y-auto ${
            mobileTab === "visualizer" ? "flex" : "hidden lg:flex"
          }`}
          style={{
            backgroundColor: t.panelBg,
            borderColor: t.borderGold,
            boxShadow:
              "0 20px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(242, 207, 132, 0.14)",
          }}
        >
          <div
            className="mb-3 flex items-center justify-between border-b pb-2.5"
            style={{ borderColor: "rgba(212, 166, 87, 0.28)" }}
          >
            <h2
              className="font-serif text-sm font-bold tracking-wider uppercase"
              style={{ color: t.brassBright }}
            >
              {leftTitle}
            </h2>
            {onResetMission ? (
              <button
                type="button"
                onClick={onResetMission}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] text-[#b8c7d4] transition hover:border-white/35 hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>초기화</span>
              </button>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col gap-3">{leftVisualizer}</div>
        </section>

        {/* Right Panel (~46% -> 5/12 cols): Reactive Quiz & Command Panel */}
        <section
          className={`flex flex-col rounded-xl border p-4 shadow-2xl backdrop-blur-md lg:col-span-5 lg:min-h-0 lg:overflow-y-auto ${
            mobileTab === "quiz" ? "flex" : "hidden lg:flex"
          }`}
          style={{
            backgroundColor: t.panelBg,
            borderColor: t.borderGold,
            boxShadow:
              "0 20px 50px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(242, 207, 132, 0.14)",
          }}
        >
          <div
            className="mb-3 flex items-center justify-between border-b pb-2.5"
            style={{ borderColor: "rgba(212, 166, 87, 0.28)" }}
          >
            <h2
              className="font-serif text-sm font-bold tracking-wider uppercase"
              style={{ color: t.brassBright }}
            >
              {rightTitle}
            </h2>
            {isMissionCleared ? (
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  borderColor: "rgba(132, 236, 224, 0.65)",
                  backgroundColor: "rgba(72, 176, 162, 0.2)",
                  color: t.patinaBright,
                }}
              >
                <Sparkles className="h-3 w-3" />
                <span>미션 완료</span>
              </span>
            ) : null}
          </div>

          {/* Mentor Briefing Card */}
          <div
            className="mb-3 flex items-start gap-3 rounded-lg border p-3"
            style={{
              backgroundColor: t.slotBg,
              borderColor: "rgba(212, 166, 87, 0.3)",
            }}
          >
            <div
              className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2"
              style={{
                borderColor: t.brass,
                background:
                  "radial-gradient(circle at 50% 35%, #23384a 0%, #0d161f 100%)",
              }}
            >
              <img
                src={mentorPortraitSrc}
                alt={mentorName}
                className="h-full w-full object-cover object-top"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-xs font-bold"
                  style={{ color: t.brassBright }}
                >
                  {mentorName}
                </span>
                <span className="text-[11px] text-[#9db0be]">{mentorRole}</span>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-[#f3f1ea]">
                {missionPrompt}
              </p>
            </div>
          </div>

          {/* Hybrid Input Mode Toggle: Block Builder <-> Terminal Input */}
          <div
            className="mb-3 grid grid-cols-2 overflow-hidden rounded-lg border p-0.5"
            style={{
              borderColor: t.borderGold,
              backgroundColor: t.slotBg,
            }}
          >
            <button
              type="button"
              onClick={() => setInputMode("blocks")}
              className="inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-bold transition"
              style={{
                backgroundColor:
                  inputMode === "blocks" ? t.brass : "transparent",
                color: inputMode === "blocks" ? "#151008" : "#dce3e8",
              }}
            >
              <Blocks className="h-3.5 w-3.5" />
              <span>블록 조립 (Block Builder)</span>
            </button>
            <button
              type="button"
              onClick={() => setInputMode("terminal")}
              className="inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-bold transition"
              style={{
                backgroundColor:
                  inputMode === "terminal" ? t.brass : "transparent",
                color: inputMode === "terminal" ? "#151008" : "#dce3e8",
              }}
            >
              <Terminal className="h-3.5 w-3.5" />
              <span>터미널 입력 (Terminal)</span>
            </button>
          </div>

          {/* Input Area */}
          {inputMode === "blocks" ? (
            <div className="flex flex-col gap-2.5">
              {/* Assembled Command Slot */}
              <div
                className="min-h-[54px] rounded-lg border p-2.5"
                style={{
                  backgroundColor: t.slotBg,
                  borderColor:
                    blockBuilder.selectedBlocks.length > 0
                      ? t.borderGoldStrong
                      : "rgba(212, 166, 87, 0.3)",
                }}
              >
                <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#9db0be]">
                  <span>조립된 명령어 (클릭 시 제거)</span>
                  {blockBuilder.selectedBlocks.length > 0 ? (
                    <button
                      type="button"
                      onClick={blockBuilder.onClearBlocks}
                      className="text-[11px] text-[#d4a657] hover:underline"
                    >
                      전체 지우기
                    </button>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {blockBuilder.selectedBlocks.length === 0 ? (
                    <span className="font-mono text-xs text-[#738899]">
                      아래 명령 블록을 순서대로 클릭해 조립해 보세요...
                    </span>
                  ) : (
                    blockBuilder.selectedBlocks.map((tok, i) => (
                      <button
                        key={`${tok}-${i}`}
                        type="button"
                        onClick={() => blockBuilder.onRemoveBlockAt(i)}
                        className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-xs font-semibold transition hover:brightness-110"
                        style={{
                          borderColor: t.borderGoldStrong,
                          backgroundColor: "rgba(212, 166, 87, 0.18)",
                          color: "#fff5dc",
                        }}
                      >
                        <span>{tok}</span>
                        <X className="h-3 w-3 opacity-70" />
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Available Candidate Command Blocks */}
              <div
                className="rounded-lg border p-2.5"
                style={{
                  backgroundColor: "rgba(10, 17, 24, 0.62)",
                  borderColor: "rgba(212, 166, 87, 0.22)",
                }}
              >
                <div className="mb-1.5 text-[11px] text-[#9db0be]">
                  사용 가능한 명령 블록 (탭하여 추가)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {blockBuilder.availableBlocks.map((tok, i) => (
                    <button
                      key={`${tok}-${i}`}
                      type="button"
                      onClick={() => blockBuilder.onAddBlock(tok)}
                      className="rounded-md border px-2.5 py-1.5 font-mono text-xs font-medium text-[#e4ebf0] transition hover:border-[#f2cf84] hover:bg-[#d4a657]/15"
                      style={{
                        borderColor: "rgba(212, 166, 87, 0.34)",
                        backgroundColor: "rgba(20, 32, 44, 0.9)",
                      }}
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <div
                className="flex items-center gap-2 rounded-lg border px-3 py-2.5 font-mono text-sm"
                style={{
                  backgroundColor: t.slotBg,
                  borderColor: t.borderGoldStrong,
                }}
              >
                <span style={{ color: t.patinaBright }}>$</span>
                <input
                  type="text"
                  value={blockBuilder.terminalValue}
                  onChange={(e) =>
                    blockBuilder.onTerminalChange(e.target.value)
                  }
                  placeholder={
                    blockBuilder.placeholder || "예: git restore --staged ice-log.md"
                  }
                  className="w-full bg-transparent text-[#f3f1ea] placeholder-[#6f8496] focus:outline-none"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
              <div className="text-[11px] text-[#9db0be]">
                Enter 키 또는 아래 [명령 실행] 버튼으로 가상 저장소에 즉시 반영합니다.
              </div>
            </form>
          )}

          {/* Action Buttons: Run Command & 1-Click Undo */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={!effectiveCommand}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                background: `linear-gradient(180deg, ${t.brassBright} 0%, ${t.brass} 100%)`,
                color: "#161008",
                boxShadow: "0 4px 16px rgba(212, 166, 87, 0.28)",
              }}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>명령 실행</span>
            </button>

            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs font-semibold transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                borderColor: canUndo
                  ? t.borderGoldStrong
                  : "rgba(212, 166, 87, 0.25)",
                backgroundColor: "rgba(18, 29, 39, 0.85)",
                color: "#f3f1ea",
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Undo 되돌리기</span>
            </button>

            {isMissionCleared && hasNextMission && onNextMission ? (
              <button
                type="button"
                onClick={() => {
                  setActiveHintLevel(null);
                  onNextMission();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border px-3.5 py-2.5 text-xs font-bold transition hover:brightness-110"
                style={{
                  borderColor: "rgba(132, 236, 224, 0.7)",
                  backgroundColor: "rgba(72, 176, 162, 0.25)",
                  color: t.patinaBright,
                }}
              >
                <span>다음 미션</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Feedback / Safe Mistake Simulation Banner */}
          {feedback && feedback.tone !== "idle" ? (
            <div
              className="mt-3 rounded-lg border p-3 text-xs"
              style={{
                borderColor:
                  feedback.tone === "success"
                    ? "rgba(132, 236, 224, 0.55)"
                    : feedback.tone === "danger"
                      ? "rgba(217, 107, 89, 0.72)"
                      : "rgba(242, 207, 132, 0.55)",
                backgroundColor:
                  feedback.tone === "success"
                    ? "rgba(30, 89, 84, 0.34)"
                    : feedback.tone === "danger"
                      ? "rgba(110, 34, 26, 0.42)"
                      : "rgba(88, 60, 22, 0.34)",
              }}
            >
              <div className="flex items-center justify-between gap-2 font-bold">
                <span className="inline-flex items-center gap-1.5">
                  {feedback.tone === "success" ? (
                    <CheckCircle2
                      className="h-4 w-4"
                      style={{ color: t.patinaBright }}
                    />
                  ) : (
                    <AlertTriangle
                      className="h-4 w-4"
                      style={{
                        color:
                          feedback.tone === "danger"
                            ? "#ff9a88"
                            : t.brassBright,
                      }}
                    />
                  )}
                  <span>{feedback.title}</span>
                </span>
                {feedback.canUndo && canUndo ? (
                  <button
                    type="button"
                    onClick={onUndo}
                    className="rounded border px-2 py-0.5 text-[11px] font-bold transition hover:brightness-110"
                    style={{
                      borderColor: t.borderGoldStrong,
                      backgroundColor: "rgba(212, 166, 87, 0.24)",
                      color: t.brassBright,
                    }}
                  >
                    방금 전 상태로 복구
                  </button>
                ) : null}
              </div>
              <p className="mt-1 leading-relaxed text-[#e6edf2]">
                {feedback.message}
              </p>
              {feedback.terminalOutput && feedback.terminalOutput.length > 0 ? (
                <pre className="mt-2 overflow-x-auto rounded bg-black/45 p-2 font-mono text-[11px] leading-relaxed text-[#cfdbe4]">
                  {feedback.terminalOutput.join("\n")}
                </pre>
              ) : null}
            </div>
          ) : null}

          {/* 3-Step Progressive Hint Ladder */}
          <div className="mt-auto pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] text-[#9db0be]">
                <HelpCircle className="h-3.5 w-3.5" />
                <span>힌트:</span>
              </span>
              {hints.map((h) => {
                const isOpen = activeHintLevel === h.level;
                return (
                  <button
                    key={h.level}
                    type="button"
                    onClick={() =>
                      setActiveHintLevel(isOpen ? null : h.level)
                    }
                    className="rounded-full border px-2.5 py-1 text-[11px] font-semibold transition"
                    style={{
                      borderColor: isOpen
                        ? t.borderGoldStrong
                        : "rgba(212, 166, 87, 0.3)",
                      backgroundColor: isOpen
                        ? "rgba(212, 166, 87, 0.2)"
                        : "rgba(16, 26, 36, 0.7)",
                      color: isOpen ? t.brassBright : "#cbd7e0",
                    }}
                  >
                    {h.label}
                  </button>
                );
              })}
            </div>
            {activeHint ? (
              <div
                className="mt-2 rounded-lg border px-3 py-2 text-xs leading-relaxed text-[#f0e6d2]"
                style={{
                  borderColor: "rgba(212, 166, 87, 0.35)",
                  backgroundColor: "rgba(20, 31, 41, 0.85)",
                }}
              >
                {activeHint.content}
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}

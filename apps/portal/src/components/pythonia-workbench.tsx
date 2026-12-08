"use client";

import { useState, type KeyboardEvent } from "react";
import {
  CheckCircle2,
  Code2,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
} from "lucide-react";
import {
  PYTHONIA_MISSIONS,
  PYTHONIA_PLAYGROUND_STARTER,
  type PythoniaMission,
  type PythonMissionId,
} from "@/lib/nearfield-expedition";
import {
  isPyodideLoaded,
  runPythonCode,
  type PythonRunResult,
} from "@/lib/pyodide-runner";

type TabId = string;

interface PythoniaWorkbenchProps {
  missions?: readonly PythoniaMission[];
  completedMissions: readonly PythonMissionId[];
  onMissionPassed: (missionId: PythonMissionId) => void;
}

export function PythoniaWorkbench({
  missions = PYTHONIA_MISSIONS,
  completedMissions,
  onMissionPassed,
}: PythoniaWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<TabId>(missions[0]?.id ?? "playground");
  const [codeByTab, setCodeByTab] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {
      playground: PYTHONIA_PLAYGROUND_STARTER,
    };
    for (const m of missions) {
      init[m.id] = m.starterCode;
    }
    return init;
  });
  const [showHint, setShowHint] = useState(false);
  const [running, setRunning] = useState(false);
  const [runtimeReady, setRuntimeReady] = useState(() => isPyodideLoaded());
  const [runResult, setRunResult] = useState<PythonRunResult | null>(null);
  const [gradeFeedback, setGradeFeedback] = useState<{
    passed: boolean;
    feedback: string;
  } | null>(null);

  const activeMission =
    activeTab === "playground"
      ? null
      : missions.find((m) => m.id === activeTab) ?? missions[0] ?? null;
  const currentCode =
    codeByTab[activeTab] ??
    (activeTab === "playground"
      ? PYTHONIA_PLAYGROUND_STARTER
      : activeMission?.starterCode ?? "");

  function handleSelectTab(tab: TabId) {
    setActiveTab(tab);
    setShowHint(false);
    setRunResult(null);
    setGradeFeedback(null);
  }

  function handleCodeChange(nextCode: string) {
    setCodeByTab((prev) => ({ ...prev, [activeTab]: nextCode }));
  }

  function handleResetCode() {
    const starter =
      activeTab === "playground"
        ? PYTHONIA_PLAYGROUND_STARTER
        : activeMission?.starterCode ?? "";
    handleCodeChange(starter);
    setRunResult(null);
    setGradeFeedback(null);
  }

  function handleFillSolution() {
    if (!activeMission) return;
    handleCodeChange(activeMission.solutionCode);
  }

  async function handleRun() {
    if (running) return;
    setRunning(true);
    setGradeFeedback(null);
    try {
      const result = await runPythonCode(currentCode);
      setRuntimeReady(isPyodideLoaded());
      setRunResult(result);

      if (activeMission) {
        const normalized = result.stdout.trim().replace(/\r\n/g, "\n");
        const lines = normalized.split("\n").map((line) => line.trim());
        const expected = activeMission.expectedOutput.trim();
        const passed =
          result.ok &&
          (normalized === expected || lines[lines.length - 1] === expected);
        const feedback = !result.ok
          ? "실행 중 오류가 발생했습니다. 아래 오류 메시지를 확인해 보세요."
          : passed
            ? `실습 통과! 기대 출력(${expected})과 정확히 일치합니다.`
            : `출력 결과가 기대값(${expected})과 다릅니다. 현재 출력: ${normalized || "(없음)"}`;
        setGradeFeedback({ passed, feedback });
        if (passed) {
          onMissionPassed(activeMission.id);
        }
      }
    } finally {
      setRunning(false);
    }
  }

  function handleKeyDown(ev: KeyboardEvent<HTMLTextAreaElement>) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
      ev.preventDefault();
      void handleRun();
      return;
    }
    if (ev.key === "Tab") {
      ev.preventDefault();
      const target = ev.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = `${currentCode.slice(0, start)}    ${currentCode.slice(end)}`;
      handleCodeChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  }

  return (
    <div className="rounded-lg border border-[#d4a657]/35 bg-[#0b1315]/92 p-2.5 space-y-2">
      {/* Top Bar: Mission Tabs + Runtime Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          {missions.map((mission) => {
            const done = completedMissions.includes(mission.id);
            const active = activeTab === mission.id;
            return (
              <button
                key={mission.id}
                type="button"
                onClick={() => handleSelectTab(mission.id)}
                className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10.5px] font-bold transition cursor-pointer ${
                  active
                    ? "border-[#f0c97a] bg-[#d4a657]/25 text-[#fff4d4]"
                    : done
                      ? "border-[#7ee3ca]/50 bg-[#245b50]/35 text-[#7ee3ca]"
                      : "border-[#d4a657]/30 bg-white/[0.04] text-[#e6dac3] hover:border-[#f0c97a]"
                }`}
              >
                {done && <CheckCircle2 className="h-3 w-3 text-[#7ee3ca]" />}
                <span>{mission.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleSelectTab("playground")}
            className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10.5px] font-bold transition cursor-pointer ${
              activeTab === "playground"
                ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#dffaf3]"
                : "border-[#d4a657]/30 bg-white/[0.04] text-[#b8a58b] hover:border-[#7ee3ca]"
            }`}
          >
            <Code2 className="h-3 w-3" />
            <span>자유 실행</span>
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#b8a58b]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              running
                ? "bg-[#f0c97a] animate-pulse"
                : runtimeReady
                  ? "bg-[#7ee3ca]"
                  : "bg-[#d4a657]/70"
            }`}
          />
          <span>
            {running
              ? runtimeReady
                ? "Python 실행 중..."
                : "Python 3 런타임 불러오는 중..."
              : runtimeReady
                ? "Python 3 (Pyodide) 준비됨"
                : "실행 시 Python 3 자동 로드"}
          </span>
        </span>
      </div>

      {/* Mission Instruction Banner */}
      {activeMission && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#d4a657]/25 bg-white/[0.03] px-2.5 py-1.5 text-[11.5px]">
          <div className="min-w-0 flex-1 text-[#e6dac3]">
            <strong className="text-[#f0c97a] mr-1.5">{activeMission.title}:</strong>
            <span>{activeMission.instruction}</span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#d4a657]/35 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-[#f0c97a] hover:border-[#f0c97a] cursor-pointer"
            >
              <Lightbulb className="h-3 w-3" />
              <span>{showHint ? "힌트 숨기기" : "힌트"}</span>
            </button>
            <button
              type="button"
              onClick={handleFillSolution}
              className="rounded border border-[#48a894]/40 bg-[#153932]/50 px-2 py-0.5 text-[10.5px] text-[#7ee3ca] hover:border-[#7ee3ca] cursor-pointer"
            >
              예시 채우기
            </button>
          </div>
        </div>
      )}

      {showHint && activeMission && (
        <div className="rounded border border-[#f0c97a]/35 bg-[#2a1d11]/70 px-2.5 py-1 font-mono text-[11px] text-[#ffe9b8]">
          힌트: {activeMission.hint}
        </div>
      )}

      {/* Editor + Output Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        <div className="flex flex-col gap-1.5">
          <textarea
            value={currentCode}
            onChange={(ev) => handleCodeChange(ev.target.value)}
            onKeyDown={handleKeyDown}
            rows={5}
            spellCheck={false}
            aria-label="Python 코드 편집기"
            className="w-full resize-none rounded-lg border border-[#d4a657]/35 bg-black/55 px-2.5 py-2 font-mono text-xs leading-relaxed text-[#f5efe3] focus:border-[#7ee3ca] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleResetCode}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/30 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#b8a58b] hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>초기화</span>
            </button>
            <button
              type="button"
              onClick={() => void handleRun()}
              disabled={running}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/70 bg-gradient-to-b from-[#327e6f] to-[#22584d] px-3 py-1 text-xs font-bold text-[#fffaf0] hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {running ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              <span>{running ? "실행 중..." : "Python 실행 (⌘↵)"}</span>
            </button>
          </div>
        </div>

        {/* Output Terminal */}
        <div className="flex flex-col rounded-lg border border-[#48a894]/35 bg-black/60 p-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#d4a657]/20 pb-1 text-[10.5px]">
            <span className="inline-flex items-center gap-1 font-mono text-[#7ee3ca]">
              <Terminal className="h-3 w-3" />
              <span>실행 결과 (stdout)</span>
            </span>
            {runResult && (
              <span className="font-mono text-[10px] text-[#b8a58b] tabular-nums">
                {runResult.durationMs} ms
              </span>
            )}
          </div>

          <pre className="portal-slg-scroll mt-1.5 flex-1 min-h-[82px] max-h-[120px] overflow-y-auto whitespace-pre-wrap break-words font-mono text-[11.5px] leading-relaxed text-[#c9e8df]">
            {runResult === null ? (
              <span className="text-[#8e7f6b]">
                {activeMission
                  ? `기대 출력: ${activeMission.expectedOutput}\n[Python 실행] 버튼을 눌러 코드를 실행해 보세요.`
                  : "Python 3 코드를 작성하고 [Python 실행] 버튼을 눌러 보세요."}
              </span>
            ) : (
              <>
                {runResult.stdout || (!runResult.error && !runResult.stderr ? "(출력 없음)" : "")}
                {runResult.stderr && (
                  <span className="block text-[#f0c97a] mt-1">{runResult.stderr}</span>
                )}
                {runResult.error && (
                  <span className="block text-[#ffb4a8] mt-1">{runResult.error}</span>
                )}
              </>
            )}
          </pre>

          {gradeFeedback && (
            <div
              className={`mt-1.5 rounded border px-2 py-1 text-[11px] font-semibold ${
                gradeFeedback.passed
                  ? "border-[#7ee3ca]/60 bg-[#153932]/75 text-[#7ee3ca]"
                  : "border-[#d96b59]/60 bg-[#5c1e16]/55 text-[#ffb4a8]"
              }`}
            >
              {gradeFeedback.feedback}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

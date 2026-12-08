"use client";

import { useState, type KeyboardEvent } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Lightbulb,
  Play,
  RotateCcw,
  Table2,
} from "lucide-react";
import {
  evaluateTabulaMission,
  runTabulaSql,
  TABULA_PLAYGROUND_STARTER,
  TABULA_SQL_MISSIONS,
  TABULA_TABLE_SCHEMAS,
  type TabulaMissionId,
  type TabulaSqlMission,
  type TabulaSqlResult,
} from "@/lib/tabula-sql";

type TabId = TabulaMissionId | "playground";

interface TabulaWorkbenchProps {
  missions?: readonly TabulaSqlMission[];
  completedMissions: readonly TabulaMissionId[];
  onMissionPassed: (missionId: TabulaMissionId) => void;
}

export function TabulaWorkbench({
  missions = TABULA_SQL_MISSIONS,
  completedMissions,
  onMissionPassed,
}: TabulaWorkbenchProps) {
  const [activeTab, setActiveTab] = useState<TabId>(missions[0]?.id ?? "playground");
  const [sqlByTab, setSqlByTab] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {
      playground: TABULA_PLAYGROUND_STARTER,
    };
    for (const m of missions) {
      init[m.id] = m.starterSql;
    }
    return init;
  });
  const [showSchema, setShowSchema] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [runResult, setRunResult] = useState<TabulaSqlResult | null>(null);
  const [gradeFeedback, setGradeFeedback] = useState<{
    passed: boolean;
    feedback: string;
  } | null>(null);

  const activeMission =
    activeTab === "playground"
      ? null
      : missions.find((m) => m.id === activeTab) ?? missions[0] ?? null;
  const currentSql =
    sqlByTab[activeTab] ??
    (activeTab === "playground"
      ? TABULA_PLAYGROUND_STARTER
      : activeMission?.starterSql ?? "");

  function handleSelectTab(tab: TabId) {
    setActiveTab(tab);
    setShowHint(false);
    setRunResult(null);
    setGradeFeedback(null);
  }

  function handleSqlChange(nextSql: string) {
    setSqlByTab((prev) => ({ ...prev, [activeTab]: nextSql }));
  }

  function handleResetSql() {
    const starter =
      activeTab === "playground"
        ? TABULA_PLAYGROUND_STARTER
        : activeMission?.starterSql ?? "";
    handleSqlChange(starter);
    setRunResult(null);
    setGradeFeedback(null);
  }

  function handleFillSolution() {
    if (!activeMission) return;
    handleSqlChange(activeMission.solutionSql);
  }

  function handleRun() {
    const result = runTabulaSql(currentSql);
    setRunResult(result);

    if (activeMission) {
      const graded = evaluateTabulaMission(activeMission.id, result);
      setGradeFeedback(graded);
      if (graded.passed) {
        onMissionPassed(activeMission.id);
      }
    } else {
      setGradeFeedback(null);
    }
  }

  function handleKeyDown(ev: KeyboardEvent<HTMLTextAreaElement>) {
    if ((ev.metaKey || ev.ctrlKey) && ev.key === "Enter") {
      ev.preventDefault();
      handleRun();
    }
  }

  return (
    <div className="rounded-lg border border-[#d4a657]/40 bg-[#1a130d]/95 p-2.5 space-y-2">
      {/* Mentor Header: Selecta */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[#d4a657]/30 bg-[#231911]/85 px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="inline-flex items-center gap-1 rounded border border-[#f0c97a]/50 bg-[#9a6b2f]/30 px-2 py-0.5 font-display text-xs font-bold text-[#f0c97a]">
            <BookOpen className="h-3 w-3" />
            <span>셀렉타</span>
          </span>
          <span className="text-[11px] font-semibold text-[#b8a58b]">
            SQL 서고 설계관
          </span>
          <span className="text-[11px] italic text-[#e6dac3]">
            &ldquo;원하는 기록을 정확히 물으면, 서고는 언제나 답을 내어 줍니다.&rdquo;
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowSchema((v) => !v)}
          className="inline-flex items-center gap-1 rounded border border-[#d4a657]/40 bg-[#15100c]/85 px-2 py-0.5 font-mono text-[10.5px] font-bold text-[#f0c97a] hover:border-[#f0c97a] cursor-pointer shrink-0"
        >
          <Table2 className="h-3 w-3 text-[#7ee3ca]" />
          <span>서고 테이블 구조</span>
          {showSchema ? (
            <ChevronUp className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </button>
      </div>

      {/* Collapsible Table Schema Preview */}
      {showSchema && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 rounded border border-[#d4a657]/25 bg-[#120d09]/90 p-2">
          {TABULA_TABLE_SCHEMAS.map((schema) => (
            <div
              key={schema.name}
              className="rounded border border-[#d4a657]/20 bg-[#1a130d]/85 p-2 space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 font-mono font-bold text-[#f0c97a]">
                  <Database className="h-3 w-3 text-[#7ee3ca]" />
                  <span>{schema.name}</span>
                </span>
                <span className="text-[10px] text-[#b8a58b]">{schema.description}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {schema.columns.map((col) => (
                  <span
                    key={col.name}
                    title={col.note}
                    className="rounded border border-[#d4a657]/25 bg-black/40 px-1.5 py-0.5 font-mono text-[10px] text-[#e6dac3]"
                  >
                    <strong className="text-[#7ee3ca]">{col.name}</strong>{" "}
                    <span className="text-[#9e8b74]">{col.type}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top Bar: Mission Tabs + Offline Engine Badge */}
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
            <Database className="h-3 w-3" />
            <span>자유 SQL</span>
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#b8a58b]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7ee3ca]" />
          <span>타불라 내장 SQL 엔진 준비됨</span>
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
              정답 채우기
            </button>
          </div>
        </div>
      )}

      {showHint && activeMission && (
        <div className="rounded border border-[#f0c97a]/35 bg-[#2a1d11]/80 px-2.5 py-1 font-mono text-[11px] text-[#ffe9b8]">
          힌트: {activeMission.hint}
        </div>
      )}

      {/* Editor + Result Table Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        <div className="flex flex-col gap-1.5">
          <textarea
            value={currentSql}
            onChange={(ev) => handleSqlChange(ev.target.value)}
            onKeyDown={handleKeyDown}
            rows={5}
            spellCheck={false}
            aria-label="SQL 쿼리 편집기"
            className="w-full resize-none rounded-lg border border-[#d4a657]/35 bg-[#120d09]/95 px-2.5 py-2 font-mono text-xs leading-relaxed text-[#f5efe3] focus:border-[#7ee3ca] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleResetSql}
              className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/30 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#b8a58b] hover:border-[#f0c97a] hover:text-[#f5efe3] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>초기화</span>
            </button>
            <button
              type="button"
              onClick={handleRun}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/70 bg-gradient-to-b from-[#327e6f] to-[#22584d] px-3 py-1 text-xs font-bold text-[#fffaf0] hover:brightness-110 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              <span>SQL 실행 (⌘↵)</span>
            </button>
          </div>
        </div>

        {/* Result Table Panel */}
        <div className="flex flex-col rounded-lg border border-[#48a894]/35 bg-[#120d09]/95 p-2">
          <div className="flex items-center justify-between gap-2 border-b border-[#d4a657]/20 pb-1 text-[10.5px]">
            <span className="inline-flex items-center gap-1 font-mono text-[#7ee3ca]">
              <Table2 className="h-3 w-3" />
              <span>조회 결과</span>
            </span>
            {runResult?.ok && (
              <span className="font-mono text-[10px] text-[#b8a58b] tabular-nums">
                {runResult.rows.length}행 반환
              </span>
            )}
          </div>

          <div className="portal-slg-scroll mt-1.5 flex-1 min-h-[82px] max-h-[132px] overflow-auto">
            {runResult === null ? (
              <p className="font-mono text-[11px] leading-relaxed text-[#8e7f6b]">
                [SQL 실행] 버튼을 눌러 서고 테이블(explorers, realms)을 조회해 보세요.
              </p>
            ) : !runResult.ok ? (
              <p className="font-mono text-[11px] leading-relaxed text-[#ffb4a8]">
                {runResult.error}
              </p>
            ) : runResult.rows.length === 0 ? (
              <p className="font-mono text-[11px] leading-relaxed text-[#b8a58b]">
                조건에 일치하는 행이 없습니다. (0행)
              </p>
            ) : (
              <table className="w-full border-collapse text-left font-mono text-[11px]">
                <thead>
                  <tr className="border-b border-[#d4a657]/30 bg-[#231911]/90 text-[#f0c97a]">
                    {runResult.columns.map((col) => (
                      <th key={col} className="px-2 py-1 font-bold whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {runResult.rows.map((row, rowIdx) => (
                    <tr
                      key={rowIdx}
                      className="border-b border-[#d4a657]/12 odd:bg-white/[0.02] text-[#e6dac3]"
                    >
                      {runResult.columns.map((col) => (
                        <td key={col} className="px-2 py-1 whitespace-nowrap tabular-nums">
                          {String(row[col] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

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

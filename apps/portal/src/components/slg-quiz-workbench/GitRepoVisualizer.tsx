"use client";

import { ArrowRight, FileCode2, GitBranch, AlertTriangle } from "lucide-react";

export interface GitFlowFile {
  name: string;
  zone: "working" | "staging" | "local" | "remote";
  status?: "normal" | "moved" | "lost" | "staged" | "committed";
}

export interface GitDagNode {
  id: string;
  hash: string;
  label: string;
  lane: 0 | 1; // 0: main, 1: feature
  branchTag?: string;
  isHead?: boolean;
  isGoalGhost?: boolean;
  parents: string[];
}

export interface GitRepoVisualizerProps {
  files: GitFlowFile[];
  lastActionLabel?: string;
  lastActionDirection?: "unstage" | "stage" | "commit" | "danger" | null;
  dagNodes: GitDagNode[];
  headBranch: string;
  goalLabel: string;
  goalCleared: boolean;
}

const ZONES: ReadonlyArray<{
  key: GitFlowFile["zone"];
  title: string;
  sub: string;
}> = [
  { key: "working", title: "Working Tree", sub: "작업 디렉터리" },
  { key: "staging", title: "Staging Area", sub: "스테이징" },
  { key: "local", title: "Local Repo", sub: "로컬 저장소" },
  { key: "remote", title: "Remote", sub: "원격 저장소" },
];

export function GitRepoVisualizer({
  files,
  lastActionLabel,
  lastActionDirection,
  dagNodes,
  headBranch,
  goalLabel,
  goalCleared,
}: GitRepoVisualizerProps) {
  // Compute SVG coordinates for DAG nodes
  const positioned = dagNodes.map((node, idx) => {
    const x = 64 + idx * 96;
    const y = node.lane === 0 ? 54 : 112;
    return { ...node, x, y };
  });
  const byId = new Map(positioned.map((n) => [n.id, n]));
  const svgWidth = Math.max(460, 120 + positioned.length * 96);

  return (
    <div className="flex flex-1 flex-col gap-3">
      {/* 1. 4-Zone Git State Flow Diagram */}
      <div
        className="rounded-lg border p-3"
        style={{
          backgroundColor: "rgba(9, 16, 23, 0.78)",
          borderColor: "rgba(212, 166, 87, 0.28)",
        }}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#f2cf84]">
            GIT FLOW · 4영역 실시간 상태
          </span>
          {lastActionLabel ? (
            <span
              className="rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold"
              style={{
                borderColor:
                  lastActionDirection === "danger"
                    ? "rgba(217, 107, 89, 0.75)"
                    : "rgba(132, 236, 224, 0.65)",
                backgroundColor:
                  lastActionDirection === "danger"
                    ? "rgba(130, 38, 28, 0.45)"
                    : "rgba(30, 89, 84, 0.35)",
                color:
                  lastActionDirection === "danger" ? "#ffa596" : "#84ece0",
              }}
            >
              {lastActionLabel}
            </span>
          ) : (
            <span className="font-mono text-[11px] text-[#8ea4b5]">
              명령 실행 시 파일 이동이 즉시 반영됩니다
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ZONES.map((zone, idx) => {
            const zoneFiles = files.filter((f) => f.zone === zone.key);
            return (
              <div
                key={zone.key}
                className="relative flex min-h-[124px] flex-col rounded-lg border p-2"
                style={{
                  backgroundColor: "rgba(16, 27, 38, 0.84)",
                  borderColor: "rgba(212, 166, 87, 0.24)",
                }}
              >
                <div className="mb-2 border-b border-white/10 pb-1">
                  <div className="text-[11px] font-bold text-[#f3f1ea]">
                    {zone.title}
                  </div>
                  <div className="text-[10px] text-[#8ea4b5]">{zone.sub}</div>
                </div>

                <div className="flex flex-1 flex-col gap-1.5">
                  {zoneFiles.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded border border-dashed border-white/10 text-[10px] text-[#647b8c]">
                      비어 있음
                    </div>
                  ) : (
                    zoneFiles.map((f) => {
                      const isLost = f.status === "lost";
                      const isMoved =
                        f.status === "moved" ||
                        f.status === "staged" ||
                        f.status === "committed";
                      return (
                        <div
                          key={`${zone.key}-${f.name}`}
                          className="flex items-center justify-between gap-1 rounded-md border px-2 py-1.5 font-mono text-[11px] font-semibold transition-all duration-300"
                          style={{
                            backgroundColor: isLost
                              ? "rgba(135, 39, 30, 0.45)"
                              : isMoved
                                ? "rgba(243, 241, 234, 0.96)"
                                : "rgba(235, 229, 214, 0.9)",
                            borderColor: isLost
                              ? "#ef7b68"
                              : isMoved
                                ? "#48b0a2"
                                : "#b38a4c",
                            color: isLost ? "#ffd0c7" : "#1c150e",
                            boxShadow: isMoved
                              ? "0 0 12px rgba(72, 176, 162, 0.45)"
                              : isLost
                                ? "0 0 12px rgba(217, 107, 89, 0.45)"
                                : "none",
                          }}
                        >
                          <span className="flex min-w-0 items-center gap-1 truncate">
                            {isLost ? (
                              <AlertTriangle className="h-3 w-3 shrink-0 text-[#ff9380]" />
                            ) : (
                              <FileCode2 className="h-3 w-3 shrink-0 opacity-75" />
                            )}
                            <span className="truncate">{f.name}</span>
                          </span>
                          {isLost ? (
                            <span className="shrink-0 rounded bg-black/40 px-1 text-[9px] text-[#ffb1a3]">
                              LOST
                            </span>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>

                {idx < ZONES.length - 1 ? (
                  <ArrowRight className="pointer-events-none absolute -right-2.5 top-1/2 z-10 hidden h-3.5 w-3.5 -translate-y-1/2 text-[#d4a657]/60 sm:block" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Commit History DAG Graph with HEAD & Goal Target Ghost */}
      <div
        className="flex flex-1 flex-col rounded-lg border p-3"
        style={{
          backgroundColor: "rgba(9, 16, 23, 0.78)",
          borderColor: "rgba(212, 166, 87, 0.28)",
        }}
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#f2cf84]">
            <GitBranch className="h-3.5 w-3.5" />
            <span>COMMIT HISTORY · DAG</span>
          </span>
          <div className="flex items-center gap-2 font-mono text-[11px]">
            <span className="rounded border border-[#d4a657]/50 bg-[#d4a657]/15 px-2 py-0.5 text-[#f2cf84]">
              HEAD → {headBranch}
            </span>
            <span
              className="rounded border px-2 py-0.5"
              style={{
                borderColor: goalCleared
                  ? "rgba(132, 236, 224, 0.7)"
                  : "rgba(132, 236, 224, 0.35)",
                backgroundColor: goalCleared
                  ? "rgba(72, 176, 162, 0.25)"
                  : "rgba(72, 176, 162, 0.08)",
                color: "#84ece0",
              }}
            >
              {goalCleared ? "✓ 목표 달성" : `목표: ${goalLabel}`}
            </span>
          </div>
        </div>

        <div className="flex flex-1 items-center overflow-x-auto rounded-md border border-white/5 bg-[#0a131b]/80 p-2">
          <svg
            viewBox={`0 0 ${svgWidth} 152`}
            className="h-[152px] w-full min-w-[440px]"
            role="img"
            aria-label="Git 커밋 그래프"
          >
            {/* Lane labels */}
            <text
              x="10"
              y="58"
              fill="#9db0be"
              fontSize="11"
              fontFamily="ui-monospace, monospace"
            >
              main
            </text>
            <text
              x="10"
              y="116"
              fill="#72b8b0"
              fontSize="11"
              fontFamily="ui-monospace, monospace"
            >
              feature
            </text>

            {/* Edges */}
            {positioned.map((node) =>
              node.parents.map((pid) => {
                const parent = byId.get(pid);
                if (!parent) return null;
                const midX = (parent.x + node.x) / 2;
                const d =
                  parent.y === node.y
                    ? `M ${parent.x} ${parent.y} L ${node.x} ${node.y}`
                    : `M ${parent.x} ${parent.y} C ${midX} ${parent.y}, ${midX} ${node.y}, ${node.x} ${node.y}`;
                return (
                  <path
                    key={`${pid}->${node.id}`}
                    d={d}
                    fill="none"
                    stroke={
                      node.isGoalGhost
                        ? "#84ece0"
                        : node.lane === 1
                          ? "#48b0a2"
                          : "#d4a657"
                    }
                    strokeWidth={node.isGoalGhost ? 2 : 2.5}
                    strokeDasharray={node.isGoalGhost ? "5 4" : undefined}
                    opacity={node.isGoalGhost ? 0.78 : 0.92}
                  />
                );
              })
            )}

            {/* Nodes */}
            {positioned.map((node) => (
              <g key={node.id}>
                {node.isHead ? (
                  <g>
                    <rect
                      x={node.x - 24}
                      y={node.y - 36}
                      width="48"
                      height="18"
                      rx="4"
                      fill="#d4a657"
                    />
                    <text
                      x={node.x}
                      y={node.y - 24}
                      textAnchor="middle"
                      fill="#151008"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="ui-monospace, monospace"
                    >
                      HEAD
                    </text>
                    <line
                      x1={node.x}
                      y1={node.y - 18}
                      x2={node.x}
                      y2={node.y - 11}
                      stroke="#f2cf84"
                      strokeWidth="1.5"
                    />
                  </g>
                ) : null}

                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.isHead ? 10 : 8.5}
                  fill={
                    node.isGoalGhost
                      ? "rgba(72, 176, 162, 0.14)"
                      : node.lane === 1
                        ? "#235c56"
                        : "#1f3242"
                  }
                  stroke={
                    node.isGoalGhost
                      ? "#84ece0"
                      : node.isHead
                        ? "#f2cf84"
                        : node.lane === 1
                          ? "#48b0a2"
                          : "#d4a657"
                  }
                  strokeWidth={node.isHead ? 2.8 : 2}
                  strokeDasharray={node.isGoalGhost ? "4 3" : undefined}
                />

                <text
                  x={node.x}
                  y={node.y + 23}
                  textAnchor="middle"
                  fill={node.isGoalGhost ? "#84ece0" : "#dce3e8"}
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {node.isGoalGhost ? "Goal Target" : node.hash}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { SlgQuizWorkbench } from "./SlgQuizWorkbench";
import {
  GitRepoVisualizer,
  type GitDagNode,
  type GitFlowFile,
} from "./GitRepoVisualizer";
import type {
  SlgFeedbackState,
  SlgMetricItem,
  SlgProgressiveHint,
} from "./types";

interface MissionSnapshot {
  files: GitFlowFile[];
  dagNodes: GitDagNode[];
  headBranch: string;
  lastActionLabel?: string;
  lastActionDirection?: "unstage" | "stage" | "commit" | "danger" | null;
  cleared: boolean;
}

interface ArcticGitMission {
  id: string;
  shortLabel: string;
  prompt: string;
  goalLabel: string;
  availableBlocks: string[];
  placeholder: string;
  hints: SlgProgressiveHint[];
  initialState: MissionSnapshot;
  evaluate: (
    rawCmd: string,
    prev: MissionSnapshot
  ) => {
    next: MissionSnapshot;
    feedback: SlgFeedbackState;
    metricDelta?: Partial<Record<"history" | "safety" | "branching" | "collab", number>>;
  };
}

const ARCTIC_MISSIONS: ArcticGitMission[] = [
  {
    id: "m1-unstage",
    shortLabel: "안전 언스테이징",
    prompt:
      "로컬 수정 내용은 보존한 채, 스테이징 영역에 실수로 올라간 'ice-log.md'만 작업 디렉터리로 안전하게 내려 보세요.",
    goalLabel: "ice-log.md 언스테이징",
    availableBlocks: [
      "git",
      "restore",
      "--staged",
      "ice-log.md",
      "reset",
      "--hard",
      "status",
      "add",
    ],
    placeholder: "git restore --staged ice-log.md",
    hints: [
      {
        level: 1,
        label: "1단계 · 개념",
        content:
          "작업 디렉터리의 수정 본문은 유지하고 스테이징 영역(Index)에서만 내릴 때는 reset --hard 대신 restore --staged를 사용합니다.",
      },
      {
        level: 2,
        label: "2단계 · 명령 틀",
        content: "명령 구조: git restore --staged <파일명>",
      },
      {
        level: 3,
        label: "3단계 · 목표 Diff",
        content:
          "Staging Area의 ice-log.md가 Working Tree로 이동하고 로컬 파일이 유실되지 않으면 통과합니다.",
      },
    ],
    initialState: {
      files: [
        { name: "coords.json", zone: "working", status: "normal" },
        { name: "ice-log.md", zone: "staging", status: "staged" },
      ],
      dagNodes: [
        { id: "c1", hash: "7a3f10c", label: "init", lane: 0, parents: [] },
        {
          id: "c2",
          hash: "b42e89a",
          label: "coords",
          lane: 0,
          isHead: true,
          parents: ["c1"],
        },
        {
          id: "g1",
          hash: "goal",
          label: "unstaged",
          lane: 0,
          isGoalGhost: true,
          parents: ["c2"],
        },
      ],
      headBranch: "main",
      cleared: false,
    },
    evaluate: (raw, prev) => {
      const cmd = raw.replace(/\s+/g, " ").trim().toLowerCase();
      if (
        cmd === "git restore --staged ice-log.md" ||
        cmd === "git reset head ice-log.md" ||
        cmd === "git reset ice-log.md"
      ) {
        return {
          next: {
            ...prev,
            files: [
              { name: "coords.json", zone: "working", status: "normal" },
              { name: "ice-log.md", zone: "working", status: "moved" },
            ],
            dagNodes: prev.dagNodes.filter((n) => !n.isGoalGhost),
            lastActionLabel: "unstage · ice-log.md → Working Tree",
            lastActionDirection: "unstage",
            cleared: true,
          },
          feedback: {
            tone: "success",
            title: "안전하게 언스테이징했습니다!",
            message:
              "ice-log.md의 로컬 수정 내용은 그대로 지키면서 스테이징 영역에서만 깔끔하게 내렸습니다.",
            terminalOutput: [
              "$ " + raw,
              "Unstaged changes after restore:",
              "M\tice-log.md",
            ],
          },
          metricDelta: { safety: 10, history: 5 },
        };
      }

      if (cmd.includes("reset --hard")) {
        return {
          next: {
            ...prev,
            files: [
              { name: "coords.json", zone: "working", status: "normal" },
              { name: "ice-log.md", zone: "working", status: "lost" },
            ],
            lastActionLabel: "경고 · reset --hard로 수정 내용 소실 위험",
            lastActionDirection: "danger",
            cleared: false,
          },
          feedback: {
            tone: "danger",
            title: "위험 명령 시뮬레이션: 로컬 수정 내용이 삭제됩니다!",
            message:
              "git reset --hard는 스테이지뿐 아니라 작업 디렉터리의 미커밋 수정본까지 강제로 지웁니다. [방금 전 상태로 복구]를 눌러 안전하게 다시 시도해 보세요.",
            terminalOutput: [
              "$ " + raw,
              "HEAD is now at b42e89a docs: 북극 빙하 측량 기준 좌표 기록",
              "WARNING: Uncommitted edits in ice-log.md discarded!",
            ],
            canUndo: true,
          },
          metricDelta: { safety: -8 },
        };
      }

      return {
        next: prev,
        feedback: {
          tone: "warning",
          title: "목표 상태와 일치하지 않습니다",
          message:
            "ice-log.md를 스테이징 영역에서 작업 디렉터리로 안전하게 내리는 명령을 조합해 보세요. 힌트 버튼을 참고하실 수 있습니다.",
          terminalOutput: ["$ " + raw, "(no matching state change)"],
          canUndo: false,
        },
      };
    },
  },
  {
    id: "m2-commit",
    shortLabel: "의미 단위 커밋",
    prompt:
      "스테이징에 올라간 'coords.json'을 명확한 커밋 메시지와 함께 로컬 저장소에 기록해 보세요.",
    goalLabel: "로컬 저장소 새 커밋 생성",
    availableBlocks: [
      "git",
      "commit",
      "-m",
      '"feat: update polar coords"',
      "push",
      "add",
      ".",
      "status",
    ],
    placeholder: 'git commit -m "feat: update polar coords"',
    hints: [
      {
        level: 1,
        label: "1단계 · 개념",
        content:
          "이미 스테이징 영역에 올라온 파일을 로컬 저장소 스냅샷으로 확정할 때는 git commit -m을 사용합니다.",
      },
      {
        level: 2,
        label: "2단계 · 명령 틀",
        content: '명령 구조: git commit -m "feat: update polar coords"',
      },
      {
        level: 3,
        label: "3단계 · 목표 Diff",
        content:
          "coords.json이 Local Repo로 이동하고 HEAD가 새 커밋 노드로 전진하면 완료됩니다.",
      },
    ],
    initialState: {
      files: [{ name: "coords.json", zone: "staging", status: "staged" }],
      dagNodes: [
        { id: "c1", hash: "7a3f10c", label: "init", lane: 0, parents: [] },
        {
          id: "c2",
          hash: "b42e89a",
          label: "coords",
          lane: 0,
          isHead: true,
          parents: ["c1"],
        },
        {
          id: "g2",
          hash: "goal",
          label: "new commit",
          lane: 0,
          isGoalGhost: true,
          parents: ["c2"],
        },
      ],
      headBranch: "main",
      cleared: false,
    },
    evaluate: (raw, prev) => {
      const cmd = raw.replace(/\s+/g, " ").trim();
      if (/^git\s+commit\s+-m\s+["'].+["']$/i.test(cmd)) {
        return {
          next: {
            ...prev,
            files: [
              { name: "coords.json", zone: "local", status: "committed" },
            ],
            dagNodes: [
              { id: "c1", hash: "7a3f10c", label: "init", lane: 0, parents: [] },
              {
                id: "c2",
                hash: "b42e89a",
                label: "coords",
                lane: 0,
                parents: ["c1"],
              },
              {
                id: "c3",
                hash: "e4f5g6h",
                label: "feat",
                lane: 0,
                isHead: true,
                parents: ["c2"],
              },
            ],
            lastActionLabel: "commit · Staging → Local Repo (e4f5g6h)",
            lastActionDirection: "commit",
            cleared: true,
          },
          feedback: {
            tone: "success",
            title: "새 커밋 e4f5g6h가 로컬 저장소에 기록되었습니다!",
            message:
              "HEAD가 새 스냅샷을 가리키며 의미 단위 커밋 이력이 깔끔하게 남았습니다.",
            terminalOutput: [
              "$ " + raw,
              "[main e4f5g6h] feat: update polar coords",
              " 1 file changed, 14 insertions(+)",
            ],
          },
          metricDelta: { history: 10, collab: 5 },
        };
      }
      return {
        next: prev,
        feedback: {
          tone: "warning",
          title: "커밋 메시지 옵션(-m)을 확인해 주세요",
          message:
            'git commit -m "메시지" 형식으로 스테이징된 파일을 로컬 저장소에 기록해 보세요.',
          terminalOutput: ["$ " + raw, "hint: use -m with a commit message"],
        },
      };
    },
  },
  {
    id: "m3-branch",
    shortLabel: "작업 브랜치 분기",
    prompt:
      "운영 브랜치(main)를 보호하면서 지도 기능을 개발할 수 있도록 새 브랜치 'feature/map'을 생성하고 즉시 전환해 보세요.",
    goalLabel: "feature/map 브랜치 분기",
    availableBlocks: [
      "git",
      "switch",
      "-c",
      "feature/map",
      "checkout",
      "-b",
      "branch",
      "main",
    ],
    placeholder: "git switch -c feature/map",
    hints: [
      {
        level: 1,
        label: "1단계 · 개념",
        content:
          "새 브랜치를 만들면서 동시에 HEAD를 이동할 때는 git switch -c <브랜치명> (또는 checkout -b)을 사용합니다.",
      },
      {
        level: 2,
        label: "2단계 · 명령 틀",
        content: "명령 구조: git switch -c feature/map",
      },
      {
        level: 3,
        label: "3단계 · 목표 Diff",
        content: "HEAD가 main에서 feature/map 브랜치로 전환되면 통과합니다.",
      },
    ],
    initialState: {
      files: [{ name: "map-grid.ts", zone: "local", status: "normal" }],
      dagNodes: [
        { id: "c1", hash: "7a3f10c", label: "init", lane: 0, parents: [] },
        {
          id: "c2",
          hash: "b42e89a",
          label: "main",
          lane: 0,
          isHead: true,
          parents: ["c1"],
        },
        {
          id: "g3",
          hash: "goal",
          label: "feature/map",
          lane: 1,
          isGoalGhost: true,
          parents: ["c2"],
        },
      ],
      headBranch: "main",
      cleared: false,
    },
    evaluate: (raw, prev) => {
      const cmd = raw.replace(/\s+/g, " ").trim().toLowerCase();
      if (
        cmd === "git switch -c feature/map" ||
        cmd === "git checkout -b feature/map"
      ) {
        return {
          next: {
            ...prev,
            dagNodes: [
              { id: "c1", hash: "7a3f10c", label: "init", lane: 0, parents: [] },
              {
                id: "c2",
                hash: "b42e89a",
                label: "main",
                lane: 0,
                parents: ["c1"],
              },
              {
                id: "c3",
                hash: "f91a2c0",
                label: "feature/map",
                lane: 1,
                isHead: true,
                parents: ["c2"],
              },
            ],
            headBranch: "feature/map",
            lastActionLabel: "branch · HEAD → feature/map",
            lastActionDirection: "stage",
            cleared: true,
          },
          feedback: {
            tone: "success",
            title: "feature/map 브랜치로 안전하게 분기했습니다!",
            message:
              "이제 main 브랜치를 건드리지 않고 독립된 작업선에서 지도 기능을 구현할 수 있습니다.",
            terminalOutput: [
              "$ " + raw,
              "Switched to a new branch 'feature/map'",
            ],
          },
          metricDelta: { branching: 12, safety: 5 },
        };
      }
      return {
        next: prev,
        feedback: {
          tone: "warning",
          title: "브랜치 생성과 전환이 함께 필요합니다",
          message:
            "git switch -c feature/map 또는 git checkout -b feature/map을 입력해 보세요.",
          terminalOutput: ["$ " + raw],
        },
      };
    },
  },
];

interface ArcticGitWorkbenchClientProps {
  userEmail: string;
}

export function ArcticGitWorkbenchClient({
  userEmail,
}: ArcticGitWorkbenchClientProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const mission = ARCTIC_MISSIONS[activeIndex] ?? ARCTIC_MISSIONS[0];

  const [snapshot, setSnapshot] = useState<MissionSnapshot>(
    mission.initialState
  );
  const [undoStack, setUndoStack] = useState<MissionSnapshot[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [selectedBlocks, setSelectedBlocks] = useState<string[]>([]);
  const [terminalValue, setTerminalValue] = useState("");
  const [feedback, setFeedback] = useState<SlgFeedbackState>({
    tone: "idle",
    title: "",
    message: "",
  });

  const [metricsState, setMetricsState] = useState({
    history: 75,
    safety: 60,
    branching: 80,
    collab: 65,
  });

  const switchMissionById = (id: string) => {
    const idx = ARCTIC_MISSIONS.findIndex((m) => m.id === id);
    if (idx === -1) return;
    setActiveIndex(idx);
    setSnapshot(ARCTIC_MISSIONS[idx].initialState);
    setUndoStack([]);
    setSelectedBlocks([]);
    setTerminalValue("");
    setFeedback({ tone: "idle", title: "", message: "" });
  };

  const handleRunCommand = (rawCmd: string) => {
    const result = mission.evaluate(rawCmd, snapshot);
    if (result.next !== snapshot) {
      setUndoStack((prev) => [...prev, snapshot]);
      setSnapshot(result.next);
    }
    setFeedback(result.feedback);
    if (result.metricDelta) {
      setMetricsState((prev) => ({
        history: Math.max(
          10,
          Math.min(100, prev.history + (result.metricDelta?.history ?? 0))
        ),
        safety: Math.max(
          10,
          Math.min(100, prev.safety + (result.metricDelta?.safety ?? 0))
        ),
        branching: Math.max(
          10,
          Math.min(100, prev.branching + (result.metricDelta?.branching ?? 0))
        ),
        collab: Math.max(
          10,
          Math.min(100, prev.collab + (result.metricDelta?.collab ?? 0))
        ),
      }));
    }
    if (result.next.cleared) {
      setCompletedIds((prev) =>
        prev.includes(mission.id) ? prev : [...prev, mission.id]
      );
    }
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setSnapshot(prevSnap);
    setFeedback({
      tone: "idle",
      title: "",
      message: "",
    });
  };

  const handleResetMission = () => {
    setSnapshot(mission.initialState);
    setUndoStack([]);
    setSelectedBlocks([]);
    setTerminalValue("");
    setFeedback({ tone: "idle", title: "", message: "" });
  };

  const metrics: SlgMetricItem[] = useMemo(
    () => [
      { key: "history", label: "이력", value: metricsState.history, tone: "brass" },
      { key: "safety", label: "안정성", value: metricsState.safety, tone: "patina" },
      { key: "branching", label: "분기력", value: metricsState.branching, tone: "brass" },
      { key: "collab", label: "협업", value: metricsState.collab, tone: "patina" },
    ],
    [metricsState]
  );

  const stagedCount = snapshot.files.filter((f) => f.zone === "staging").length;

  return (
    <SlgQuizWorkbench
      theme="arctic-slate"
      brandSubtitle="북극 Git 보관소"
      rankLabel={`견습 기록관 · ${userEmail.split("@")[0]}`}
      mapBgSrc="/git/assets/git-tactical-map.jpg"
      backHref="/north-pole/lessons"
      backLabel="17레슨 목록"
      missionLabel={`Mission ${activeIndex + 1}/${ARCTIC_MISSIONS.length}`}
      missionSteps={ARCTIC_MISSIONS.map((m) => ({
        id: m.id,
        label: m.shortLabel,
        completed: completedIds.includes(m.id),
      }))}
      activeMissionId={mission.id}
      onSelectMission={switchMissionById}
      metrics={metrics}
      leftTitle="LIVE GIT REPOSITORY STATE"
      mobileStatusSummary={`HEAD: ${snapshot.headBranch} · Staged: ${stagedCount}`}
      leftVisualizer={
        <GitRepoVisualizer
          files={snapshot.files}
          lastActionLabel={snapshot.lastActionLabel}
          lastActionDirection={snapshot.lastActionDirection}
          dagNodes={snapshot.dagNodes}
          headBranch={snapshot.headBranch}
          goalLabel={mission.goalLabel}
          goalCleared={snapshot.cleared}
        />
      }
      rightTitle="REACTIVE QUIZ & COMMAND PANEL"
      mentorName="브랑카"
      mentorRole="버전 기록 보관관 · 북극 Git 보관소"
      mentorPortraitSrc="/git/assets/mentor-branca.png"
      missionPrompt={mission.prompt}
      blockBuilder={{
        availableBlocks: mission.availableBlocks,
        selectedBlocks,
        onAddBlock: (tok) => setSelectedBlocks((prev) => [...prev, tok]),
        onRemoveBlockAt: (idx) =>
          setSelectedBlocks((prev) => prev.filter((_, i) => i !== idx)),
        onClearBlocks: () => setSelectedBlocks([]),
        terminalValue,
        onTerminalChange: setTerminalValue,
        placeholder: mission.placeholder,
      }}
      onRunCommand={handleRunCommand}
      onUndo={handleUndo}
      canUndo={undoStack.length > 0}
      onResetMission={handleResetMission}
      feedback={feedback}
      hints={mission.hints}
      isMissionCleared={snapshot.cleared}
      hasNextMission={activeIndex < ARCTIC_MISSIONS.length - 1}
      onNextMission={() => {
        const next = ARCTIC_MISSIONS[activeIndex + 1];
        if (next) switchMissionById(next.id);
      }}
    />
  );
}

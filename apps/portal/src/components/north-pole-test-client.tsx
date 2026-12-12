"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Compass,
  FileCode2,
  Flag,
  GitBranch,
  GitCommitHorizontal,
  GitMerge,
  GitPullRequest,
  Play,
  Plus,
  RotateCcw,
  ScrollText,
  Snowflake,
  Sparkles,
  Terminal,
  Trash2,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";

interface NorthPoleTestClientProps {
  userEmail: string;
}

interface GitCommitNode {
  id: string;
  hash: string;
  message: string;
  branch: string;
  lane: number;
  parents: string[];
  author: string;
  timestamp: string;
  files: string[];
  isMerge?: boolean;
}

interface ConsoleEntry {
  id: string;
  command: string;
  lines: string[];
  tone: "info" | "success" | "warning" | "error";
  timestamp: string;
}

interface GitRepoState {
  commits: GitCommitNode[];
  branches: Record<string, string>;
  branchLanes: Record<string, number>;
  headBranch: string;
  workingFiles: string[];
  stagedFiles: string[];
  mergedBranches: string[];
  commitSeq: number;
  fileSeq: number;
}

const INITIAL_COMMIT_HASHES = ["7a3f10c", "b42e89a"] as const;
const EXTRA_POLAR_FILES = [
  "aurora-bearing.json",
  "pack-ice-depth.csv",
  "archive-index.md",
  "glacier-drift.log",
  "compass-calibration.cfg",
] as const;

function createInitialRepoState(userEmail: string): GitRepoState {
  return {
    commits: [
      {
        id: "c1",
        hash: INITIAL_COMMIT_HASHES[0],
        message: "init: 빙하 서고 항해일지 개설",
        branch: "main",
        lane: 0,
        parents: [],
        author: "branca@compazplay.com",
        timestamp: "09:00",
        files: ["README.md", "logbook.toml"],
      },
      {
        id: "c2",
        hash: INITIAL_COMMIT_HASHES[1],
        message: "docs: 북극 빙하 측량 기준 좌표 기록",
        branch: "main",
        lane: 0,
        parents: ["c1"],
        author: userEmail,
        timestamp: "09:12",
        files: ["polar-coords.json"],
      },
    ],
    branches: {
      main: "c2",
    },
    branchLanes: {
      main: 0,
    },
    headBranch: "main",
    workingFiles: ["ice-log.md"],
    stagedFiles: [],
    mergedBranches: [],
    commitSeq: 2,
    fileSeq: 0,
  };
}

function createInitialLogs(): ConsoleEntry[] {
  return [
    {
      id: "boot-1",
      command: "north-pole-archive --init",
      lines: [
        "북극 Git 보관소(아스키아 해 · 빙하 서고) 프로토타입 시뮬레이터를 연결했습니다.",
        "작업 디렉터리에 수정된 관측 파일 'ice-log.md'가 대기 중입니다.",
        "원클릭 명령 버튼을 누르거나 아래 콘솔에 'git status'를 입력해 탐험을 시작해 보세요.",
      ],
      tone: "info",
      timestamp: "09:15",
    },
  ];
}

function formatNowTime(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function makeShortHash(seq: number, seedText: string): string {
  let acc = 0x811c9dc5 ^ (seq * 2654435761);
  for (let i = 0; i < seedText.length; i += 1) {
    acc ^= seedText.charCodeAt(i);
    acc = Math.imul(acc, 16777619);
  }
  const hex = (acc >>> 0).toString(16).padStart(7, "0");
  return hex.slice(0, 7);
}

function isAncestor(
  commits: readonly GitCommitNode[],
  candidateId: string,
  descendantId: string,
): boolean {
  const byId = new Map(commits.map((c) => [c.id, c]));
  const visited = new Set<string>();
  const stack = [descendantId];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current || visited.has(current)) continue;
    if (current === candidateId) return true;
    visited.add(current);
    const node = byId.get(current);
    if (node) {
      for (const p of node.parents) stack.push(p);
    }
  }
  return false;
}

export function NorthPoleTestClient({ userEmail }: NorthPoleTestClientProps) {
  const [repo, setRepo] = useState<GitRepoState>(() => createInitialRepoState(userEmail));
  const [logs, setLogs] = useState<ConsoleEntry[]>(() => createInitialLogs());
  const [selectedCommitId, setSelectedCommitId] = useState<string>("c2");
  const [commandInput, setCommandInput] = useState<string>("");
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const logEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedCommit = useMemo(() => {
    return (
      repo.commits.find((c) => c.id === selectedCommitId) ??
      repo.commits[repo.commits.length - 1]
    );
  }, [repo.commits, selectedCommitId]);

  const headCommitId = repo.branches[repo.headBranch];

  // 3단계 프로토타입 테스트 미션 자동 판정
  const missionStatus = useMemo(() => {
    const userCommits = repo.commits.filter((c) => c.id !== "c1" && c.id !== "c2");
    const m1Done = userCommits.some((c) => c.branch === "main" && !c.isMerge);

    const featureBranches = Object.keys(repo.branches).filter((b) => b !== "main");
    const hasFeatureBranch = featureBranches.length > 0;
    const hasFeatureCommit = userCommits.some((c) => c.branch !== "main" && !c.isMerge);
    const m2Done = hasFeatureBranch && hasFeatureCommit;

    const hasMergeToMain = repo.commits.some((c) => c.isMerge && c.branch === "main");
    const m3Done = repo.headBranch === "main" && hasMergeToMain;

    const completedCount = [m1Done, m2Done, m3Done].filter(Boolean).length;
    return {
      m1Done,
      m2Done,
      m3Done,
      hasFeatureBranch,
      hasFeatureCommit,
      hasMergeToMain,
      completedCount,
      progressPct: Math.round((completedCount / 3) * 100),
    };
  }, [repo]);

  // 브랑카 & 풀리 동적 멘토 브리핑
  const mentorBriefing = useMemo(() => {
    if (missionStatus.completedCount === 3) {
      return {
        primary: {
          id: "branca",
          name: "브랑카",
          role: "Git 수석 항해사 · 버전 기록 보관관",
          quote:
            "훌륭합니다! 본선 기록부터 분기 항로 개척, 병합까지 빙하 서고의 핵심 항해를 모두 마쳤습니다. 이제 어떤 대륙에서도 작업 기록을 잃지 않으실 거예요.",
          hint: "그래프의 병합 커밋 노드를 눌러 두 부모 항로가 어떻게 합쳐졌는지 확인해 보세요.",
        },
        partner: {
          id: "pully",
          name: "풀리",
          role: "PR·병합 안내원 · 기록 운반 파트너",
          quote:
            "영차! 분기 항로의 기록을 본선 얼음 썰매로 말끔히 합쳤어요! 초기화 버튼으로 새 브랜치 실험도 마음껏 해 보세요.",
        },
        recommendedCmd: "git log",
      };
    }

    if (!missionStatus.m1Done) {
      if (repo.stagedFiles.length > 0) {
        return {
          primary: {
            id: "branca",
            name: "브랑카",
            role: "Git 수석 항해사 · 버전 기록 보관관",
            quote:
              "좋습니다. 관측 기록이 스테이징 선반에 안전하게 올라왔군요. 이제 commit 명령으로 첫 번째 빙하 항해일지를 봉인해 보세요.",
            hint: '추천 명령: git commit -m "빙하 항로 기록"',
          },
          partner: {
            id: "pully",
            name: "풀리",
            role: "PR·병합 안내원 · 기록 운반 파트너",
            quote:
              "스테이징 썰매에 파일이 실렸어요! 커밋 도장만 찍으면 M1 미션이 바로 통과됩니다!",
          },
          recommendedCmd: 'git commit -m "빙하 항로 기록"',
        };
      }
      return {
        primary: {
          id: "branca",
          name: "브랑카",
          role: "Git 수석 항해사 · 버전 기록 보관관",
          quote:
            "기록되지 않은 변경은 일어나지 않은 것과 같습니다. 커밋은 탐험가의 항해일지예요. 먼저 git status로 상태를 확인하고 git add . 로 기록을 올려 보세요.",
          hint: "추천 순서: git status → git add . → git commit",
        },
        partner: {
          id: "pully",
          name: "풀리",
          role: "PR·병합 안내원 · 기록 운반 파트너",
          quote:
            "작업 디렉터리에 ice-log.md가 기다리고 있어요! git add . 버튼부터 눌러 볼까요?",
        },
        recommendedCmd: "git add .",
      };
    }

    if (!missionStatus.m2Done) {
      if (!missionStatus.hasFeatureBranch) {
        return {
          primary: {
            id: "branca",
            name: "브랑카",
            role: "Git 수석 항해사 · 버전 기록 보관관",
            quote:
              "첫 빙하 일지가 본선(main)에 잘 기록되었습니다. 이제 본선을 안전하게 지키면서 새 실험을 할 수 있도록 feature/ice 분기 항로를 열어 보세요.",
            hint: "추천 명령: git branch feature/ice",
          },
          partner: {
            id: "pully",
            name: "풀리",
            role: "PR·병합 안내원 · 기록 운반 파트너",
            quote:
              "본선 항로는 소중하니까, 얼음 탐사용 가지(branch)를 하나 뻗어 두면 마음이 놓여요!",
          },
          recommendedCmd: "git branch feature/ice",
        };
      }
      if (repo.headBranch === "main") {
        return {
          primary: {
            id: "pully",
            name: "풀리",
            role: "PR·병합 안내원 · 기록 운반 파트너",
            quote:
              "feature/ice 깃발이 세워졌어요! 아직 나침반(HEAD)이 main에 머물러 있으니 git checkout feature/ice로 분기 항로에 올라타 볼까요?",
            hint: "추천 명령: git checkout feature/ice",
          },
          partner: {
            id: "branca",
            name: "브랑카",
            role: "Git 수석 항해사 · 버전 기록 보관관",
            quote:
              "브랜치를 만들기만 해서는 HEAD가 이동하지 않습니다. checkout으로 직접 항로를 전환해 보세요.",
          },
          recommendedCmd: "git checkout feature/ice",
        };
      }
      if (repo.stagedFiles.length > 0) {
        return {
          primary: {
            id: "branca",
            name: "브랑카",
            role: "Git 수석 항해사 · 버전 기록 보관관",
            quote:
              `${repo.headBranch} 항로의 기록이 스테이징되었습니다. 커밋을 남기면 그래프에 파티나 빛 분기 항로가 뻗어 나갑니다.`,
            hint: '추천 명령: git commit -m "분기 빙하 측량 완료"',
          },
          partner: {
            id: "pully",
            name: "풀리",
            role: "PR·병합 안내원 · 기록 운반 파트너",
            quote:
              "조금만 더! 분기 항로에서 커밋 한 번만 남기면 M2 미션이 완료됩니다!",
          },
          recommendedCmd: 'git commit -m "분기 빙하 측량 완료"',
        };
      }
      return {
        primary: {
          id: "branca",
          name: "브랑카",
          role: "Git 수석 항해사 · 버전 기록 보관관",
          quote:
            `지금 ${repo.headBranch} 분기 항로에 서 계십니다. 준비된 분기 탐사 파일을 git add . 로 담고 커밋을 기록해 보세요.`,
          hint: "추천 순서: git add . → git commit",
        },
        partner: {
          id: "pully",
          name: "풀리",
          role: "PR·병합 안내원 · 기록 운반 파트너",
          quote:
            "새 브랜치에서 작업하면 본선(main)이 전혀 흔들리지 않아요. 안심하고 기록해 보세요!",
        },
        recommendedCmd: "git add .",
      };
    }

    // M1, M2 완료 -> M3 병합 단계
    if (repo.headBranch !== "main") {
      return {
        primary: {
          id: "pully",
          name: "풀리",
          role: "PR·병합 안내원 · 기록 운반 파트너",
          quote:
            "분기 항로 탐사가 멋지게 끝났어요! 이제 본선(main)으로 돌아가서 분기 기록을 하나로 합칠 차례입니다.",
          hint: "추천 명령: git checkout main",
        },
        partner: {
          id: "branca",
          name: "브랑카",
          role: "Git 수석 항해사 · 버전 기록 보관관",
          quote:
            "병합은 합쳐질 대상 브랜치(main)로 복귀한 뒤 실행하는 것이 기본 원칙입니다.",
        },
        recommendedCmd: "git checkout main",
      };
    }

    return {
      primary: {
        id: "pully",
        name: "풀리",
        role: "PR·병합 안내원 · 기록 운반 파트너",
        quote:
          "영차! main 본선으로 무사히 돌아오셨군요. 이제 git merge feature/ice로 분기 항로의 성과를 본선에 병합해 주세요!",
        hint: "추천 명령: git merge feature/ice",
      },
      partner: {
        id: "branca",
        name: "브랑카",
        role: "Git 수석 항해사 · 버전 기록 보관관",
        quote:
          "병합 커밋이 생성되면 두 항로의 역사가 하나의 서고 기록으로 안전하게 연결됩니다.",
      },
      recommendedCmd: "git merge feature/ice",
    };
  }, [missionStatus, repo.headBranch, repo.stagedFiles.length]);

  function appendLog(
    command: string,
    lines: string[],
    tone: ConsoleEntry["tone"],
  ) {
    const entry: ConsoleEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      command,
      lines,
      tone,
      timestamp: formatNowTime(),
    };
    setLogs((prev) => [...prev, entry]);
    window.requestAnimationFrame(() => {
      logEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  function handleAddObservationFile() {
    const nextFile =
      EXTRA_POLAR_FILES[repo.fileSeq % EXTRA_POLAR_FILES.length];
    if (
      repo.workingFiles.includes(nextFile) ||
      repo.stagedFiles.includes(nextFile)
    ) {
      const numbered = `polar-note-${repo.fileSeq + 1}.md`;
      setRepo((prev) => ({
        ...prev,
        workingFiles: [...prev.workingFiles, numbered],
        fileSeq: prev.fileSeq + 1,
      }));
      appendLog(
        `touch ${numbered}`,
        [`작업 디렉터리에 새 빙하 관측 파일 '${numbered}'를 추가했습니다.`],
        "info",
      );
      return;
    }
    setRepo((prev) => ({
      ...prev,
      workingFiles: [...prev.workingFiles, nextFile],
      fileSeq: prev.fileSeq + 1,
    }));
    appendLog(
      `touch ${nextFile}`,
      [`작업 디렉터리에 새 빙하 관측 파일 '${nextFile}'를 추가했습니다.`],
      "info",
    );
  }

  function handleReset() {
    setRepo(createInitialRepoState(userEmail));
    setLogs(createInitialLogs());
    setSelectedCommitId("c2");
    setCommandInput("");
    setHistoryIndex(-1);
  }

  function executeCommand(rawInput: string) {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    setCommandHistory((prev) => [trimmed, ...prev.slice(0, 29)]);
    setHistoryIndex(-1);
    setCommandInput("");

    if (trimmed === "clear") {
      setLogs([]);
      return;
    }

    if (trimmed === "help" || trimmed === "git help") {
      appendLog(
        trimmed,
        [
          "지원되는 북극 Git 보관소 프로토타입 명령어:",
          "  git status                  현재 브랜치·스테이징·작업 파일 확인",
          "  git add .                   변경된 관측 파일을 스테이징 영역에 추가",
          '  git commit -m "메시지"       스테이징된 기록을 새 커밋 노드로 봉인',
          "  git branch [이름]           브랜치 목록 조회 또는 새 분기 항로 생성",
          "  git checkout <이름>         지정한 브랜치로 HEAD 항로 이동 (-b 지원)",
          "  git merge <이름>            지정한 분기 항로를 현재 브랜치로 병합",
          "  git log                     최근 빙하 항해일지 커밋 목록 출력",
          "  clear                       콘솔 출력 로그 비우기",
        ],
        "info",
      );
      return;
    }

    const parts = trimmed.split(/\s+/);
    if (parts[0] !== "git") {
      appendLog(
        trimmed,
        [
          `'${parts[0]}' 명령은 지원하지 않습니다. 'git status'처럼 git 명령어를 입력하거나 'help'를 확인해 보세요.`,
        ],
        "error",
      );
      return;
    }

    const sub = parts[1];

    // git status
    if (sub === "status") {
      const lines = [`On branch ${repo.headBranch}`];
      if (repo.stagedFiles.length > 0) {
        lines.push("Changes to be committed (스테이징됨):");
        for (const f of repo.stagedFiles) {
          lines.push(`  modified: ${f}`);
        }
      }
      if (repo.workingFiles.length > 0) {
        lines.push("Changes not staged for commit (작업 디렉터리):");
        for (const f of repo.workingFiles) {
          lines.push(`  modified: ${f}`);
        }
      }
      if (repo.stagedFiles.length === 0 && repo.workingFiles.length === 0) {
        lines.push("nothing to commit, working tree clean (깨끗한 상태입니다.)");
      }
      appendLog(trimmed, lines, "info");
      return;
    }

    // git add
    if (sub === "add") {
      const target = parts[2];
      if (!target) {
        appendLog(
          trimmed,
          ["스테이징할 대상을 지정해 주세요. 예: git add ."],
          "warning",
        );
        return;
      }
      if (repo.workingFiles.length === 0) {
        if (repo.stagedFiles.length > 0) {
          appendLog(
            trimmed,
            [
              `이미 ${repo.stagedFiles.join(", ")} 파일이 스테이징되어 있습니다. 이제 git commit -m "..." 명령을 실행해 보세요.`,
            ],
            "warning",
          );
          return;
        }
        // 테스트 UI 편의: 작업 디렉터리가 깨끗할 때 새 관측 파일을 안내
        appendLog(
          trimmed,
          [
            "작업 디렉터리에 추가할 변경 파일이 없습니다. 상단의 '+ 관측 파일 추가' 버튼을 누르거나 브랜치를 전환해 보세요.",
          ],
          "warning",
        );
        return;
      }

      if (target === "." || target === "-A" || target === "--all") {
        const added = [...repo.workingFiles];
        setRepo((prev) => ({
          ...prev,
          stagedFiles: Array.from(new Set([...prev.stagedFiles, ...prev.workingFiles])),
          workingFiles: [],
        }));
        appendLog(
          trimmed,
          [
            `스테이징 영역에 ${added.length}개 파일을 올렸습니다: ${added.join(", ")}`,
            '다음 단계로 git commit -m "메시지" 명령을 실행해 보세요.',
          ],
          "success",
        );
        return;
      }

      if (!repo.workingFiles.includes(target)) {
        appendLog(
          trimmed,
          [`'${target}' 파일을 작업 디렉터리에서 찾을 수 없습니다. (현재 파일: ${repo.workingFiles.join(", ")})`],
          "error",
        );
        return;
      }

      setRepo((prev) => ({
        ...prev,
        workingFiles: prev.workingFiles.filter((f) => f !== target),
        stagedFiles: Array.from(new Set([...prev.stagedFiles, target])),
      }));
      appendLog(trimmed, [`'${target}' 파일을 스테이징 영역에 올렸습니다.`], "success");
      return;
    }

    // git commit -m "..."
    if (sub === "commit") {
      const msgMatch = trimmed.match(/-m\s+(?:"([^"]+)"|'([^']+)'|(\S+))/);
      const message = msgMatch?.[1] ?? msgMatch?.[2] ?? msgMatch?.[3];
      if (!message) {
        appendLog(
          trimmed,
          ['커밋 메시지를 함께 입력해 주세요. 예: git commit -m "빙하 항로 기록"'],
          "warning",
        );
        return;
      }
      if (repo.stagedFiles.length === 0) {
        appendLog(
          trimmed,
          [
            "스테이징된 파일이 없어 커밋할 수 없습니다. 먼저 'git add .' 명령으로 변경 파일을 올려 보세요.",
          ],
          "warning",
        );
        return;
      }

      const nextSeq = repo.commitSeq + 1;
      const newId = `c${nextSeq}`;
      const newHash = makeShortHash(nextSeq, `${repo.headBranch}:${message}`);
      const parentId = repo.branches[repo.headBranch];
      const lane = repo.branchLanes[repo.headBranch] ?? 0;
      const committedFiles = [...repo.stagedFiles];

      const newCommit: GitCommitNode = {
        id: newId,
        hash: newHash,
        message,
        branch: repo.headBranch,
        lane,
        parents: parentId ? [parentId] : [],
        author: userEmail,
        timestamp: formatNowTime(),
        files: committedFiles,
      };

      setRepo((prev) => ({
        ...prev,
        commits: [...prev.commits, newCommit],
        branches: {
          ...prev.branches,
          [prev.headBranch]: newId,
        },
        stagedFiles: [],
        commitSeq: nextSeq,
      }));
      setSelectedCommitId(newId);

      appendLog(
        trimmed,
        [
          `[${repo.headBranch} ${newHash}] ${message}`,
          ` ${committedFiles.length} file(s) recorded (${committedFiles.join(", ")})`,
        ],
        "success",
      );
      return;
    }

    // git branch [name]
    if (sub === "branch") {
      const targetName = parts[2];
      if (!targetName) {
        const list = Object.keys(repo.branches).map((b) =>
          b === repo.headBranch ? `* ${b}` : `  ${b}`,
        );
        appendLog(trimmed, list, "info");
        return;
      }
      if (!/^[a-zA-Z0-9/_-]+$/.test(targetName)) {
        appendLog(
          trimmed,
          ["브랜치 이름은 영문, 숫자, /, -, _ 조합만 사용할 수 있습니다."],
          "error",
        );
        return;
      }
      if (repo.branches[targetName]) {
        appendLog(
          trimmed,
          [`'${targetName}' 브랜치가 이미 존재합니다. 'git checkout ${targetName}'으로 이동해 보세요.`],
          "warning",
        );
        return;
      }
      const nextLane =
        Math.max(0, ...Object.values(repo.branchLanes)) + 1;
      setRepo((prev) => ({
        ...prev,
        branches: {
          ...prev.branches,
          [targetName]: prev.branches[prev.headBranch],
        },
        branchLanes: {
          ...prev.branchLanes,
          [targetName]: nextLane,
        },
      }));
      appendLog(
        trimmed,
        [
          `새 분기 항로 '${targetName}' 브랜치를 생성했습니다. (기준 커밋: ${repo.commits.find((c) => c.id === headCommitId)?.hash ?? ""})`,
          `'git checkout ${targetName}' 명령으로 해당 항로로 이동해 보세요.`,
        ],
        "success",
      );
      return;
    }

    // git checkout / git switch
    if (sub === "checkout" || sub === "switch") {
      const createFlag = parts[2] === "-b" || parts[2] === "-c";
      const targetName = createFlag ? parts[3] : parts[2];

      if (!targetName) {
        appendLog(
          trimmed,
          ["이동할 브랜치 이름을 입력해 주세요. 예: git checkout feature/ice"],
          "warning",
        );
        return;
      }

      if (createFlag) {
        if (repo.branches[targetName]) {
          appendLog(
            trimmed,
            [`'${targetName}' 브랜치가 이미 존재합니다. 'git checkout ${targetName}'을 사용해 보세요.`],
            "warning",
          );
          return;
        }
        const nextLane =
          Math.max(0, ...Object.values(repo.branchLanes)) + 1;
        const autoFile =
          repo.workingFiles.length === 0 && repo.stagedFiles.length === 0
            ? "glacier-route.md"
            : null;
        setRepo((prev) => ({
          ...prev,
          branches: {
            ...prev.branches,
            [targetName]: prev.branches[prev.headBranch],
          },
          branchLanes: {
            ...prev.branchLanes,
            [targetName]: nextLane,
          },
          headBranch: targetName,
          workingFiles: autoFile ? [...prev.workingFiles, autoFile] : prev.workingFiles,
        }));
        appendLog(
          trimmed,
          [
            `Switched to a new branch '${targetName}'`,
            ...(autoFile
              ? [`분기 탐사용 관측 파일 '${autoFile}'가 작업 디렉터리에 준비되었습니다.`]
              : []),
          ],
          "success",
        );
        return;
      }

      if (!repo.branches[targetName]) {
        appendLog(
          trimmed,
          [
            `'${targetName}' 브랜치를 찾을 수 없습니다. 먼저 'git branch ${targetName}'으로 분기 항로를 생성해 보세요.`,
          ],
          "error",
        );
        return;
      }

      if (repo.headBranch === targetName) {
        appendLog(trimmed, [`이미 '${targetName}' 브랜치에 위치해 있습니다.`], "info");
        return;
      }

      const shouldPrepareBranchFile =
        targetName !== "main" &&
        repo.workingFiles.length === 0 &&
        repo.stagedFiles.length === 0 &&
        !repo.commits.some((c) => c.branch === targetName);

      setRepo((prev) => ({
        ...prev,
        headBranch: targetName,
        workingFiles: shouldPrepareBranchFile
          ? [...prev.workingFiles, "glacier-route.md"]
          : prev.workingFiles,
      }));
      setSelectedCommitId(repo.branches[targetName]);

      appendLog(
        trimmed,
        [
          `Switched to branch '${targetName}'`,
          ...(shouldPrepareBranchFile
            ? [
                "분기 항로 탐사 파일 'glacier-route.md'가 작업 디렉터리에 준비되었습니다. git add . → git commit으로 기록해 보세요.",
              ]
            : []),
        ],
        "success",
      );
      return;
    }

    // git merge <branch>
    if (sub === "merge") {
      const sourceBranch = parts[2];
      if (!sourceBranch) {
        appendLog(
          trimmed,
          ["병합할 브랜치 이름을 입력해 주세요. 예: git merge feature/ice"],
          "warning",
        );
        return;
      }
      if (!repo.branches[sourceBranch]) {
        appendLog(
          trimmed,
          [`'${sourceBranch}' 브랜치를 찾을 수 없습니다.`],
          "error",
        );
        return;
      }
      if (sourceBranch === repo.headBranch) {
        appendLog(
          trimmed,
          ["현재 위치한 브랜치 자신은 병합할 수 없습니다. main으로 이동한 뒤 분기 브랜치를 병합해 보세요."],
          "warning",
        );
        return;
      }

      const currentTip = repo.branches[repo.headBranch];
      const sourceTip = repo.branches[sourceBranch];

      if (isAncestor(repo.commits, sourceTip, currentTip)) {
        appendLog(
          trimmed,
          [
            `Already up to date. ('${sourceBranch}'의 최신 커밋이 이미 '${repo.headBranch}'에 반영되어 있습니다.)`,
          ],
          "info",
        );
        return;
      }

      const nextSeq = repo.commitSeq + 1;
      const newId = `c${nextSeq}`;
      const message = `merge: '${sourceBranch}' 분기 항로를 ${repo.headBranch}에 병합`;
      const newHash = makeShortHash(nextSeq, `merge:${sourceBranch}->${repo.headBranch}`);
      const lane = repo.branchLanes[repo.headBranch] ?? 0;

      const sourceCommit = repo.commits.find((c) => c.id === sourceTip);
      const mergeCommit: GitCommitNode = {
        id: newId,
        hash: newHash,
        message,
        branch: repo.headBranch,
        lane,
        parents: [currentTip, sourceTip],
        author: userEmail,
        timestamp: formatNowTime(),
        files: sourceCommit?.files ?? ["glacier-route.md"],
        isMerge: true,
      };

      setRepo((prev) => ({
        ...prev,
        commits: [...prev.commits, mergeCommit],
        branches: {
          ...prev.branches,
          [prev.headBranch]: newId,
        },
        mergedBranches: Array.from(new Set([...prev.mergedBranches, sourceBranch])),
        commitSeq: nextSeq,
      }));
      setSelectedCommitId(newId);

      appendLog(
        trimmed,
        [
          `Merge made by the 'ort' strategy.`,
          `[${repo.headBranch} ${newHash}] ${message}`,
          `'${sourceBranch}' 항로의 기록이 '${repo.headBranch}' 본선으로 안전하게 합쳐졌습니다.`,
        ],
        "success",
      );
      return;
    }

    // git log
    if (sub === "log") {
      const recent = [...repo.commits].reverse().slice(0, 8);
      const lines = recent.map((c) => {
        const refs = Object.entries(repo.branches)
          .filter(([, cid]) => cid === c.id)
          .map(([b]) => (b === repo.headBranch ? `HEAD -> ${b}` : b));
        const refTag = refs.length > 0 ? ` (${refs.join(", ")})` : "";
        return `${c.hash}${refTag} ${c.message}`;
      });
      appendLog(trimmed, lines, "info");
      return;
    }

    appendLog(
      trimmed,
      [`'git ${sub ?? ""}' 명령은 이 프로토타입에서 지원하지 않습니다. 'help'로 지원 명령을 확인해 보세요.`],
      "error",
    );
  }

  // SVG 그래프 좌표 계산
  const graphLayout = useMemo(() => {
    const startX = 66;
    const stepX = 114;
    const baseY = 148;
    const laneGapY = 66;

    const maxLane = Math.max(1, ...repo.commits.map((c) => c.lane));
    const width = Math.max(660, startX + repo.commits.length * stepX + 80);
    const height = Math.max(230, baseY + maxLane * laneGapY + 56);

    const nodePositions = new Map<
      string,
      { x: number; y: number; commit: GitCommitNode }
    >();

    repo.commits.forEach((commit, index) => {
      const x = startX + index * stepX;
      const y = baseY - commit.lane * laneGapY;
      nodePositions.set(commit.id, { x, y, commit });
    });

    // 브랜치별 깃발(라벨) 그룹핑
    const labelsByCommit = new Map<string, string[]>();
    for (const [branchName, cid] of Object.entries(repo.branches)) {
      const existing = labelsByCommit.get(cid) ?? [];
      existing.push(branchName);
      labelsByCommit.set(cid, existing);
    }

    return {
      width,
      height,
      baseY,
      laneGapY,
      nodePositions,
      labelsByCommit,
    };
  }, [repo.commits, repo.branches]);

  const quickCommands = useMemo(() => {
    const commitCmd =
      repo.headBranch === "main"
        ? 'git commit -m "빙하 항로 기록"'
        : 'git commit -m "분기 빙하 측량 완료"';
    return [
      { label: "git status", cmd: "git status", group: "진단" },
      { label: "git add .", cmd: "git add .", group: "스테이징" },
      { label: commitCmd, cmd: commitCmd, group: "기록" },
      { label: "git branch feature/ice", cmd: "git branch feature/ice", group: "분기" },
      { label: "git checkout feature/ice", cmd: "git checkout feature/ice", group: "이동" },
      { label: "git checkout main", cmd: "git checkout main", group: "복귀" },
      { label: "git merge feature/ice", cmd: "git merge feature/ice", group: "병합" },
      { label: "git log", cmd: "git log", group: "이력" },
    ];
  }, [repo.headBranch]);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#122021] text-[#f5efe3]">
      {/* Background Polar Atlas Atmosphere (Unified with 2D World Map & Shelter) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-28"
        style={{
          backgroundImage: "url('/images/portal-world-map-v2.webp')",
          backgroundSize: "cover",
          backgroundPosition: "center top",
          filter: "saturate(0.82) brightness(0.74) blur(1px)",
        }}
      />
      <div
        aria-hidden="true"
        className="portal-slg-grid pointer-events-none fixed inset-0 z-0 opacity-75"
      />
      <div
        aria-hidden="true"
        className="portal-slg-vignette pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(circle at 50% 0%, rgba(126,227,202,0.14), transparent 46%), radial-gradient(circle at 82% 18%, rgba(212,166,87,0.11), transparent 42%), linear-gradient(180deg, rgba(14,27,29,0.74) 0%, rgba(16,13,10,0.89) 56%, rgba(13,10,8,0.96) 100%)",
        }}
      />

      {/* Top SLG HUD Header */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              title="2D 세계 지도로 돌아가기"
              className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
            >
              <CompassLogo className="h-8 w-8" />
              <span className="flex flex-col leading-tight">
                <span className="font-display text-[13px] font-bold text-[#f0c97a]">
                  북극 Git 보관소
                </span>
                <span className="text-[10px] text-[#7ee3ca]">
                  아스키아 해 · 빙하 서고
                </span>
              </span>
            </Link>

            <span className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/55 bg-[#d4a657]/18 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-[#f0c97a]">
              <Snowflake className="h-3 w-3" />
              PROTOTYPE · 테스트 UI
            </span>

            <span className="hidden items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#1e1712]/85 px-2.5 py-1 font-mono text-[11px] text-[#e6dac3] lg:inline-flex">
              <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span className="max-w-[180px] truncate">{userEmail}</span>
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/north-pole/workbench"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48b0a2]/75 bg-[#122628]/90 px-2.5 py-1.5 text-xs font-bold text-[#84ece0] transition hover:border-[#84ece0] hover:bg-[#193538]"
            >
              <span>응답식 워크벤치 ▸</span>
            </Link>
            <Link
              href="/north-pole/lessons"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a]/70 bg-[#c99546]/20 px-2.5 py-1.5 text-xs font-bold text-[#f6dfa8] transition hover:bg-[#c99546]/35"
            >
              <span>17레슨 실습 ▸</span>
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#2a1f14]/85 px-2.5 py-1.5 text-xs font-semibold text-[#f5e3ba] transition hover:border-[#f0c97a] hover:bg-[#3a2a19]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>초기화</span>
            </button>

            <Link
              href="/shelter?from=all&return=/north-pole"
              className="hidden items-center gap-1.5 rounded-lg border border-[#d4a657]/40 bg-[#221a13]/90 px-2.5 py-1.5 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-[#f0c97a] sm:inline-flex"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>성좌의 틈 (쉘터)</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-2.5 py-1.5 text-xs font-bold text-[#7ee3ca] transition hover:border-[#7ee3ca] hover:bg-[#1c423a]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>2D 세계 지도</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12">
        {/* Left / Main Column: Arctic Glacier Git Simulator */}
        <section className="flex flex-col gap-5 lg:col-span-8">
          {/* 1. Interactive SVG Glacier Commit & Branch Graph */}
          <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#142325]/94 via-[#151c1d]/92 to-[#16110c]/94 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#7ee3ca]/70 to-transparent"
            />

            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-[#48a894]/45 bg-[#16342e]/80 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7ee3ca]">
                    <GitBranch className="h-3 w-3" />
                    GLACIER ARCHIVE GRAPH
                  </span>
                  <span className="font-mono text-[11px] text-[#c8ba9f]">
                    realmKey: git · 아스키아 해 · 극지
                  </span>
                </div>
                <h1 className="mt-1.5 font-display text-lg font-bold text-[#f5efe3] sm:text-xl">
                  북극 빙하 항로 Git 시뮬레이터
                </h1>
              </div>

              {/* Current HEAD & Working Tree Telemetry */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/45 bg-[#1f1710]/90 px-2.5 py-1 font-mono text-xs">
                  <Compass className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span className="text-[#c8ba9f]">HEAD</span>
                  <span className="font-bold text-[#f0c97a]">{repo.headBranch}</span>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#48a894]/40 bg-[#132926]/85 px-2.5 py-1 font-mono text-xs tabular-nums">
                  <span className="text-[#7ee3ca]">
                    스테이징 {repo.stagedFiles.length}
                  </span>
                  <span className="text-[#695744]">|</span>
                  <span className="text-[#e6dac3]">
                    수정 {repo.workingFiles.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleAddObservationFile}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#261c13]/85 px-2.5 py-1 text-[11px] font-semibold text-[#f0c97a] transition hover:border-[#f0c97a] hover:bg-[#342619]"
                  title="작업 디렉터리에 새 빙하 관측 파일 생성"
                >
                  <Plus className="h-3 w-3" />
                  <span>관측 파일 추가</span>
                </button>
              </div>
            </div>

            {/* SVG Graph Canvas */}
            <div className="mt-4 overflow-x-auto rounded-lg border border-[#48a894]/30 bg-[#0d191b]/90 p-2">
              <svg
                width={graphLayout.width}
                height={graphLayout.height}
                viewBox={`0 0 ${graphLayout.width} ${graphLayout.height}`}
                role="img"
                aria-label="북극 빙하 항로 Git 커밋 및 브랜치 그래프"
                className="block select-none"
              >
                <defs>
                  <linearGradient id="polarBgGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#132a2d" stopOpacity="0.55" />
                    <stop offset="100%" stopColor="#0d1718" stopOpacity="0.92" />
                  </linearGradient>
                  <linearGradient id="mainRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#9a6b2f" />
                    <stop offset="100%" stopColor="#f0c97a" />
                  </linearGradient>
                  <linearGradient id="featureRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2d6a5e" />
                    <stop offset="100%" stopColor="#7ee3ca" />
                  </linearGradient>
                </defs>

                {/* Polar Nautical Backdrop */}
                <rect
                  x="0"
                  y="0"
                  width={graphLayout.width}
                  height={graphLayout.height}
                  rx="8"
                  fill="url(#polarBgGrad)"
                />

                {/* Subtle Ice Contour & Meridian Lines */}
                {[42, 108, 174].map((yPos) => (
                  <line
                    key={`lat-${yPos}`}
                    x1="12"
                    y1={yPos}
                    x2={graphLayout.width - 12}
                    y2={yPos}
                    stroke="#7ee3ca"
                    strokeOpacity="0.08"
                    strokeDasharray="4 6"
                  />
                ))}
                <path
                  d={`M 0 ${graphLayout.height - 26} Q 140 ${graphLayout.height - 46}, 290 ${graphLayout.height - 24} T 590 ${graphLayout.height - 28} T ${graphLayout.width} ${graphLayout.height - 20} L ${graphLayout.width} ${graphLayout.height} L 0 ${graphLayout.height} Z`}
                  fill="#7ee3ca"
                  fillOpacity="0.05"
                />

                {/* Lane Labels on Left */}
                <text
                  x="16"
                  y={graphLayout.baseY + 4}
                  fill="#d4a657"
                  fillOpacity="0.7"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  main
                </text>
                <text
                  x="16"
                  y={graphLayout.baseY - graphLayout.laneGapY + 4}
                  fill="#7ee3ca"
                  fillOpacity="0.65"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  branch
                </text>

                {/* Edges (Parent -> Child) */}
                {repo.commits.map((commit) => {
                  const childPos = graphLayout.nodePositions.get(commit.id);
                  if (!childPos) return null;

                  return commit.parents.map((parentId, pIndex) => {
                    const parentPos = graphLayout.nodePositions.get(parentId);
                    if (!parentPos) return null;

                    const isSameLane = parentPos.y === childPos.y;
                    const strokeColor =
                      commit.isMerge && pIndex === 1
                        ? "#7ee3ca"
                        : commit.lane === 0
                          ? "url(#mainRouteGrad)"
                          : "url(#featureRouteGrad)";

                    if (isSameLane) {
                      return (
                        <line
                          key={`${parentId}-${commit.id}`}
                          x1={parentPos.x}
                          y1={parentPos.y}
                          x2={childPos.x}
                          y2={childPos.y}
                          stroke={strokeColor}
                          strokeWidth={commit.lane === 0 ? 3.5 : 3}
                          strokeLinecap="round"
                        />
                      );
                    }

                    const midX = (parentPos.x + childPos.x) / 2;
                    return (
                      <path
                        key={`${parentId}-${commit.id}`}
                        d={`M ${parentPos.x} ${parentPos.y} C ${midX} ${parentPos.y}, ${midX} ${childPos.y}, ${childPos.x} ${childPos.y}`}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={3}
                        strokeDasharray={commit.isMerge ? "6 4" : undefined}
                        strokeLinecap="round"
                      />
                    );
                  });
                })}

                {/* Commit Nodes + Branch Flags */}
                {repo.commits.map((commit) => {
                  const pos = graphLayout.nodePositions.get(commit.id);
                  if (!pos) return null;

                  const isSelected = selectedCommit?.id === commit.id;
                  const isHead = headCommitId === commit.id;
                  const branchLabels = graphLayout.labelsByCommit.get(commit.id) ?? [];
                  const isMainLane = commit.lane === 0;
                  const fillColor = isMainLane ? "#d4a657" : "#48a894";
                  const strokeHighlight = isMainLane ? "#f0c97a" : "#7ee3ca";

                  return (
                    <g
                      key={commit.id}
                      onClick={() => setSelectedCommitId(commit.id)}
                      className="cursor-pointer"
                    >
                      {/* Selection / HEAD Halo */}
                      {(isSelected || isHead) && (
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={isSelected ? 19 : 16}
                          fill="none"
                          stroke={isSelected ? "#f0c97a" : "#7ee3ca"}
                          strokeWidth={isSelected ? 2 : 1.5}
                          strokeOpacity={isSelected ? 0.9 : 0.55}
                          strokeDasharray={isSelected ? undefined : "3 3"}
                        />
                      )}

                      {/* Commit Circle */}
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={commit.isMerge ? 13 : 11}
                        fill="#14110d"
                        stroke={strokeHighlight}
                        strokeWidth={3}
                      />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={commit.isMerge ? 6.5 : 5}
                        fill={fillColor}
                      />

                      {/* Commit Short Hash below node */}
                      <text
                        x={pos.x}
                        y={pos.y + 27}
                        textAnchor="middle"
                        fill={isSelected ? "#f0c97a" : "#e6dac3"}
                        fontSize="11"
                        fontWeight={isSelected ? "700" : "500"}
                        fontFamily="monospace"
                      >
                        {commit.hash}
                      </text>
                      <text
                        x={pos.x}
                        y={pos.y + 41}
                        textAnchor="middle"
                        fill="#b09d85"
                        fontSize="9.5"
                      >
                        {commit.message.length > 13
                          ? `${commit.message.slice(0, 12)}…`
                          : commit.message}
                      </text>

                      {/* Branch & HEAD Flags above node */}
                      {branchLabels.map((bName, bIdx) => {
                        const isCurrentHead = bName === repo.headBranch;
                        const flagY = pos.y - 28 - bIdx * 23;
                        const labelText = isCurrentHead ? `HEAD · ${bName}` : bName;
                        const pillW = Math.max(66, labelText.length * 6.8 + 16);

                        return (
                          <g key={`${commit.id}-${bName}`}>
                            <line
                              x1={pos.x}
                              y1={pos.y - 13}
                              x2={pos.x}
                              y2={flagY + 9}
                              stroke={isCurrentHead ? "#f0c97a" : "#7ee3ca"}
                              strokeWidth="1.2"
                              strokeOpacity="0.7"
                            />
                            <rect
                              x={pos.x - pillW / 2}
                              y={flagY - 10}
                              width={pillW}
                              height={19}
                              rx={5}
                              fill={isCurrentHead ? "#2b2013" : "#142c28"}
                              stroke={isCurrentHead ? "#f0c97a" : "#48a894"}
                              strokeWidth={isCurrentHead ? 1.5 : 1}
                            />
                            <text
                              x={pos.x}
                              y={flagY + 3}
                              textAnchor="middle"
                              fill={isCurrentHead ? "#f0c97a" : "#7ee3ca"}
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="monospace"
                            >
                              {labelText}
                            </text>
                          </g>
                        );
                      })}
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Selected Commit Metadata Inspector */}
            {selectedCommit && (
              <div className="mt-3 rounded-lg border border-[#d4a657]/30 bg-[#18120d]/90 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d4a657]/45 bg-[#d4a657]/15 text-[#f0c97a]">
                      {selectedCommit.isMerge ? (
                        <GitMerge className="h-4 w-4" />
                      ) : (
                        <GitCommitHorizontal className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#f0c97a]">
                          {selectedCommit.hash}
                        </span>
                        <span className="rounded border border-[#48a894]/40 bg-[#16342e]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#7ee3ca]">
                          {selectedCommit.branch}
                        </span>
                        {selectedCommit.isMerge && (
                          <span className="rounded border border-[#f0c97a]/45 bg-[#d4a657]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#f0c97a]">
                            병합 커밋
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-semibold text-[#f5efe3]">
                        {selectedCommit.message}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[#b09d85]">
                    <div>{selectedCommit.author}</div>
                    <div>기록 시각 {selectedCommit.timestamp}</div>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#d4a657]/18 pt-2 text-[11px] text-[#c8ba9f]">
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Flag className="h-3 w-3 text-[#d4a657]" />
                    부모:{" "}
                    {selectedCommit.parents.length === 0
                      ? "없음 (최초 커밋)"
                      : selectedCommit.parents
                          .map(
                            (pid) =>
                              repo.commits.find((c) => c.id === pid)?.hash ?? pid,
                          )
                          .join(" + ")}
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1 font-mono">
                    <FileCode2 className="h-3 w-3 text-[#7ee3ca]" />
                    파일:
                    {selectedCommit.files.map((f) => (
                      <span
                        key={f}
                        className="rounded bg-[#241b13] px-1.5 py-0.5 text-[10px] text-[#e6dac3]"
                      >
                        {f}
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* 2. One-Click Command Deck & Interactive Mini Git Console */}
          <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/95 to-[#12191a]/94 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.55)] backdrop-blur-md sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-[#f0c97a]" />
                <h2 className="font-display text-base font-bold text-[#f5efe3]">
                  원클릭 명령 패드 & 미니 Git 콘솔
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#b09d85]">
                버튼 클릭 또는 직접 입력 후 Enter
              </span>
            </div>

            {/* One-Click Command Buttons */}
            <div className="mt-3 flex flex-wrap gap-2">
              {quickCommands.map((item) => {
                const isRecommended = item.cmd === mentorBriefing.recommendedCmd;
                return (
                  <button
                    key={item.cmd}
                    type="button"
                    onClick={() => executeCommand(item.cmd)}
                    className={
                      isRecommended
                        ? "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#d4a657]/30 to-[#8a5d22]/25 px-2.5 py-1.5 font-mono text-xs font-bold text-[#f0c97a] shadow-[0_0_14px_rgba(212,166,87,0.22)] transition hover:brightness-110"
                        : "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#d4a657]/30 bg-[#1f1710]/85 px-2.5 py-1.5 font-mono text-xs text-[#e6dac3] transition hover:border-[#7ee3ca]/60 hover:bg-[#162a28] hover:text-[#7ee3ca]"
                    }
                  >
                    <span className="rounded bg-[#120e0a]/75 px-1 py-0.5 font-sans text-[9px] font-semibold text-[#b09d85]">
                      {item.group}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Direct Command Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(commandInput);
              }}
              className="mt-3.5 flex items-center gap-2 rounded-lg border border-[#d4a657]/45 bg-[#100d0a]/95 px-3 py-2 focus-within:border-[#f0c97a]"
            >
              <span className="shrink-0 font-mono text-xs font-bold text-[#7ee3ca]">
                ({repo.headBranch}) $
              </span>
              <input
                ref={inputRef}
                type="text"
                value={commandInput}
                onChange={(e) => setCommandInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    if (commandHistory.length === 0) return;
                    const nextIdx = Math.min(
                      historyIndex + 1,
                      commandHistory.length - 1,
                    );
                    setHistoryIndex(nextIdx);
                    setCommandInput(commandHistory[nextIdx]);
                  } else if (e.key === "ArrowDown") {
                    e.preventDefault();
                    if (historyIndex <= 0) {
                      setHistoryIndex(-1);
                      setCommandInput("");
                    } else {
                      const nextIdx = historyIndex - 1;
                      setHistoryIndex(nextIdx);
                      setCommandInput(commandHistory[nextIdx]);
                    }
                  }
                }}
                placeholder='예: git status, git add ., git commit -m "빙하 기록"'
                aria-label="Git 명령어 입력"
                className="w-full bg-transparent font-mono text-xs text-[#f5efe3] placeholder:text-[#7b6a56] focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#f0c97a]/70 bg-gradient-to-b from-[#d4a657] to-[#8a5d22] px-3 py-1 text-xs font-bold text-[#140e08] transition hover:brightness-110"
              >
                <Play className="h-3 w-3" />
                <span>실행</span>
              </button>
            </form>

            {/* Execution Log History */}
            <div className="mt-3.5 rounded-lg border border-[#d4a657]/25 bg-[#0d1213]/95">
              <div className="flex items-center justify-between border-b border-[#d4a657]/20 px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[#c8ba9f]">
                  <ScrollText className="h-3.5 w-3.5 text-[#7ee3ca]" />
                  실행 로그 히스토리 ({logs.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLogs([])}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#b09d85] transition hover:text-[#f0c97a]"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>로그 비우기</span>
                </button>
              </div>
              <div className="max-h-56 space-y-2.5 overflow-y-auto p-3 font-mono text-xs">
                {logs.length === 0 ? (
                  <p className="text-[#7b6a56]">
                    실행 기록이 비어 있습니다. 위 버튼이나 콘솔에서 명령을 실행해 보세요.
                  </p>
                ) : (
                  logs.map((entry) => {
                    const toneColor =
                      entry.tone === "success"
                        ? "text-[#7ee3ca]"
                        : entry.tone === "warning"
                          ? "text-[#f0c97a]"
                          : entry.tone === "error"
                            ? "text-[#e06c62]"
                            : "text-[#e6dac3]";
                    return (
                      <div
                        key={entry.id}
                        className="border-l-2 border-[#d4a657]/35 pl-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-[#f0c97a]">
                            $ {entry.command}
                          </span>
                          <span className="text-[10px] text-[#7b6a56] tabular-nums">
                            {entry.timestamp}
                          </span>
                        </div>
                        <div className={`mt-1 space-y-0.5 ${toneColor}`}>
                          {entry.lines.map((line, i) => (
                            <p key={i} className="whitespace-pre-wrap break-words leading-relaxed">
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={logEndRef} />
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Mentor Briefing + 3-Step Missions + Test Checkpoints */}
        <aside className="flex flex-col gap-5 lg:col-span-4">
          {/* 1. Dynamic Mentor Briefing (Branca & Pully) */}
          <div className="relative overflow-hidden rounded-xl border border-[#d4a657]/45 bg-gradient-to-br from-[#1b140e]/95 via-[#15110d]/94 to-[#111e1f]/92 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.58)] backdrop-blur-md">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f0c97a]/85 to-transparent"
            />
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#f0c97a]">
                ARCTIC MENTOR BRIEFING
              </span>
              <span className="rounded-full border border-[#48a894]/45 bg-[#16342e]/80 px-2 py-0.5 text-[10px] font-semibold text-[#7ee3ca]">
                실시간 상태 연동
              </span>
            </div>

            {/* Primary Speaker */}
            <div className="mt-3 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#f0c97a]/55 bg-[#2a1f14] text-[#f0c97a] shadow-inner">
                {mentorBriefing.primary.id === "branca" ? (
                  <BookMarked className="h-5 w-5" />
                ) : (
                  <GitPullRequest className="h-5 w-5 text-[#7ee3ca]" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-1.5">
                  <h2 className="font-display text-base font-bold text-[#f0c97a]">
                    {mentorBriefing.primary.name}
                  </h2>
                  <span className="text-[11px] text-[#b09d85]">
                    {mentorBriefing.primary.role}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#f5efe3]">
                  “{mentorBriefing.primary.quote}”
                </p>
                <div className="mt-2 rounded-md border border-[#d4a657]/30 bg-[#120e0a]/85 px-2.5 py-1.5 font-mono text-[11px] text-[#7ee3ca]">
                  {mentorBriefing.primary.hint}
                </div>
              </div>
            </div>

            {/* Partner Note */}
            <div className="mt-3.5 flex items-start gap-2.5 rounded-lg border border-[#48a894]/30 bg-[#102122]/85 p-2.5">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#48a894]/45 bg-[#16342e] text-[#7ee3ca]">
                {mentorBriefing.partner.id === "pully" ? (
                  <Snowflake className="h-3.5 w-3.5" />
                ) : (
                  <BookMarked className="h-3.5 w-3.5 text-[#f0c97a]" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#7ee3ca]">
                  {mentorBriefing.partner.name}{" "}
                  <span className="font-normal text-[#b09d85]">
                    · {mentorBriefing.partner.role}
                  </span>
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-[#e6dac3]">
                  “{mentorBriefing.partner.quote}”
                </p>
              </div>
            </div>
          </div>

          {/* 2. 3-Step Prototype Test Missions */}
          <div className="rounded-xl border border-[#d4a657]/40 bg-gradient-to-br from-[#18120d]/95 to-[#121a1b]/94 p-4 shadow-[0_14px_36px_rgba(0,0,0,0.55)] backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7ee3ca]">
                  PROTOTYPE MISSIONS
                </p>
                <h2 className="mt-0.5 font-display text-base font-bold text-[#f5efe3]">
                  북극 탐험 3단계 테스트 미션
                </h2>
              </div>
              <span className="rounded-lg border border-[#48a894]/50 bg-[#16342e]/85 px-2.5 py-1 font-mono text-xs font-bold text-[#7ee3ca] tabular-nums">
                {missionStatus.completedCount} / 3
              </span>
            </div>

            {/* Progress Bar */}
            <div className="mt-3">
              <div className="h-2 w-full overflow-hidden rounded-full border border-[#d4a657]/25 bg-[#120e0a]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#d4a657] via-[#7ee3ca] to-[#48a894] transition-all duration-500"
                  style={{ width: `${missionStatus.progressPct}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#b09d85] tabular-nums">
                <span>자동 판정 진행률</span>
                <span>{missionStatus.progressPct}%</span>
              </div>
            </div>

            {/* Mission Cards */}
            <ol className="mt-3.5 space-y-2.5">
              {/* M1 */}
              <li
                className={`rounded-lg border p-3 transition ${
                  missionStatus.m1Done
                    ? "border-[#48a894]/55 bg-[#122a26]/75"
                    : "border-[#d4a657]/45 bg-[#211810]/85"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {missionStatus.m1Done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7ee3ca]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[#f5efe3]">
                        M1. 첫 빙하 일지 기록
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#c8ba9f]">
                        <code className="font-mono text-[#f0c97a]">git add .</code>{" "}
                        후{" "}
                        <code className="font-mono text-[#f0c97a]">git commit</code>
                        으로 본선 기록 남기기
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      missionStatus.m1Done
                        ? "bg-[#16342e] text-[#7ee3ca]"
                        : "bg-[#2c2013] text-[#f0c97a]"
                    }`}
                  >
                    {missionStatus.m1Done ? "통과" : "진행 중"}
                  </span>
                </div>
              </li>

              {/* M2 */}
              <li
                className={`rounded-lg border p-3 transition ${
                  missionStatus.m2Done
                    ? "border-[#48a894]/55 bg-[#122a26]/75"
                    : missionStatus.m1Done
                      ? "border-[#d4a657]/45 bg-[#211810]/85"
                      : "border-[#d4a657]/20 bg-[#17120d]/70 opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {missionStatus.m2Done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7ee3ca]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[#f5efe3]">
                        M2. 분기 항로 개척
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#c8ba9f]">
                        <code className="font-mono text-[#7ee3ca]">git branch</code>{" "}
                        →{" "}
                        <code className="font-mono text-[#7ee3ca]">git checkout</code>{" "}
                        후 새 브랜치에서 커밋 기록
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      missionStatus.m2Done
                        ? "bg-[#16342e] text-[#7ee3ca]"
                        : missionStatus.m1Done
                          ? "bg-[#2c2013] text-[#f0c97a]"
                          : "bg-[#211a13] text-[#9e8c76]"
                    }`}
                  >
                    {missionStatus.m2Done
                      ? "통과"
                      : missionStatus.m1Done
                        ? "진행 중"
                        : "대기"}
                  </span>
                </div>
              </li>

              {/* M3 */}
              <li
                className={`rounded-lg border p-3 transition ${
                  missionStatus.m3Done
                    ? "border-[#48a894]/55 bg-[#122a26]/75"
                    : missionStatus.m2Done
                      ? "border-[#d4a657]/45 bg-[#211810]/85"
                      : "border-[#d4a657]/20 bg-[#17120d]/70 opacity-85"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    {missionStatus.m3Done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7ee3ca]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
                    )}
                    <div>
                      <p className="text-xs font-bold text-[#f5efe3]">
                        M3. 본선 항로 병합
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#c8ba9f]">
                        <code className="font-mono text-[#f0c97a]">main</code> 복귀
                        후{" "}
                        <code className="font-mono text-[#7ee3ca]">git merge</code>
                        로 분기 항로 통합
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      missionStatus.m3Done
                        ? "bg-[#16342e] text-[#7ee3ca]"
                        : missionStatus.m2Done
                          ? "bg-[#2c2013] text-[#f0c97a]"
                          : "bg-[#211a13] text-[#9e8c76]"
                    }`}
                  >
                    {missionStatus.m3Done
                      ? "통과"
                      : missionStatus.m2Done
                        ? "진행 중"
                        : "대기"}
                  </span>
                </div>
              </li>
            </ol>
          </div>

          {/* 3. Prototype Feedback Checkpoints */}
          <div className="rounded-xl border border-[#d4a657]/30 bg-[#16110c]/92 p-4 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#f0c97a]" />
              <h3 className="font-display text-sm font-bold text-[#f0c97a]">
                테스트 UI 피드백 체크포인트
              </h3>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#b09d85]">
              정식{" "}
              <code className="font-mono text-[#7ee3ca]">www.compazplay.com/git</code>{" "}
              아카데미 개방 전 내부 검증용 프로토타입입니다. 아래 항목을 중심으로
              검토해 주세요.
            </p>
            <ul className="mt-2.5 space-y-1.5 text-[11px] text-[#e6dac3]">
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7ee3ca]" />
                <span>
                  빙하 항로 SVG 커밋·분기·병합 곡선 가독성과 노드 클릭 상세 정보 확인
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f0c97a]" />
                <span>
                  원클릭 명령 패드와 직접 입력 미니 콘솔 간 동기화 및 안내 메시지 톤 점검
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7ee3ca]" />
                <span>
                  브랑카·풀리 실시간 반응 브리핑과 3단계 미션 자동 판정 흐름 검증
                </span>
              </li>
              <li className="flex items-start gap-1.5">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f0c97a]" />
                <span>
                  2D 세계 지도·성좌의 틈(쉘터)과의 틸-네이비 빙해·앤틱 황동 톤 일관성
                </span>
              </li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}

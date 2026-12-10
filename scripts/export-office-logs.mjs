#!/usr/bin/env node
/**
 * CompaZ Office Archive & Log Exporter (`pnpm office:export`)
 *
 * Exports and updates all structured office records directly inside the
 * Google Drive SSOT root (`compazplay_office/`):
 *   - kanban/kanban-all.md
 *   - kanban/kanban-all.csv
 *   - kanban/snapshots/YYYY-MM-DD-team-board.json
 *   - git/git-log-full.md
 *   - git/git-log-full.csv
 *   - git/monthly/YYYY-MM-git-log.md
 *   - log/daily/YYYY-MM-DD-office-snapshot.md
 *   - log/INDEX.md
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_ENV_FILE,
  REPO_ROOT,
  resolveOfficePaths,
  writeFileAtomic,
  writeJsonAtomic,
} from "../.agents/dashboard/drive-paths.mjs";

const STATUS_LABELS = {
  in_progress: "진행 중 (in_progress)",
  review: "검수 대기 (review)",
  todo: "할 일 (todo)",
  done: "완료 (done)",
};

function getLocalDateStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getLocalTimeStr(d = new Date()) {
  return d.toTimeString().slice(0, 8);
}

function csvEscape(value) {
  const str = String(value ?? "").replace(/\r?\n/g, " ");
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function mdEscape(value) {
  return String(value ?? "")
    .replace(/\|/g, "\\|")
    .replace(/\r?\n/g, " ")
    .trim();
}

function readKanbanTasks(boardFile, repoRoot) {
  const candidates = [boardFile, path.join(repoRoot, ".agents/team-board.json")];
  for (const file of candidates) {
    if (file && fs.existsSync(file)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
        if (Array.isArray(parsed.tasks)) return { source: file, tasks: parsed.tasks };
      } catch {
        // try next candidate
      }
    }
  }
  return { source: boardFile, tasks: [] };
}

function parseConventionalSubject(subject) {
  const m = String(subject || "").match(/^([a-zA-Z]+)(?:\(([^)]+)\))?!?:\s*(.+)$/);
  if (!m) return { type: "other", scope: "", title: subject || "" };
  return { type: m[1].toLowerCase(), scope: m[2] || "", title: m[3] || "" };
}

function readGitHistory(repoRoot) {
  const branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
    cwd: repoRoot,
    encoding: "utf8",
  }).trim();

  const statusOut = execFileSync("git", ["status", "--porcelain"], {
    cwd: repoRoot,
    encoding: "utf8",
  }).trim();
  const dirtyFiles = statusOut ? statusOut.split(/\r?\n/).filter(Boolean) : [];

  const SEP = "\x1f";
  const REC = "\x1e";
  const raw = execFileSync(
    "git",
    [
      "log",
      "--date=iso-strict",
      `--format=${REC}%H${SEP}%h${SEP}%ad${SEP}%an${SEP}%s`,
      "--shortstat",
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      maxBuffer: 20 * 1024 * 1024,
    }
  );

  const commits = [];
  for (const block of raw.split(REC)) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const lines = trimmed.split(/\r?\n/);
    const [hash, shortHash, isoDate, author, subject] = lines[0].split(SEP);
    if (!hash) continue;

    let filesChanged = 0;
    let insertions = 0;
    let deletions = 0;
    const statLine = lines.slice(1).find((l) => l.includes("file") && l.includes("changed"));
    if (statLine) {
      const f = statLine.match(/(\d+)\s+file/);
      const ins = statLine.match(/(\d+)\s+insertion/);
      const del = statLine.match(/(\d+)\s+deletion/);
      if (f) filesChanged = Number(f[1]);
      if (ins) insertions = Number(ins[1]);
      if (del) deletions = Number(del[1]);
    }

    const parsed = parseConventionalSubject(subject);
    const dateOnly = (isoDate || "").slice(0, 10);
    const month = (isoDate || "").slice(0, 7);

    commits.push({
      hash,
      shortHash,
      isoDate,
      date: dateOnly,
      month,
      author,
      subject,
      type: parsed.type,
      scope: parsed.scope,
      filesChanged,
      insertions,
      deletions,
    });
  }

  return { branch, dirtyFiles, commits };
}

function buildKanbanMarkdown(tasks, nowStr) {
  const byStatus = { in_progress: [], review: [], todo: [], done: [] };
  const byAgent = new Map();

  for (const t of tasks) {
    const st = byStatus[t.status] ? t.status : "todo";
    byStatus[st].push(t);
    const ag = t.agentId || "unassigned";
    if (!byAgent.has(ag)) byAgent.set(ag, { total: 0, done: 0, active: 0 });
    const stat = byAgent.get(ag);
    stat.total += 1;
    if (st === "done") stat.done += 1;
    else stat.active += 1;
  }

  const lines = [
    `# CompaZ 오피스 칸반 전체 아카이브`,
    "",
    `- **최종 갱신**: ${nowStr}`,
    `- **전체 태스크**: ${tasks.length}건 (진행 중 ${byStatus.in_progress.length} · 검수 ${byStatus.review.length} · 할 일 ${byStatus.todo.length} · 완료 ${byStatus.done.length})`,
    "",
    "## 에이전트별 요약",
    "",
    "| 에이전트 | 전체 | 진행/대기 | 완료 |",
    "| :--- | :---: | :---: | :---: |",
    ...[...byAgent.entries()]
      .sort((a, b) => b[1].total - a[1].total)
      .map(([ag, s]) => `| \`${ag}\` | ${s.total} | ${s.active} | ${s.done} |`),
    "",
  ];

  for (const statusKey of ["in_progress", "review", "todo", "done"]) {
    const list = byStatus[statusKey];
    lines.push(`## ${STATUS_LABELS[statusKey]} (${list.length}건)`, "");
    if (list.length === 0) {
      lines.push("- 없음", "");
      continue;
    }
    lines.push("| ID / 키 | 담당 | 권역 | 우선순위 | 제목 | 비고 | 갱신일 |");
    lines.push("| :--- | :--- | :--- | :---: | :--- | :--- | :--- |");
    for (const t of list) {
      const keyLabel = t.issueKey ? `${t.issueKey} (\`${t.id}\`)` : `\`${t.id || "-"}\``;
      const updated = (t.updatedAt || "").slice(0, 10) || "-";
      lines.push(
        `| ${mdEscape(keyLabel)} | \`${mdEscape(t.agentId || "-")}\` | \`${mdEscape(t.realmKey || "-")}\` | ${mdEscape(t.priority || "medium")} | ${mdEscape(t.title)} | ${mdEscape(t.notes || "")} | ${updated} |`
      );
    }
    lines.push("");
  }

  return `${lines.join("\n")}\n`;
}

function buildKanbanCsv(tasks) {
  const header = [
    "id",
    "issueKey",
    "status",
    "priority",
    "agentId",
    "realmKey",
    "issueType",
    "sprint",
    "title",
    "notes",
    "updatedAt",
  ];
  const rows = [header.join(",")];
  for (const t of tasks) {
    rows.push(
      [
        t.id,
        t.issueKey || "",
        t.status || "",
        t.priority || "",
        t.agentId || "",
        t.realmKey || "",
        t.issueType || "",
        t.sprint || "",
        t.title || "",
        t.notes || "",
        t.updatedAt || "",
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  return `\uFEFF${rows.join("\n")}\n`;
}

function buildGitMarkdown(git, nowStr) {
  const byType = new Map();
  for (const c of git.commits) {
    byType.set(c.type, (byType.get(c.type) || 0) + 1);
  }
  const oldest = git.commits.at(-1)?.date || "-";
  const newest = git.commits[0]?.date || "-";

  const lines = [
    `# CompaZ Git 전체 커밋 로그 아카이브`,
    "",
    `- **최종 갱신**: ${nowStr}`,
    `- **브랜치**: \`${git.branch}\` (워킹트리: ${git.dirtyFiles.length === 0 ? "clean" : `modified ${git.dirtyFiles.length}`})`,
    `- **총 커밋 수**: ${git.commits.length}건 (${oldest} ~ ${newest})`,
    "",
    "## 커밋 타입별 집계",
    "",
    "| 타입 | 건수 |",
    "| :--- | :---: |",
    ...[...byType.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => `| \`${type}\` | ${count} |`),
    "",
    "## 전체 커밋 목록",
    "",
    "| 날짜 | 해시 | 타입 | 범위 | 제목 | 변경 통계 | 작성자 |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
    ...git.commits.map((c) => {
      const stat = c.filesChanged
        ? `${c.filesChanged}f (+${c.insertions}/-${c.deletions})`
        : "-";
      return `| ${c.date} | \`${c.shortHash}\` | \`${c.type}\` | ${mdEscape(c.scope || "-")} | ${mdEscape(c.subject)} | ${stat} | ${mdEscape(c.author)} |`;
    }),
    "",
  ];
  return `${lines.join("\n")}\n`;
}

function buildGitCsv(git) {
  const header = [
    "hash",
    "shortHash",
    "isoDate",
    "date",
    "month",
    "author",
    "type",
    "scope",
    "subject",
    "filesChanged",
    "insertions",
    "deletions",
  ];
  const rows = [header.join(",")];
  for (const c of git.commits) {
    rows.push(
      [
        c.hash,
        c.shortHash,
        c.isoDate,
        c.date,
        c.month,
        c.author,
        c.type,
        c.scope,
        c.subject,
        c.filesChanged,
        c.insertions,
        c.deletions,
      ]
        .map(csvEscape)
        .join(",")
    );
  }
  return `\uFEFF${rows.join("\n")}\n`;
}

function buildMonthlyGitMarkdown(month, commits, nowStr) {
  const lines = [
    `# CompaZ Git 월별 변경 로그 (${month})`,
    "",
    `- **최종 갱신**: ${nowStr}`,
    `- **해당 월 커밋 수**: ${commits.length}건`,
    "",
    "| 날짜 | 해시 | 타입 | 제목 | 변경 통계 |",
    "| :--- | :--- | :--- | :--- | :--- |",
    ...commits.map((c) => {
      const stat = c.filesChanged
        ? `${c.filesChanged}f (+${c.insertions}/-${c.deletions})`
        : "-";
      return `| ${c.date} | \`${c.shortHash}\` | \`${c.type}\` | ${mdEscape(c.subject)} | ${stat} |`;
    }),
    "",
  ];
  return `${lines.join("\n")}\n`;
}

function readStoryboardSummary(repoRoot) {
  const matrixFile = path.join(
    repoRoot,
    "packages/registry/storyboard/09-implementation-matrix.md"
  );
  if (!fs.existsSync(matrixFile)) return null;
  const text = fs.readFileSync(matrixFile, "utf8");
  const open = (text.match(/🟢/g) || []).length;
  const partial = (text.match(/🟡/g) || []).length;
  const planned = (text.match(/⚪|🔴/g) || []).length;
  return { open, partial, planned, total: open + partial + planned };
}

export function exportOfficeArchive({
  repoRoot = REPO_ROOT,
  envFile = DEFAULT_ENV_FILE,
  harnessOk = null,
} = {}) {
  const paths = resolveOfficePaths(envFile);
  if (!paths.officeRoot) {
    return { ok: false, error: "COMPAZ_OFFICE_ROOT 경로를 확인할 수 없습니다." };
  }

  const now = new Date();
  const dateStr = getLocalDateStr(now);
  const timeStr = getLocalTimeStr(now);
  const nowStr = `${dateStr} ${timeStr}`;

  const { tasks } = readKanbanTasks(paths.boardFile, repoRoot);
  const git = readGitHistory(repoRoot);
  const storyboard = readStoryboardSummary(repoRoot);

  // 1) Kanban exports & daily snapshot
  const kanbanSnapshotPath = path.join(
    paths.kanbanSnapshotsDir,
    `${dateStr}-team-board.json`
  );
  writeJsonAtomic(kanbanSnapshotPath, {
    exportedAt: now.toISOString(),
    total: tasks.length,
    tasks,
  });
  writeFileAtomic(paths.kanbanMdFile, buildKanbanMarkdown(tasks, nowStr));
  writeFileAtomic(paths.kanbanCsvFile, buildKanbanCsv(tasks));

  // 2) Git full & monthly exports
  writeFileAtomic(paths.gitMdFile, buildGitMarkdown(git, nowStr));
  writeFileAtomic(paths.gitCsvFile, buildGitCsv(git));

  const byMonth = new Map();
  for (const c of git.commits) {
    const m = c.month || "unknown";
    if (!byMonth.has(m)) byMonth.set(m, []);
    byMonth.get(m).push(c);
  }
  const monthlyFiles = [];
  for (const [month, list] of byMonth.entries()) {
    const mPath = path.join(paths.gitMonthlyDir, `${month}-git-log.md`);
    writeFileAtomic(mPath, buildMonthlyGitMarkdown(month, list, nowStr));
    monthlyFiles.push(mPath);
  }

  // 3) Daily office snapshot
  const inProg = tasks.filter((t) => t.status === "in_progress");
  const review = tasks.filter((t) => t.status === "review");
  const todo = tasks.filter((t) => t.status === "todo");
  const done = tasks.filter((t) => t.status === "done");

  const snapshotPath = path.join(paths.dailyLogDir, `${dateStr}-office-snapshot.md`);
  const snapshotLines = [
    `# compazplay 개발팀 일일 작업 스냅샷 (${nowStr})`,
    "",
    `- **브랜치**: \`${git.branch}\` (${git.dirtyFiles.length === 0 ? "clean" : `modified ${git.dirtyFiles.length}`})`,
    ...(harnessOk !== null ? [`- **하네스**: ${harnessOk ? "PASS" : "CHECK"}`] : []),
    ...(storyboard
      ? [
          `- **스토리보드 매트릭스**: 운영 ${storyboard.open} · 부분 ${storyboard.partial} · 예정 ${storyboard.planned} (총 ${storyboard.total})`,
        ]
      : []),
    `- **칸반 현황**: 진행 ${inProg.length} · 검수 ${review.length} · 할 일 ${todo.length} · 완료 ${done.length} (총 ${tasks.length}건)`,
    `- **Git 누적 커밋**: ${git.commits.length}건`,
    "",
    "## 진행 중 / 검수 / 대기 업무",
    ...(inProg.length + review.length + todo.length === 0
      ? ["- 없음"]
      : [...inProg, ...review, ...todo].map(
          (t) =>
            `- **[${t.status}]** \`${t.agentId}\` (${t.realmKey || "all"}) — ${t.title}${t.notes ? ` · _${t.notes}_` : ""}`
        )),
    "",
    "## 최근 완료 업무 (최신 15건)",
    ...done
      .slice(0, 15)
      .map((t) => `- ✅ \`${t.agentId}\` (${t.realmKey || "all"}) — ${t.title}`),
    "",
    "## 최근 Git 커밋 (최신 15건)",
    ...git.commits
      .slice(0, 15)
      .map((c) => `- \`${c.shortHash}\` (${c.date}) ${c.subject}`),
    "",
  ];
  writeFileAtomic(snapshotPath, `${snapshotLines.join("\n")}\n`);

  // 4) Unified INDEX.md
  const indexLines = [
    `# CompaZ Office 기록물 인덱스 (Google Drive SSOT)`,
    "",
    `- **최종 동기화**: ${nowStr}`,
    `- **Drive 루트**: \`compazplay_office/\``,
    `- **칸반 총괄**: ${tasks.length}건 (진행 ${inProg.length} · 검수 ${review.length} · 할 일 ${todo.length} · 완료 ${done.length})`,
    `- **Git 총괄**: \`${git.branch}\` 브랜치 · 총 ${git.commits.length}커밋 (${byMonth.size}개월)`,
    "",
    "## 디렉터리 구성",
    "",
    "| 구분 | 경로 | 설명 |",
    "| :--- | :--- | :--- |",
    "| **칸반 원본 (SSOT)** | `kanban/team-board.json` | 오피스 대시보드·Discord 봇 실시간 원본 |",
    "| **칸반 문서/시트** | `kanban/kanban-all.md`, `kanban/kanban-all.csv` | 전체 업무 현황 표 및 스프레드시트 |",
    "| **칸반 일별 스냅샷** | `kanban/snapshots/YYYY-MM-DD-team-board.json` | 일자별 원본 보존본 |",
    "| **Git 전체 로그** | `git/git-log-full.md`, `git/git-log-full.csv` | 전체 커밋 이력 및 변경 통계 |",
    "| **Git 월별 로그** | `git/monthly/YYYY-MM-git-log.md` | 월별 변경 이력 리포트 |",
    "| **오피스 활동 로그 (SSOT)** | `log/office-activity.jsonl` | 오피스 이벤트 원본 스트림 |",
    "| **일일 스냅샷/로그** | `log/daily/YYYY-MM-DD-office-*.md` | 일별 작업 일지 및 스냅샷 |",
    "",
  ];
  writeFileAtomic(paths.indexFile, `${indexLines.join("\n")}\n`);

  return {
    ok: true,
    dateStr,
    nowStr,
    officeRoot: paths.officeRoot,
    filePath: snapshotPath,
    files: [
      kanbanSnapshotPath,
      paths.kanbanMdFile,
      paths.kanbanCsvFile,
      paths.gitMdFile,
      paths.gitCsvFile,
      ...monthlyFiles,
      snapshotPath,
      paths.indexFile,
    ],
    stats: {
      tasksTotal: tasks.length,
      inProgress: inProg.length,
      review: review.length,
      todo: todo.length,
      done: done.length,
      commitsTotal: git.commits.length,
      monthsCount: byMonth.size,
    },
  };
}

// CLI execution
const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isMain) {
  const result = exportOfficeArchive();
  if (!result.ok) {
    console.error(`[office:export] 실패: ${result.error}`);
    process.exit(1);
  }
  console.log(`[office:export] 완료 (${result.nowStr})`);
  console.log(`  - Drive 루트: ${result.officeRoot}`);
  console.log(
    `  - 칸반: 총 ${result.stats.tasksTotal}건 (진행 ${result.stats.inProgress} · 검수 ${result.stats.review} · 할 일 ${result.stats.todo} · 완료 ${result.stats.done})`
  );
  console.log(
    `  - Git: 총 ${result.stats.commitsTotal}커밋 (${result.stats.monthsCount}개월)`
  );
  console.log(`  - 갱신 파일 (${result.files.length}개):`);
  for (const f of result.files) {
    console.log(`    · ${path.relative(result.officeRoot, f)}`);
  }
}

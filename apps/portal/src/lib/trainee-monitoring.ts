export type Ping9SectorKey =
  | "basics"
  | "switch"
  | "routing"
  | "services"
  | "security"
  | "layers";

export interface Ping9SectorDef {
  readonly key: Ping9SectorKey;
  readonly label: string;
  readonly shortLabel: string;
  readonly code: string;
  readonly totalLessons: number;
}

export const PING9_SECTORS: readonly Ping9SectorDef[] = [
  { key: "basics", label: "기초 등대 관측소", shortLabel: "기초", code: "N1–N2", totalLessons: 8 },
  { key: "switch", label: "스위치 빙하항", shortLabel: "스위치", code: "N3–N4", totalLessons: 8 },
  { key: "routing", label: "라우팅 설산 능선", shortLabel: "라우팅", code: "N5–N7", totalLessons: 15 },
  { key: "services", label: "극지 서비스 기지", shortLabel: "서비스", code: "N8–N9", totalLessons: 8 },
  { key: "security", label: "빙벽 보안 요새", shortLabel: "보안", code: "N10–N12", totalLessons: 21 },
  { key: "layers", label: "오로라 계층 탑", shortLabel: "계층", code: "L1–L7·P1", totalLessons: 17 },
] as const;

export const PING9_TOTAL_LESSONS = PING9_SECTORS.reduce((sum, s) => sum + s.totalLessons, 0);

export function classifyPing9LessonSector(lessonId: string): Ping9SectorKey {
  const id = lessonId.trim().toLowerCase();
  if (id.startsWith("n1-") || id.startsWith("n2-")) return "basics";
  if (id.startsWith("n3-") || id.startsWith("n4-")) return "switch";
  if (
    id.startsWith("n5-") ||
    id.startsWith("n6-") ||
    id.startsWith("n7-") ||
    id.startsWith("q1-")
  ) {
    return "routing";
  }
  if (id.startsWith("n8-") || id.startsWith("n9-")) return "services";
  if (id.startsWith("n10-") || id.startsWith("n11-") || id.startsWith("n12-")) return "security";
  return "layers";
}

export interface RawTraineeUser {
  user_id: string;
  display_name: string;
  email: string;
  role: string;
}

export interface RawClassRow {
  id: string;
  name: string;
  join_code: string;
}

export interface RawClassMemberRow {
  class_id: string;
  user_id: string;
  display_name?: string | null;
}

export interface RawAssignmentRow {
  id: string;
  class_id: string;
  lesson_id: string;
  due_at: string | null;
}

export interface RawProgressRow {
  user_id: string;
  lesson_id: string;
  passed_at: string;
}

export interface RawAttemptRow {
  user_id: string;
  lesson_id: string;
  ok: boolean;
  failed_checks: unknown;
  created_at: string;
}

export interface RawAccessLogRow {
  user_id: string;
  accessed_at: string;
}

export type TraineeStatus = "active" | "overdue" | "stuck" | "inactive" | "not_started";

export const TRAINEE_STATUS_LABELS: Record<TraineeStatus, string> = {
  active: "순항 중",
  overdue: "과제 지연",
  stuck: "실습 정체",
  inactive: "장기 미접속",
  not_started: "미시작",
};

export interface SectorProgressItem {
  key: Ping9SectorKey;
  shortLabel: string;
  label: string;
  code: string;
  done: number;
  total: number;
  percent: number;
}

export interface StuckLessonDiagnostic {
  lessonId: string;
  sectorKey: Ping9SectorKey;
  failCount: number;
  lastAttemptAt: string;
  topFailedChecks: string[];
}

export interface TraineeAssignmentDetail {
  id: string;
  className: string;
  lessonId: string;
  dueAt: string | null;
  done: boolean;
  overdue: boolean;
}

export interface TraineeMonitoringRow {
  userId: string;
  displayName: string;
  email: string;
  role: string;
  classIds: string[];
  classNames: string[];
  ping9PassedCount: number;
  ping9TotalLessons: number;
  ping9Percent: number;
  sectorProgress: SectorProgressItem[];
  attemptCount: number;
  failedAttemptCount: number;
  successRate: number | null;
  stuckLessons: StuckLessonDiagnostic[];
  assignmentTotal: number;
  assignmentDone: number;
  assignmentOverdue: number;
  assignments: TraineeAssignmentDetail[];
  streakDays: number;
  lastActiveAt: string | null;
  daysSinceActive: number | null;
  portalVisitCount: number;
  recentPassed: Array<{ lessonId: string; passedAt: string; sectorKey: Ping9SectorKey }>;
  status: TraineeStatus;
}

export interface TraineeMonitoringSummary {
  totalTrainees: number;
  activeLast7d: number;
  avgPing9Percent: number;
  attentionCount: number;
  overdueCount: number;
  stuckCount: number;
  inactiveCount: number;
}

function extractFailedCheckLabels(raw: unknown): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    const out: string[] = [];
    for (const item of raw) {
      if (typeof item === "string" && item.trim()) {
        out.push(item.trim());
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const label =
          (typeof rec.label === "string" && rec.label.trim()) ||
          (typeof rec.message === "string" && rec.message.trim()) ||
          (typeof rec.kind === "string" && rec.kind.trim()) ||
          (typeof rec.id === "string" && rec.id.trim());
        if (label) out.push(label);
      }
    }
    return out;
  }
  if (typeof raw === "string" && raw.trim()) {
    return [raw.trim()];
  }
  return [];
}

function computeStreakDays(isoDates: string[]): number {
  const days = new Set(isoDates.map((iso) => iso.slice(0, 10)).filter((d) => d.length === 10));
  if (days.size === 0) return 0;
  const latest = Array.from(days).sort().at(-1)!;
  let count = 0;
  const cursor = new Date(`${latest}T00:00:00Z`);
  while (days.has(cursor.toISOString().slice(0, 10))) {
    count += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return count;
}

export function buildTraineeMonitoringRows(
  input: {
    users: RawTraineeUser[];
    classes: RawClassRow[];
    classMembers: RawClassMemberRow[];
    assignments: RawAssignmentRow[];
    progress: RawProgressRow[];
    attempts: RawAttemptRow[];
    accessLogs: RawAccessLogRow[];
  },
  nowMs = Date.now()
): TraineeMonitoringRow[] {
  const classNameById = new Map<string, string>(input.classes.map((c) => [c.id, c.name]));

  // Merge user roster from admin_users + class_members + progress
  const roster = new Map<string, RawTraineeUser>();
  for (const u of input.users) {
    if (!u.user_id) continue;
    // Focus monitoring table on students (keep teacher/admin only if they are in class_members or have progress)
    if (u.role === "student") {
      roster.set(u.user_id, u);
    }
  }
  for (const m of input.classMembers) {
    if (!m.user_id) continue;
    if (!roster.has(m.user_id)) {
      const fromAll = input.users.find((u) => u.user_id === m.user_id);
      roster.set(m.user_id, {
        user_id: m.user_id,
        display_name:
          m.display_name?.trim() ||
          fromAll?.display_name ||
          `교육생 (${m.user_id.slice(0, 8)})`,
        email: fromAll?.email ?? "",
        role: fromAll?.role ?? "student",
      });
    } else if (m.display_name?.trim()) {
      const cur = roster.get(m.user_id)!;
      if (!cur.display_name || cur.display_name.startsWith("교육생")) {
        cur.display_name = m.display_name.trim();
      }
    }
  }
  for (const p of input.progress) {
    if (!p.user_id || roster.has(p.user_id)) continue;
    const fromAll = input.users.find((u) => u.user_id === p.user_id);
    if (fromAll && (fromAll.role === "admin" || fromAll.role === "teacher")) continue;
    roster.set(p.user_id, {
      user_id: p.user_id,
      display_name: fromAll?.display_name || `교육생 (${p.user_id.slice(0, 8)})`,
      email: fromAll?.email ?? "",
      role: fromAll?.role ?? "student",
    });
  }

  const classesByUser = new Map<string, Set<string>>();
  for (const m of input.classMembers) {
    const set = classesByUser.get(m.user_id) ?? new Set<string>();
    set.add(m.class_id);
    classesByUser.set(m.user_id, set);
  }

  const assignmentsByClass = new Map<string, RawAssignmentRow[]>();
  for (const a of input.assignments) {
    const list = assignmentsByClass.get(a.class_id) ?? [];
    list.push(a);
    assignmentsByClass.set(a.class_id, list);
  }

  const progressByUser = new Map<string, RawProgressRow[]>();
  for (const p of input.progress) {
    const list = progressByUser.get(p.user_id) ?? [];
    list.push(p);
    progressByUser.set(p.user_id, list);
  }

  const attemptsByUser = new Map<string, RawAttemptRow[]>();
  for (const att of input.attempts) {
    const list = attemptsByUser.get(att.user_id) ?? [];
    list.push(att);
    attemptsByUser.set(att.user_id, list);
  }

  const visitsByUser = new Map<string, RawAccessLogRow[]>();
  for (const log of input.accessLogs) {
    const list = visitsByUser.get(log.user_id) ?? [];
    list.push(log);
    visitsByUser.set(log.user_id, list);
  }

  const rows: TraineeMonitoringRow[] = [];

  for (const user of roster.values()) {
    const userProgress = progressByUser.get(user.user_id) ?? [];
    const passedSet = new Set(userProgress.map((p) => p.lesson_id));
    const userAttempts = attemptsByUser.get(user.user_id) ?? [];
    const userVisits = visitsByUser.get(user.user_id) ?? [];
    const userClassIds = Array.from(classesByUser.get(user.user_id) ?? []);
    const userClassNames = userClassIds
      .map((cid) => classNameById.get(cid))
      .filter((n): n is string => Boolean(n));

    // Sector breakdown
    const countBySector = new Map<Ping9SectorKey, number>();
    for (const lessonId of passedSet) {
      const sector = classifyPing9LessonSector(lessonId);
      countBySector.set(sector, (countBySector.get(sector) ?? 0) + 1);
    }

    const sectorProgress: SectorProgressItem[] = PING9_SECTORS.map((sec) => {
      const done = Math.min(sec.totalLessons, countBySector.get(sec.key) ?? 0);
      return {
        key: sec.key,
        shortLabel: sec.shortLabel,
        label: sec.label,
        code: sec.code,
        done,
        total: sec.totalLessons,
        percent: sec.totalLessons > 0 ? Math.round((done / sec.totalLessons) * 100) : 0,
      };
    });

    const ping9PassedCount = passedSet.size;
    const ping9Percent = Math.min(
      100,
      Math.round((ping9PassedCount / Math.max(1, PING9_TOTAL_LESSONS)) * 100)
    );

    // Attempts & stuck lesson diagnostics
    const attemptCount = userAttempts.length;
    const failedAttempts = userAttempts.filter((a) => !a.ok);
    const failedAttemptCount = failedAttempts.length;
    const successRate =
      attemptCount > 0
        ? Math.round(((attemptCount - failedAttemptCount) / attemptCount) * 100)
        : null;

    const failByLesson = new Map<
      string,
      { count: number; lastAt: string; checks: Map<string, number> }
    >();
    for (const att of failedAttempts) {
      if (passedSet.has(att.lesson_id)) continue;
      const cur = failByLesson.get(att.lesson_id) ?? {
        count: 0,
        lastAt: att.created_at,
        checks: new Map<string, number>(),
      };
      cur.count += 1;
      if (att.created_at > cur.lastAt) cur.lastAt = att.created_at;
      for (const label of extractFailedCheckLabels(att.failed_checks)) {
        cur.checks.set(label, (cur.checks.get(label) ?? 0) + 1);
      }
      failByLesson.set(att.lesson_id, cur);
    }

    const stuckLessons: StuckLessonDiagnostic[] = Array.from(failByLesson.entries())
      .filter(([, info]) => info.count >= 3)
      .map(([lessonId, info]) => ({
        lessonId,
        sectorKey: classifyPing9LessonSector(lessonId),
        failCount: info.count,
        lastAttemptAt: info.lastAt,
        topFailedChecks: Array.from(info.checks.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3)
          .map(([label]) => label),
      }))
      .sort((a, b) => b.failCount - a.failCount);

    // Class assignments
    const assignments: TraineeAssignmentDetail[] = [];
    for (const cid of userClassIds) {
      const cName = classNameById.get(cid) ?? "소속 반";
      for (const a of assignmentsByClass.get(cid) ?? []) {
        const done = passedSet.has(a.lesson_id);
        const dueMs = a.due_at ? Date.parse(a.due_at) : NaN;
        const overdue = !done && Number.isFinite(dueMs) && dueMs < nowMs;
        assignments.push({
          id: a.id,
          className: cName,
          lessonId: a.lesson_id,
          dueAt: a.due_at,
          done,
          overdue,
        });
      }
    }

    const assignmentTotal = assignments.length;
    const assignmentDone = assignments.filter((a) => a.done).length;
    const assignmentOverdue = assignments.filter((a) => a.overdue).length;

    // Activity recency & streak
    const activityTimestamps = [
      ...userProgress.map((p) => p.passed_at),
      ...userAttempts.map((a) => a.created_at),
      ...userVisits.map((v) => v.accessed_at),
    ].filter(Boolean);
    activityTimestamps.sort();
    const lastActiveAt = activityTimestamps.at(-1) ?? null;
    const daysSinceActive =
      lastActiveAt !== null
        ? Math.max(0, Math.floor((nowMs - Date.parse(lastActiveAt)) / 86_400_000))
        : null;

    const streakDays = computeStreakDays(userProgress.map((p) => p.passed_at));

    let status: TraineeStatus = "active";
    if (assignmentOverdue > 0) {
      status = "overdue";
    } else if (stuckLessons.length > 0) {
      status = "stuck";
    } else if (ping9PassedCount === 0 && attemptCount === 0) {
      status = "not_started";
    } else if (daysSinceActive !== null && daysSinceActive >= 7) {
      status = "inactive";
    }

    const recentPassed = [...userProgress]
      .sort((a, b) => (b.passed_at > a.passed_at ? 1 : -1))
      .slice(0, 10)
      .map((p) => ({
        lessonId: p.lesson_id,
        passedAt: p.passed_at,
        sectorKey: classifyPing9LessonSector(p.lesson_id),
      }));

    rows.push({
      userId: user.user_id,
      displayName: user.display_name,
      email: user.email,
      role: user.role,
      classIds: userClassIds,
      classNames: userClassNames,
      ping9PassedCount,
      ping9TotalLessons: PING9_TOTAL_LESSONS,
      ping9Percent,
      sectorProgress,
      attemptCount,
      failedAttemptCount,
      successRate,
      stuckLessons,
      assignmentTotal,
      assignmentDone,
      assignmentOverdue,
      assignments,
      streakDays,
      lastActiveAt,
      daysSinceActive,
      portalVisitCount: userVisits.length,
      recentPassed,
      status,
    });
  }

  // Prioritize attention-needed trainees at the top, then sort by progress desc
  const statusPriority: Record<TraineeStatus, number> = {
    overdue: 0,
    stuck: 1,
    inactive: 2,
    not_started: 3,
    active: 4,
  };
  return rows.sort(
    (a, b) =>
      statusPriority[a.status] - statusPriority[b.status] ||
      b.ping9PassedCount - a.ping9PassedCount ||
      a.displayName.localeCompare(b.displayName, "ko")
  );
}

export function computeMonitoringSummary(
  rows: readonly TraineeMonitoringRow[]
): TraineeMonitoringSummary {
  const totalTrainees = rows.length;
  const activeLast7d = rows.filter(
    (r) => r.daysSinceActive !== null && r.daysSinceActive <= 7
  ).length;
  const avgPing9Percent =
    totalTrainees > 0
      ? Math.round(rows.reduce((sum, r) => sum + r.ping9Percent, 0) / totalTrainees)
      : 0;
  const overdueCount = rows.filter((r) => r.status === "overdue").length;
  const stuckCount = rows.filter((r) => r.status === "stuck").length;
  const inactiveCount = rows.filter(
    (r) => r.status === "inactive" || r.status === "not_started"
  ).length;
  const attentionCount = overdueCount + stuckCount + inactiveCount;

  return {
    totalTrainees,
    activeLast7d,
    avgPing9Percent,
    attentionCount,
    overdueCount,
    stuckCount,
    inactiveCount,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeTraineesCsv(rows: readonly TraineeMonitoringRow[]): string {
  const header = [
    "이름",
    "이메일",
    "소속 반",
    "상태",
    "Ping9 통과",
    "Ping9 진도율(%)",
    "과제 완료",
    "과제 지연",
    "시도 성공률(%)",
    "정체 레슨 수",
    "연속 학습(일)",
    "최근 활동일",
  ];
  const lines = [header.map(escapeCsvCell).join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.displayName,
        r.email,
        r.classNames.join(" / ") || "-",
        TRAINEE_STATUS_LABELS[r.status],
        `${r.ping9PassedCount}/${r.ping9TotalLessons}`,
        r.ping9Percent,
        `${r.assignmentDone}/${r.assignmentTotal}`,
        r.assignmentOverdue,
        r.successRate ?? "-",
        r.stuckLessons.length,
        r.streakDays,
        r.lastActiveAt ? r.lastActiveAt.slice(0, 10) : "-",
      ]
        .map(escapeCsvCell)
        .join(",")
    );
  }
  return `\uFEFF${lines.join("\n")}`;
}

export function buildDraftMonitoringData(): {
  rows: TraineeMonitoringRow[];
  classes: RawClassRow[];
} {
  const now = Date.now();
  const isoAgo = (days: number) => new Date(now - days * 86_400_000).toISOString();
  const classes: RawClassRow[] = [
    { id: "draft-cls-1", name: "네트워크 실전 1기", join_code: "NET101" },
    { id: "draft-cls-2", name: "클라우드 인프라 2기", join_code: "CLD202" },
  ];
  const rows = buildTraineeMonitoringRows(
    {
      classes,
      users: [
        { user_id: "u1", display_name: "김탐험", email: "kim@compazplay.com", role: "student" },
        { user_id: "u2", display_name: "이패킷", email: "lee@compazplay.com", role: "student" },
        { user_id: "u3", display_name: "박라우터", email: "park@compazplay.com", role: "student" },
      ],
      classMembers: [
        { class_id: "draft-cls-1", user_id: "u1", display_name: "김탐험" },
        { class_id: "draft-cls-1", user_id: "u2", display_name: "이패킷" },
        { class_id: "draft-cls-2", user_id: "u3", display_name: "박라우터" },
      ],
      assignments: [
        { id: "a1", class_id: "draft-cls-1", lesson_id: "n5-subnet-quad", due_at: isoAgo(1) },
        { id: "a2", class_id: "draft-cls-1", lesson_id: "n3-vlan-split", due_at: isoAgo(-3) },
      ],
      progress: [
        { user_id: "u1", lesson_id: "n1-echo-reply", passed_at: isoAgo(2) },
        { user_id: "u1", lesson_id: "n2-arp-neighbor", passed_at: isoAgo(1) },
        { user_id: "u1", lesson_id: "n3-vlan-split", passed_at: isoAgo(0) },
        { user_id: "u1", lesson_id: "n5-subnet-quad", passed_at: isoAgo(0) },
        { user_id: "u2", lesson_id: "n1-echo-reply", passed_at: isoAgo(5) },
        { user_id: "u3", lesson_id: "n1-echo-reply", passed_at: isoAgo(11) },
      ],
      attempts: [
        {
          user_id: "u2",
          lesson_id: "n3-vlan-split",
          ok: false,
          failed_checks: ["트렁크 포트 허용 VLAN 불일치", "PC1→PC3 Ping 실패"],
          created_at: isoAgo(1),
        },
        {
          user_id: "u2",
          lesson_id: "n3-vlan-split",
          ok: false,
          failed_checks: ["트렁크 포트 허용 VLAN 불일치"],
          created_at: isoAgo(1),
        },
        {
          user_id: "u2",
          lesson_id: "n3-vlan-split",
          ok: false,
          failed_checks: ["트렁크 포트 허용 VLAN 불일치"],
          created_at: isoAgo(0),
        },
      ],
      accessLogs: [
        { user_id: "u1", accessed_at: isoAgo(0) },
        { user_id: "u2", accessed_at: isoAgo(1) },
      ],
    },
    now
  );
  return { rows, classes };
}

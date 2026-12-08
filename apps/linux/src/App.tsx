import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookMarked,
  Compass,
  LogOut,
  Menu,
  Moon,
  PanelRight,
  ShieldCheck,
  Sun,
  Terminal,
  Wrench,
  X,
} from 'lucide-react';
import { ALL_MISSIONS, CURRICULUM } from './data/curriculum';
import { createInitialShellState } from './engine/state';
import { executeLine } from './engine/shell';
import { EditorSession, Mission, ShellState } from './engine/types';
import { writeFileAt } from './engine/vfs';
import { useCompazplayAuth } from './hooks/useCompazplayAuth';
import {
  fetchLinuxRealmPolicy,
  isSafeResourceUrl,
  type SubdomainRealmPolicy,
} from './lib/realm-gate';
import { CompassLogo } from './components/CompassLogo';
import { PortalSsoGate } from './components/PortalSsoGate';
import { CurriculumSidebar } from './components/CurriculumSidebar';
import { MissionGuide } from './components/MissionGuide';
import { TerminalEntry, TerminalPane } from './components/TerminalPane';
import { StateInspector } from './components/StateInspector';
import { CheatsheetView } from './components/CheatsheetView';
import { VisualToolsView } from './components/VisualToolsView';

type AppMode = 'lab' | 'sandbox' | 'cheatsheet' | 'tools';

const STORAGE_COMPLETED_KEY = 'yundo_linux_completed_v1';
const STORAGE_ACTIVE_KEY = 'yundo_linux_active_mission_v1';
const STORAGE_THEME_KEY = 'compazplay_theme_v1';

function buildMissionState(mission: Mission): ShellState {
  const st = createInitialShellState('/home/yundo');
  if (mission.setup) {
    mission.setup(st);
  }
  return st;
}

export function App() {
  const auth = useCompazplayAuth();
  const [mode, setMode] = useState<AppMode>('lab');
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);
  const [showInspector, setShowInspector] = useState(true);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const progressStorageKey = auth.user
    ? `${STORAGE_COMPLETED_KEY}_${auth.user.id}`
    : STORAGE_COMPLETED_KEY;

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_COMPLETED_KEY);
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // ignore storage errors
    }
    return new Set();
  });
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutSaving, setLogoutSaving] = useState(false);
  const [realmPolicy, setRealmPolicy] = useState<SubdomainRealmPolicy>({
    accessible: true,
    noticeBanner: null,
    hiddenUnitKeys: [],
    units: [],
  });

  useEffect(() => {
    let active = true;
    void fetchLinuxRealmPolicy().then((policy) => {
      if (active) setRealmPolicy(policy);
    });
    return () => {
      active = false;
    };
  }, [auth.user?.id]);

  const visibleChapters = useMemo(() => {
    if (realmPolicy.hiddenUnitKeys.length === 0) return CURRICULUM;
    const filtered = CURRICULUM.filter(
      (ch) => !realmPolicy.hiddenUnitKeys.includes(ch.id),
    );
    return filtered.length > 0 ? filtered : CURRICULUM;
  }, [realmPolicy.hiddenUnitKeys]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(progressStorageKey);
      if (raw) {
        setCompletedIds(new Set(JSON.parse(raw) as string[]));
      } else if (auth.user) {
        setCompletedIds(new Set());
      }
    } catch {
      // ignore
    }
  }, [progressStorageKey, auth.user]);

  const [activeMissionId, setActiveMissionId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (saved && ALL_MISSIONS.some((m) => m.id === saved)) return saved;
    } catch {
      // ignore
    }
    return ALL_MISSIONS[0].id;
  });

  const activeMissionIndex = useMemo(
    () => Math.max(0, ALL_MISSIONS.findIndex((m) => m.id === activeMissionId)),
    [activeMissionId],
  );
  const activeMission = ALL_MISSIONS[activeMissionIndex];
  const activeChapter = useMemo(
    () => CURRICULUM.find((c) => c.id === activeMission.chapterId) ?? CURRICULUM[0],
    [activeMission.chapterId],
  );

  const activeChapterOverride = useMemo(() => {
    const unit = realmPolicy.units.find(
      (u) => u.unit_key === activeChapter.id && u.effective_visible !== false,
    );
    const payload = unit?.payload;
    const notice =
      typeof payload?.notice === 'string' && payload.notice.trim().length > 0
        ? payload.notice.trim()
        : null;
    const resourceUrl = isSafeResourceUrl(payload?.resourceUrl)
      ? payload.resourceUrl.trim()
      : null;
    const resourceLabel =
      typeof payload?.resourceLabel === 'string' && payload.resourceLabel.trim().length > 0
        ? payload.resourceLabel.trim()
        : `${activeChapter.region} 참고 자료`;
    return { notice, resourceUrl, resourceLabel };
  }, [realmPolicy.units, activeChapter.id, activeChapter.region]);

  const visibleGuideUnits = useMemo(
    () =>
      realmPolicy.units
        .filter(
          (u) =>
            u.unit_type === 'guide' &&
            u.effective_visible !== false &&
            isSafeResourceUrl(u.payload?.resourceUrl),
        )
        .map((u) => ({
          unitKey: u.unit_key,
          title: u.title,
          summary: u.summary ?? null,
          resourceUrl: (u.payload?.resourceUrl as string).trim(),
        })),
    [realmPolicy.units],
  );

  const hasRealmNoticeBar = Boolean(
    realmPolicy.noticeBanner ||
      activeChapterOverride.notice ||
      activeChapterOverride.resourceUrl ||
      visibleGuideUnits.length > 0,
  );

  // Lab terminal state
  const labStateRef = useRef<ShellState>(buildMissionState(activeMission));
  const [, setLabTick] = useState(0);
  const [labEntries, setLabEntries] = useState<TerminalEntry[]>([]);
  const [labEditor, setLabEditor] = useState<EditorSession | null>(null);
  const entryIdRef = useRef(1);

  // Free Sandbox terminal state
  const sandboxStateRef = useRef<ShellState>(createInitialShellState('/home/yundo/workspace'));
  const [, setSandboxTick] = useState(0);
  const [sandboxEntries, setSandboxEntries] = useState<TerminalEntry[]>([]);
  const [sandboxEditor, setSandboxEditor] = useState<EditorSession | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(progressStorageKey, JSON.stringify(Array.from(completedIds)));
    } catch {
      // ignore
    }
  }, [completedIds, progressStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeMissionId);
    } catch {
      // ignore
    }
  }, [activeMissionId]);

  const loadMission = useCallback((missionId: string) => {
    const target = ALL_MISSIONS.find((m) => m.id === missionId);
    if (!target) return;
    setActiveMissionId(missionId);
    labStateRef.current = buildMissionState(target);
    setLabEntries([]);
    setLabEditor(null);
    setLabTick((t) => t + 1);
    setShowMobileSidebar(false);
    setMode('lab');
  }, []);

  const checkMissionCompletion = useCallback((state: ShellState, mission: Mission) => {
    const allPassed = mission.checks.every((c) => c.check(state));
    if (allPassed) {
      setCompletedIds((prev) => {
        if (prev.has(mission.id)) return prev;
        const next = new Set(prev);
        next.add(mission.id);
        return next;
      });
    }
  }, []);

  const handleLabExecute = useCallback(
    (cmd: string) => {
      const st = labStateRef.current;
      const beforeCwd = st.cwd;
      const beforeUser = st.user;
      const res = executeLine(cmd, st, true);

      if (res.clearScreen) {
        setLabEntries([]);
      } else {
        setLabEntries((prev) => [
          ...prev,
          {
            id: entryIdRef.current++,
            cwd: beforeCwd,
            user: beforeUser,
            hostname: st.hostname,
            command: cmd,
            stdout: res.stdout,
            stderr: res.stderr,
            exitCode: res.exitCode,
          },
        ]);
      }

      if (res.openEditor) {
        setLabEditor(res.openEditor);
      }

      checkMissionCompletion(st, activeMission);
      setLabTick((t) => t + 1);
    },
    [activeMission, checkMissionCompletion],
  );

  const handleLabReset = useCallback(() => {
    labStateRef.current = buildMissionState(activeMission);
    setLabEntries([]);
    setLabEditor(null);
    setLabTick((t) => t + 1);
  }, [activeMission]);

  const handleLabSaveEditor = useCallback(
    (filePath: string, content: string) => {
      const st = labStateRef.current;
      const normalizedContent = content.endsWith('\n') || !content ? content : content + '\n';
      writeFileAt(st.fs, filePath, normalizedContent, { owner: st.user, group: st.group });
      setLabEditor(null);
      setLabEntries((prev) => [
        ...prev,
        {
          id: entryIdRef.current++,
          cwd: st.cwd,
          user: st.user,
          hostname: st.hostname,
          command: `[편집기 저장] ${filePath}`,
          stdout: `저장 완료 (${normalizedContent.split('\n').length - 1}줄 기록됨)\n`,
          stderr: '',
          exitCode: 0,
        },
      ]);
      checkMissionCompletion(st, activeMission);
      setLabTick((t) => t + 1);
    },
    [activeMission, checkMissionCompletion],
  );

  const handleSandboxExecute = useCallback((cmd: string) => {
    const st = sandboxStateRef.current;
    const beforeCwd = st.cwd;
    const beforeUser = st.user;
    const res = executeLine(cmd, st, true);

    if (res.clearScreen) {
      setSandboxEntries([]);
    } else {
      setSandboxEntries((prev) => [
        ...prev,
        {
          id: entryIdRef.current++,
          cwd: beforeCwd,
          user: beforeUser,
          hostname: st.hostname,
          command: cmd,
          stdout: res.stdout,
          stderr: res.stderr,
          exitCode: res.exitCode,
        },
      ]);
    }

    if (res.openEditor) {
      setSandboxEditor(res.openEditor);
    }
    setSandboxTick((t) => t + 1);
  }, []);

  const handleSandboxReset = useCallback(() => {
    sandboxStateRef.current = createInitialShellState('/home/yundo/workspace');
    setSandboxEntries([]);
    setSandboxEditor(null);
    setSandboxTick((t) => t + 1);
  }, []);

  const handleSandboxSaveEditor = useCallback((filePath: string, content: string) => {
    const st = sandboxStateRef.current;
    const normalizedContent = content.endsWith('\n') || !content ? content : content + '\n';
    writeFileAt(st.fs, filePath, normalizedContent, { owner: st.user, group: st.group });
    setSandboxEditor(null);
    setSandboxEntries((prev) => [
      ...prev,
      {
        id: entryIdRef.current++,
        cwd: st.cwd,
        user: st.user,
        hostname: st.hostname,
        command: `[편집기 저장] ${filePath}`,
        stdout: `저장 완료 (${normalizedContent.split('\n').length - 1}줄 기록됨)\n`,
        stderr: '',
        exitCode: 0,
      },
    ]);
    setSandboxTick((t) => t + 1);
  }, []);

  const handleTryInSandbox = useCallback(
    (cmd: string) => {
      setMode('sandbox');
      setTimeout(() => {
        handleSandboxExecute(cmd);
      }, 40);
    },
    [handleSandboxExecute],
  );

  const handleResetAllProgress = () => {
    if (window.confirm('모든 학습 항로 완료 기록을 초기화하시겠습니까?')) {
      setCompletedIds(new Set());
      loadMission(ALL_MISSIONS[0].id);
    }
  };

  const completedCount = completedIds.size;
  const totalCount = ALL_MISSIONS.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  if (
    auth.status === 'loading' ||
    auth.status === 'unauthenticated' ||
    auth.status === 'misconfigured'
  ) {
    if (!realmPolicy.accessible) {
    return (
      <div className="min-h-screen bg-[#15100c] text-[#f5efe3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#d4a657]/50 bg-[#1e1712] p-6 text-center space-y-4 shadow-2xl">
          <CompassLogo className="w-12 h-12 mx-auto" />
          <h1 className="text-xl font-bold text-[#f0c97a]">
            쉘리아 리눅스 권역이 현재 제한되어 있습니다
          </h1>
          <p className="text-xs leading-relaxed text-[#c9bba5]">
            {realmPolicy.noticeBanner ||
              '총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.'}
          </p>
          <a
            href="https://www.compazplay.com"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a] bg-[#8b5e24]/60 px-4 py-2 text-xs font-bold text-[#fffaf0]"
          >
            컴파즈 세계 지도로 돌아가기
          </a>
        </div>
      </div>
    );
  }

  return (
      <PortalSsoGate
        status={auth.status}
        portalUrl={auth.portalUrl}
        portalLoginUrl={auth.portalLoginUrl}
      />
    );
  }

  if (!realmPolicy.accessible) {
    return (
      <div className="min-h-screen bg-[#15100c] text-[#f5efe3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#d4a657]/50 bg-[#1e1712] p-6 text-center space-y-4 shadow-2xl">
          <CompassLogo className="w-12 h-12 mx-auto" />
          <h1 className="text-xl font-bold text-[#f0c97a]">
            쉘리아 리눅스 권역이 현재 제한되어 있습니다
          </h1>
          <p className="text-xs leading-relaxed text-[#c9bba5]">
            {realmPolicy.noticeBanner ||
              '총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.'}
          </p>
          <a
            href="https://www.compazplay.com"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a] bg-[#8b5e24]/60 px-4 py-2 text-xs font-bold text-[#fffaf0]"
          >
            컴파즈 세계 지도로 돌아가기
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[var(--bg)] text-[var(--fg)]">
      {/* Top Portal Navigation Header (compazplay 80% shared bar) */}
      <header className="flex h-15 shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4">
        <div className="flex items-center gap-3">
          {mode === 'lab' && (
            <button
              type="button"
              onClick={() => setShowMobileSidebar((v) => !v)}
              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-[var(--fg)] transition hover:border-[var(--primary)] lg:hidden"
              aria-label="학습 항로 열기"
            >
              {showMobileSidebar ? (
                <X className="h-4 w-4" strokeWidth={1.75} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>
          )}
          <a
            href={auth.portalUrl}
            title="compazplay 메인 포털로 돌아가기"
            aria-label="compazplay 메인 포털로 돌아가기"
            className="flex items-center gap-2.5 rounded-xl transition hover:opacity-85"
          >
            <CompassLogo className="h-9 w-9 shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold tracking-tight text-[var(--fg)]">
                  compazplay
                </span>
                <span className="rounded-full bg-[var(--patina)]/14 px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--patina)]">
                  쉘리아 대륙
                </span>
              </div>
              <div className="hidden text-[11px] text-[var(--fg-muted)] md:block">
                쉘리아 대륙 리눅스 기초 항로 · 10개 거점 {totalCount}단계 실습
              </div>
            </div>
          </a>
        </div>

        {/* Mode Navigation Tabs */}
        <nav className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
          {[
            { id: 'lab' as const, label: '학습 항로', icon: Compass },
            { id: 'sandbox' as const, label: '자유 콘솔', icon: Terminal },
            { id: 'cheatsheet' as const, label: '명령어 도감', icon: BookMarked },
            { id: 'tools' as const, label: '시각화 도면', icon: Wrench },
          ].map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            if (!realmPolicy.accessible) {
    return (
      <div className="min-h-screen bg-[#15100c] text-[#f5efe3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#d4a657]/50 bg-[#1e1712] p-6 text-center space-y-4 shadow-2xl">
          <CompassLogo className="w-12 h-12 mx-auto" />
          <h1 className="text-xl font-bold text-[#f0c97a]">
            쉘리아 리눅스 권역이 현재 제한되어 있습니다
          </h1>
          <p className="text-xs leading-relaxed text-[#c9bba5]">
            {realmPolicy.noticeBanner ||
              '총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다.'}
          </p>
          <a
            href="https://www.compazplay.com"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a] bg-[#8b5e24]/60 px-4 py-2 text-xs font-bold text-[#fffaf0]"
          >
            컴파즈 세계 지도로 돌아가기
          </a>
        </div>
      </div>
    );
  }

  return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:px-3 ${
                  active
                    ? 'bg-[var(--primary)] font-semibold text-[var(--primary-fg)]'
                    : 'text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Progress, Shelter Summon, User Pill, Theme Toggle, Inspector Toggle */}
        <div className="flex items-center gap-2">
          <a
            href={`${auth.portalUrl.replace(/\/+$/, '')}/shelter?from=linux&return=${encodeURIComponent(window.location.href)}`}
            target="compaz-shelter"
            rel="noopener noreferrer"
            title="탐험 중 막혔을 때 컴파즈 쉘터를 소환해 리눅스 힌트 확인"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[var(--primary)]/60 bg-[var(--primary)]/14 px-2.5 py-1.5 text-xs font-semibold text-[var(--primary)] transition hover:border-[var(--primary)] hover:bg-[var(--primary)]/24"
          >
            <Compass className="h-3.5 w-3.5" strokeWidth={1.9} />
            <span>쉘터 힌트</span>
          </a>
          <div className="hidden items-center gap-2.5 lg:flex">
            <div className="text-right">
              <div className="font-mono text-xs font-semibold text-[var(--patina)] tabular-nums">
                {completedCount} / {totalCount} 통과 ({progressPct}%)
              </div>
              <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                <div
                  className="h-full rounded-full bg-[var(--patina)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {auth.status === 'authenticated' && auth.user ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] py-1 pl-2 pr-1">
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-[var(--patina)]"
                strokeWidth={1.75}
              />
              <span
                title={auth.user.email}
                className="hidden max-w-[110px] truncate text-xs font-medium text-[var(--fg)] sm:inline"
              >
                {auth.user.displayName}
              </span>
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(true)}
                title="로그아웃"
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-[var(--fg-muted)] transition hover:bg-[var(--surface-subtle)] hover:text-[var(--danger)]"
                aria-label="로그아웃"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <a
              href={auth.portalLoginUrl}
              title="컴파즈 로그인 화면으로 이동"
              className="hidden items-center gap-1 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--fg-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)] sm:inline-flex"
            >
              <span>컴파즈</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsDark((v) => !v)}
            title={isDark ? '고지도 양피지(라이트 모드)로 전환' : '캔들릿 지도실(다크 모드)로 전환'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] transition hover:border-[var(--primary)] hover:text-[var(--primary)]"
            aria-label="테마 전환"
          >
            {isDark ? (
              <Sun className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>

          {mode === 'lab' && (
            <button
              type="button"
              onClick={() => setShowInspector((v) => !v)}
              title="실시간 파일시스템/프로세스 패널 토글"
              className={`hidden items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-medium transition xl:inline-flex ${
                showInspector
                  ? 'border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:border-[var(--primary)] hover:text-[var(--fg)]'
              }`}
            >
              <PanelRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              시스템 뷰어
            </button>
          )}
        </div>
      </header>

      {/* Antique-brass Admin Notice & Guide Resource Bar */}
      {hasRealmNoticeBar && (
        <div
          role="region"
          aria-label="권역 공지 및 학습 자료"
          className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#d4a657]/35 bg-[#d4a657]/12 px-4 py-1.5 text-xs text-[var(--fg)] dark:bg-[#221911]/95 dark:text-[#f5efe3]"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            {realmPolicy.noticeBanner && (
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 rounded-full border border-[#d4a657]/55 bg-[#d4a657]/20 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#8c5a14] dark:text-[#f0c97a]">
                  공지
                </span>
                <span className="font-medium text-[var(--fg)] dark:text-[#f5e7cb]">
                  {realmPolicy.noticeBanner}
                </span>
              </div>
            )}
            {activeChapterOverride.notice && (
              <div className="flex items-center gap-1.5">
                <span className="shrink-0 rounded-full border border-[var(--patina)]/50 bg-[var(--patina)]/15 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[var(--patina)]">
                  거점 안내
                </span>
                <span className="text-[var(--fg)] dark:text-[#e8dac2]">
                  {activeChapterOverride.notice}
                </span>
              </div>
            )}
          </div>

          {(activeChapterOverride.resourceUrl || visibleGuideUnits.length > 0) && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-semibold text-[#8c5a14] dark:text-[#d4a657]">
                학습 자료:
              </span>
              {activeChapterOverride.resourceUrl && (
                <a
                  href={activeChapterOverride.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/55 bg-[#d4a657]/16 px-2.5 py-0.5 text-[11px] font-semibold text-[#7a4d0e] transition hover:border-[#d4a657] hover:bg-[#d4a657]/28 dark:bg-[#2d2013] dark:text-[#f5d58c] dark:hover:bg-[#3a2a19]"
                >
                  <span>{activeChapterOverride.resourceLabel}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={2} />
                </a>
              )}
              {visibleGuideUnits.map((guide) => (
                <a
                  key={guide.unitKey}
                  href={guide.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={guide.summary || guide.title}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/50 bg-[var(--surface)]/90 px-2.5 py-0.5 text-[11px] font-semibold text-[#7a4d0e] transition hover:border-[#d4a657] hover:bg-[#d4a657]/18 dark:bg-[#1a130d] dark:text-[#f0c97a] dark:hover:bg-[#2a1f14]"
                >
                  <span>{guide.title}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" strokeWidth={2} />
                </a>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <main className="relative flex-1 overflow-hidden">
        {/* MODE 1: Interactive Guided Lab */}
        {mode === 'lab' && (
          <div className="flex h-full overflow-hidden">
            {/* Desktop Sidebar */}
            <div className="hidden h-full w-64 shrink-0 lg:block">
              <CurriculumSidebar
                chapters={visibleChapters}
                activeMissionId={activeMission.id}
                completedIds={completedIds}
                onSelectMission={loadMission}
                onResetAllProgress={handleResetAllProgress}
              />
            </div>

            {/* Mobile Drawer Sidebar */}
            {showMobileSidebar && (
              <div className="fixed inset-0 z-40 flex lg:hidden">
                <div className="h-full w-72 shadow-xl">
                  <CurriculumSidebar
                    chapters={visibleChapters}
                    activeMissionId={activeMission.id}
                    completedIds={completedIds}
                    onSelectMission={loadMission}
                    onResetAllProgress={handleResetAllProgress}
                  />
                </div>
                <div
                  className="flex-1 bg-black/50"
                  onClick={() => setShowMobileSidebar(false)}
                />
              </div>
            )}

            {/* Center Workspace */}
            <div className="grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-12 lg:overflow-hidden">
              {/* Mission Guide Column */}
              <div className="min-h-[380px] lg:col-span-5 lg:h-full lg:overflow-hidden xl:col-span-4">
                <MissionGuide
                  chapter={activeChapter}
                  mission={activeMission}
                  missionIndex={activeMissionIndex}
                  totalMissions={totalCount}
                  shellState={labStateRef.current}
                  isCompleted={completedIds.has(activeMission.id)}
                  hasPrev={activeMissionIndex > 0}
                  hasNext={activeMissionIndex < totalCount - 1}
                  onPrev={() =>
                    activeMissionIndex > 0 && loadMission(ALL_MISSIONS[activeMissionIndex - 1].id)
                  }
                  onNext={() =>
                    activeMissionIndex < totalCount - 1 &&
                    loadMission(ALL_MISSIONS[activeMissionIndex + 1].id)
                  }
                />
              </div>

              {/* Terminal Column */}
              <div
                className={`min-h-[420px] lg:h-full lg:overflow-hidden ${
                  showInspector ? 'lg:col-span-7 xl:col-span-5' : 'lg:col-span-7 xl:col-span-8'
                }`}
              >
                <TerminalPane
                  shellState={labStateRef.current}
                  entries={labEntries}
                  editorSession={labEditor}
                  quickCommands={activeMission.quickCommands}
                  onExecute={handleLabExecute}
                  onClear={() => setLabEntries([])}
                  onReset={handleLabReset}
                  onSaveEditor={handleLabSaveEditor}
                  onCloseEditor={() => setLabEditor(null)}
                  title={`${activeChapter.region} — ${labStateRef.current.user}@${labStateRef.current.hostname}`}
                />
              </div>

              {/* Live Inspector Column */}
              {showInspector && (
                <div className="hidden h-full overflow-hidden xl:col-span-3 xl:block">
                  <StateInspector shellState={labStateRef.current} />
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODE 2: Free Sandbox */}
        {mode === 'sandbox' && (
          <div className="grid h-full grid-cols-1 gap-3 p-3 lg:grid-cols-12">
            <div className="h-full min-h-[440px] overflow-hidden lg:col-span-8">
              <TerminalPane
                shellState={sandboxStateRef.current}
                entries={sandboxEntries}
                editorSession={sandboxEditor}
                quickCommands={[
                  'help',
                  'ls -la',
                  'tree ~/workspace',
                  'ps aux',
                  'df -h',
                  'ss -tuln',
                  'grep -in "error" /var/log/app.log',
                ]}
                onExecute={handleSandboxExecute}
                onClear={() => setSandboxEntries([])}
                onReset={handleSandboxReset}
                onSaveEditor={handleSandboxSaveEditor}
                onCloseEditor={() => setSandboxEditor(null)}
                title="자유 실습 콘솔 — 리눅스 기초 명령어 자유 탐색"
              />
            </div>
            <div className="h-full overflow-hidden lg:col-span-4">
              <StateInspector shellState={sandboxStateRef.current} />
            </div>
          </div>
        )}

        {/* MODE 3: Cheatsheet */}
        {mode === 'cheatsheet' && (
          <div className="h-full overflow-y-auto">
            <CheatsheetView onTryInSandbox={handleTryInSandbox} />
          </div>
        )}

        {/* MODE 4: Visual Tools */}
        {mode === 'tools' && (
          <div className="h-full overflow-y-auto">
            <VisualToolsView
              chapters={visibleChapters}
              completedIds={completedIds}
              activeChapterId={activeChapter.id}
              onSelectMission={loadMission}
              onTryInSandbox={handleTryInSandbox}
            />
          </div>
        )}
      </main>

      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!logoutSaving) setLogoutConfirmOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="linux-logout-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[#d4a657]/50 bg-[#140f0b]/96 text-[#f5efe3] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-[#d4a657]/25 bg-[#1b140e] px-5 py-3.5 font-display text-sm font-bold text-[#f0c97a]" id="linux-logout-title">
              활동 내용 저장 후 로그아웃
            </div>
            <div className="space-y-2 p-5 text-xs leading-relaxed text-[#e8dac2]">
              <p className="text-sm font-semibold text-[#fdf7ea]">
                활동 내용을 저장한 뒤 로그아웃하시겠습니까?
              </p>
              <p className="text-[#b8a58b]">
                현재까지 완료한 리눅스 실습 기록을 저장한 뒤 초기 로그인 화면으로 이동합니다.
              </p>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  disabled={logoutSaving}
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="rounded-xl border border-[#d4a657]/35 bg-[#1e1712] px-4 py-2 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] disabled:opacity-40"
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={logoutSaving}
                  onClick={async () => {
                    setLogoutSaving(true);
                    try {
                      localStorage.setItem(
                        progressStorageKey,
                        JSON.stringify(Array.from(completedIds)),
                      );
                    } catch {
                      // ignore storage errors
                    }
                    await auth.signOut();
                    setLogoutSaving(false);
                    setLogoutConfirmOpen(false);
                  }}
                  className="rounded-xl bg-gradient-to-r from-[#b58134] via-[#d4a657] to-[#c49141] px-4 py-2 text-xs font-bold text-[#191109] shadow-md transition hover:brightness-110 disabled:opacity-60"
                >
                  {logoutSaving ? '저장 후 로그아웃 중...' : '저장 후 로그아웃'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

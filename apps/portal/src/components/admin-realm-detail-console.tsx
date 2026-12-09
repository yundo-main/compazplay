"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  Code2,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Loader2,
  Pencil,
  Play,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteRealmUnitAction,
  saveRealmConfigAction,
  upsertRealmUnitAction,
} from "@/app/admin/realms/actions";
import { runPythonCode } from "@/lib/pyodide-runner";
import {
  DEFAULT_REALM_UNITS,
  REALM_ACCESS_LABELS,
  REALM_STATUS_LABELS,
  UNIT_ACCESS_LABELS,
  type ControlledRealmMeta,
  type RealmAccessPolicy,
  type RealmConfigRow,
  type RealmControlStatus,
  type RealmUnitRow,
  type RealmUnitType,
  type UnitAccessPolicy,
} from "@/lib/realm-control";
import type {
  AdminClassOption,
  RealmClassAccessRow,
  UnitClassRuleRow,
} from "@/lib/realm-control-server";

interface AdminRealmDetailConsoleProps {
  meta: ControlledRealmMeta;
  initialConfig: RealmConfigRow | null;
  initialClassAccess: RealmClassAccessRow[];
  initialUnits: RealmUnitRow[];
  initialUnitClassRules: UnitClassRuleRow[];
  classes: AdminClassOption[];
  migrationReady: boolean;
}

interface EditableUnit {
  id?: string;
  unitKey: string;
  unitType: RealmUnitType;
  title: string;
  summary: string;
  sortOrder: number;
  isVisible: boolean;
  accessPolicy: UnitAccessPolicy;
  payload: Record<string, unknown>;
  classIds: string[];
  isCustom: boolean;
}

interface QuizOption {
  label: string;
  isCorrect: boolean;
}

const UNIT_TYPE_LABELS: Record<RealmUnitType, string> = {
  guide: "가이드",
  quiz: "퀴즈",
  mission: "미션",
  chapter: "챕터",
  spot: "거점",
};

function getGuideSteps(payload: Record<string, unknown>): [string, string, string] {
  const raw = Array.isArray(payload.steps) ? payload.steps : [];
  return [
    typeof raw[0] === "string" ? raw[0] : "",
    typeof raw[1] === "string" ? raw[1] : "",
    typeof raw[2] === "string" ? raw[2] : "",
  ];
}

function getQuizOptions(payload: Record<string, unknown>): QuizOption[] {
  if (Array.isArray(payload.options) && payload.options.length > 0) {
    return payload.options.map((opt) => {
      if (opt && typeof opt === "object") {
        const rec = opt as Record<string, unknown>;
        return {
          label: typeof rec.label === "string" ? rec.label : "",
          isCorrect: Boolean(rec.isCorrect),
        };
      }
      return { label: "", isCorrect: false };
    });
  }
  return [
    { label: "", isCorrect: true },
    { label: "", isCorrect: false },
  ];
}

function normalizeUnitPayloadForSave(unit: EditableUnit): Record<string, unknown> {
  if (unit.unitType === "guide") {
    const steps = getGuideSteps(unit.payload).map((s) => s.trim());
    const hasSteps = steps.some((s) => s.length > 0);
    const next: Record<string, unknown> = { ...unit.payload };
    if (hasSteps) {
      next.steps = steps;
    } else {
      delete next.steps;
    }
    return next;
  }
  return unit.payload;
}

export function AdminRealmDetailConsole({
  meta,
  initialConfig,
  initialClassAccess,
  initialUnits,
  initialUnitClassRules,
  classes,
  migrationReady,
}: AdminRealmDetailConsoleProps) {
  const [status, setStatus] = useState<RealmControlStatus>(
    initialConfig?.status ?? meta.defaultStatus,
  );
  const [accessPolicy, setAccessPolicy] = useState<RealmAccessPolicy>(
    initialConfig?.access_policy ?? "all",
  );
  const [displayName, setDisplayName] = useState(initialConfig?.display_name ?? "");
  const [subtitle, setSubtitle] = useState(initialConfig?.subtitle ?? "");
  const [noticeBanner, setNoticeBanner] = useState(initialConfig?.notice_banner ?? "");
  const [directSiteUrl, setDirectSiteUrl] = useState(
    initialConfig?.direct_site_url ?? meta.defaultDirectUrl ?? "",
  );
  const [classIds, setClassIds] = useState<string[]>(
    initialClassAccess.filter((r) => r.is_enabled).map((r) => r.class_id),
  );

  // Merge default units + DB units
  const [units, setUnits] = useState<EditableUnit[]>(() => {
    const dbByKey = new Map(initialUnits.map((u) => [u.unit_key, u]));
    const rulesByUnitId = new Map<string, string[]>();
    for (const r of initialUnitClassRules) {
      if (!r.is_visible) continue;
      rulesByUnitId.set(r.unit_id, [...(rulesByUnitId.get(r.unit_id) ?? []), r.class_id]);
    }

    const seeds = DEFAULT_REALM_UNITS[meta.realmKey] ?? [];
    const list: EditableUnit[] = seeds.map((seed) => {
      const db = dbByKey.get(seed.unitKey);
      return {
        id: db?.id,
        unitKey: seed.unitKey,
        unitType: db?.unit_type ?? seed.unitType,
        title: db?.title ?? seed.title,
        summary: db?.summary ?? seed.summary,
        sortOrder: db?.sort_order ?? seed.sortOrder,
        isVisible: db?.is_visible ?? true,
        accessPolicy: db?.access_policy ?? "inherit",
        payload: { ...(seed.payload ?? {}), ...(db?.payload ?? {}) },
        classIds: db?.id ? rulesByUnitId.get(db.id) ?? [] : [],
        isCustom: false,
      };
    });

    const seedKeys = new Set(seeds.map((s) => s.unitKey));
    for (const db of initialUnits) {
      if (seedKeys.has(db.unit_key)) continue;
      list.push({
        id: db.id,
        unitKey: db.unit_key,
        unitType: db.unit_type,
        title: db.title,
        summary: db.summary ?? "",
        sortOrder: db.sort_order,
        isVisible: db.is_visible,
        accessPolicy: db.access_policy,
        payload: db.payload ?? {},
        classIds: db.id ? rulesByUnitId.get(db.id) ?? [] : [],
        isCustom: true,
      });
    }
    return list.sort((a, b) => a.sortOrder - b.sortOrder);
  });

  // Inline content editor state (all unit types)
  const [editingUnitKey, setEditingUnitKey] = useState<string | null>(null);
  const [pyTestOutput, setPyTestOutput] = useState<string | null>(null);
  const [pyTesting, setPyTesting] = useState(false);

  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSaveRealm() {
    startTransition(async () => {
      const res = await saveRealmConfigAction({
        realmKey: meta.realmKey,
        status,
        accessPolicy,
        displayName: displayName || null,
        subtitle: subtitle || null,
        noticeBanner: noticeBanner || null,
        directSiteUrl: directSiteUrl || null,
        classIds,
      });
      if (res.ok) {
        setMessage({ kind: "ok", text: `「${meta.name}」 권역 설정을 저장했습니다.` });
      } else {
        setMessage({ kind: "err", text: res.error ?? "권역 저장 실패" });
      }
    });
  }

  function patchUnit(unitKey: string, patch: Partial<EditableUnit>) {
    setUnits((prev) => prev.map((u) => (u.unitKey === unitKey ? { ...u, ...patch } : u)));
  }

  function handleSaveUnit(unit: EditableUnit) {
    const normalizedPayload = normalizeUnitPayloadForSave(unit);
    startTransition(async () => {
      const res = await upsertRealmUnitAction({
        realmKey: meta.realmKey,
        unitKey: unit.unitKey,
        unitType: unit.unitType,
        title: unit.title,
        summary: unit.summary,
        sortOrder: unit.sortOrder,
        isVisible: unit.isVisible,
        accessPolicy: unit.accessPolicy,
        payload: normalizedPayload,
        classIds: unit.classIds,
      });
      if (res.ok) {
        setMessage({ kind: "ok", text: `콘텐츠 [${unit.title}] 저장 완료` });
      } else {
        setMessage({ kind: "err", text: res.error ?? "콘텐츠 저장 실패" });
      }
    });
  }

  function handleMoveUnit(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= units.length) return;

    const current = units[index];
    const neighbor = units[targetIndex];
    let nextCurrentOrder = neighbor.sortOrder;
    let nextNeighborOrder = current.sortOrder;
    if (nextCurrentOrder === nextNeighborOrder) {
      nextCurrentOrder = targetIndex + 1;
      nextNeighborOrder = index + 1;
    }

    const updatedCurrent: EditableUnit = { ...current, sortOrder: nextCurrentOrder };
    const updatedNeighbor: EditableUnit = { ...neighbor, sortOrder: nextNeighborOrder };

    const nextUnits = [...units];
    nextUnits[index] = updatedNeighbor;
    nextUnits[targetIndex] = updatedCurrent;
    setUnits(nextUnits);

    if (!migrationReady) return;

    startTransition(async () => {
      const [resA, resB] = await Promise.all([
        upsertRealmUnitAction({
          realmKey: meta.realmKey,
          unitKey: updatedCurrent.unitKey,
          unitType: updatedCurrent.unitType,
          title: updatedCurrent.title,
          summary: updatedCurrent.summary,
          sortOrder: updatedCurrent.sortOrder,
          isVisible: updatedCurrent.isVisible,
          accessPolicy: updatedCurrent.accessPolicy,
          payload: normalizeUnitPayloadForSave(updatedCurrent),
          classIds: updatedCurrent.classIds,
        }),
        upsertRealmUnitAction({
          realmKey: meta.realmKey,
          unitKey: updatedNeighbor.unitKey,
          unitType: updatedNeighbor.unitType,
          title: updatedNeighbor.title,
          summary: updatedNeighbor.summary,
          sortOrder: updatedNeighbor.sortOrder,
          isVisible: updatedNeighbor.isVisible,
          accessPolicy: updatedNeighbor.accessPolicy,
          payload: normalizeUnitPayloadForSave(updatedNeighbor),
          classIds: updatedNeighbor.classIds,
        }),
      ]);
      if (resA.ok && resB.ok) {
        setMessage({ kind: "ok", text: `콘텐츠 [${updatedCurrent.title}] 순서를 변경했습니다.` });
      } else {
        setMessage({
          kind: "err",
          text: resA.error ?? resB.error ?? "순서 저장에 실패했습니다.",
        });
      }
    });
  }

  function handleDeleteUnit(unitKey: string) {
    startTransition(async () => {
      const res = await deleteRealmUnitAction({ realmKey: meta.realmKey, unitKey });
      if (res.ok) {
        setUnits((prev) => prev.filter((u) => u.unitKey !== unitKey));
        if (editingUnitKey === unitKey) setEditingUnitKey(null);
        setMessage({ kind: "ok", text: `커스텀 콘텐츠(${unitKey})를 삭제했습니다.` });
      } else {
        setMessage({ kind: "err", text: res.error ?? "삭제 실패" });
      }
    });
  }

  function handleAddContent(unitType: "guide" | "quiz" | "mission" | "chapter") {
    const shortId = `${Date.now().toString(36).slice(-4)}${Math.random().toString(36).slice(2, 4)}`;
    const maxSort = units.reduce((acc, u) => Math.max(acc, u.sortOrder), 0);

    let newUnit: EditableUnit;
    if (unitType === "mission") {
      const nextNum =
        units.filter((u) => u.unitType === "mission").length + 1;
      const newKey =
        meta.realmKey === "nearfield"
          ? `pythonia:custom-${shortId}`
          : `mission-${shortId}`;
      newUnit = {
        unitKey: newKey,
        unitType: "mission",
        title: `미션 ${nextNum} · 새 Python 실습`,
        summary: "기대 출력에 맞게 코드를 작성해 보세요.",
        sortOrder: meta.realmKey === "nearfield" ? Math.max(100, maxSort) + 1 : maxSort + 1,
        isVisible: true,
        accessPolicy: "inherit",
        payload: {
          shortLabel: `M${nextNum} 커스텀`,
          instruction: "기대 출력에 맞게 print() 코드를 작성해 보세요.",
          hint: 'print("Hello Python")',
          starterCode: "# 여기에 코드를 작성해 보세요\n",
          solutionCode: 'print("Hello Python")\n',
          expectedOutput: "Hello Python",
        },
        classIds: [],
        isCustom: true,
      };
    } else if (unitType === "guide") {
      const nextNum = units.filter((u) => u.unitType === "guide").length + 1;
      newUnit = {
        unitKey: `guide-${shortId}`,
        unitType: "guide",
        title: `학습 가이드 ${nextNum}`,
        summary: "핵심 개념과 참고 자료를 정리한 안내입니다.",
        sortOrder: maxSort + 1,
        isVisible: true,
        accessPolicy: "inherit",
        payload: {
          body: "",
          resourceUrl: "",
          resourceLabel: "참고 자료 열기",
          steps: ["", "", ""],
        },
        classIds: [],
        isCustom: true,
      };
    } else if (unitType === "quiz") {
      const nextNum = units.filter((u) => u.unitType === "quiz").length + 1;
      newUnit = {
        unitKey: `quiz-${shortId}`,
        unitType: "quiz",
        title: `확인 퀴즈 ${nextNum}`,
        summary: "학습 내용을 점검하는 객관식 문항입니다.",
        sortOrder: maxSort + 1,
        isVisible: true,
        accessPolicy: "inherit",
        payload: {
          question: "",
          options: [
            { label: "선택지 1", isCorrect: true },
            { label: "선택지 2", isCorrect: false },
            { label: "선택지 3", isCorrect: false },
            { label: "선택지 4", isCorrect: false },
          ],
          explanation: "",
        },
        classIds: [],
        isCustom: true,
      };
    } else {
      const nextNum = units.filter((u) => u.unitType === "chapter" || u.unitType === "spot").length + 1;
      newUnit = {
        unitKey: `chapter-${shortId}`,
        unitType: "chapter",
        title: `새 챕터 · 거점 ${nextNum}`,
        summary: "이 챕터에서 다루는 핵심 학습 목표를 입력하세요.",
        sortOrder: maxSort + 1,
        isVisible: true,
        accessPolicy: "inherit",
        payload: {
          resourceUrl: "",
          notice: "",
        },
        classIds: [],
        isCustom: true,
      };
    }

    setUnits((prev) => [...prev, newUnit]);
    setEditingUnitKey(newUnit.unitKey);
    setPyTestOutput(null);
  }

  async function handleTestSolution(solutionCode: string, expectedOutput: string) {
    setPyTesting(true);
    setPyTestOutput(null);
    try {
      const res = await runPythonCode(solutionCode);
      const actual = res.stdout.trim();
      const matched = res.ok && actual === expectedOutput.trim();
      setPyTestOutput(
        matched
          ? `✓ 통과 (${res.durationMs}ms) — 출력: ${actual}`
          : res.error
            ? `✗ 오류: ${res.error}`
            : `✗ 불일치 — 실제 출력: "${actual}" / 기대값: "${expectedOutput.trim()}"`,
      );
    } finally {
      setPyTesting(false);
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <Link
            href="/admin/realms"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--primary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>전 권역 콘텐츠 통제 목록으로</span>
          </Link>
          <h1 className="font-display text-2xl font-bold mt-1">
            {meta.name}{" "}
            <span className="font-mono text-sm font-normal text-[var(--fg-muted)]">
              ({meta.realmKey})
            </span>
          </h1>
          <p className="text-xs text-[var(--fg-muted)] mt-0.5">{meta.subject}</p>
        </div>

        <Link
          href={`/admin/content?realm=${encodeURIComponent(meta.realmKey)}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--primary)] bg-[var(--primary)]/12 px-3.5 py-2 text-xs font-bold text-[var(--primary)] transition hover:bg-[var(--primary)]/20"
        >
          <BookOpenCheck className="h-3.5 w-3.5" />
          <span>이 권역 콘텐츠 CMS 편집</span>
        </Link>
      </div>

      {!migrationReady && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />
          <span>
            DB 마이그레이션(010_realm_control_additive.sql)이 적용되기 전에는 저장이 비활성화됩니다.
          </span>
        </div>
      )}

      {message && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            message.kind === "ok"
              ? "border-[var(--patina)]/50 bg-[var(--patina)]/10 text-[var(--patina)]"
              : "border-red-500/50 bg-red-500/10 text-red-500"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      {/* Section 1: Realm Master Settings */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">1. 권역 기본 통제 설정</h2>
          <button
            type="button"
            disabled={isPending || !migrationReady}
            onClick={handleSaveRealm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--primary)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            <span>권역 설정 저장</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">공개 상태</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RealmControlStatus)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold"
            >
              {(Object.keys(REALM_STATUS_LABELS) as RealmControlStatus[]).map((st) => (
                <option key={st} value={st}>
                  {REALM_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">접근 권한</span>
            <select
              value={accessPolicy}
              onChange={(e) => setAccessPolicy(e.target.value as RealmAccessPolicy)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold"
            >
              {(Object.keys(REALM_ACCESS_LABELS) as RealmAccessPolicy[]).map((ap) => (
                <option key={ap} value={ap}>
                  {REALM_ACCESS_LABELS[ap]}
                </option>
              ))}
            </select>
          </label>

          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">연결 URL 오버라이드</span>
            <input
              type="text"
              value={directSiteUrl}
              onChange={(e) => setDirectSiteUrl(e.target.value)}
              placeholder={meta.defaultDirectUrl || "https://..."}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-mono"
            />
          </label>

          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">표시 이름 오버라이드</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder={meta.name}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
            />
          </label>

          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">부제 / 설명 오버라이드</span>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder={meta.subject}
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
            />
          </label>

          <label className="text-xs space-y-1">
            <span className="font-semibold text-[var(--fg-muted)] block">상단 공지 배너</span>
            <input
              type="text"
              value={noticeBanner}
              onChange={(e) => setNoticeBanner(e.target.value)}
              placeholder="예: 이번 주 금요일까지 미션 3 완료 필수"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
            />
          </label>
        </div>

        {accessPolicy === "class_only" && (
          <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 space-y-2">
            <div className="text-xs font-semibold">이 권역에 접근 가능한 반 선택</div>
            <div className="flex flex-wrap gap-1.5">
              {classes.map((cls) => {
                const checked = classIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() =>
                      setClassIds((prev) =>
                        prev.includes(cls.id)
                          ? prev.filter((id) => id !== cls.id)
                          : [...prev, cls.id],
                      )
                    }
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      checked
                        ? "border-[var(--patina)] bg-[var(--patina)]/15 text-[var(--patina)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {checked ? "✓ " : ""}
                    {cls.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Section 2: Realm Units (Universal CMS: Guide / Quiz / Mission / Chapter / Spot) */}
      <section className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              2. 권역 내부 콘텐츠 · 챕터 · 미션 통제 ({units.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              전 권역에서 학습 가이드·객관식 퀴즈·Python 미션·챕터/거점을 추가하고 공개 여부·순서·반별 접근을 제어합니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--fg-muted)] mr-0.5">
              + 콘텐츠 추가:
            </span>
            <button
              type="button"
              onClick={() => handleAddContent("guide")}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--patina)]/60 bg-[var(--patina)]/12 px-2.5 py-1.5 text-xs font-bold text-[var(--patina)] hover:bg-[var(--patina)]/22 cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>가이드 / 자료</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddContent("quiz")}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--primary)]/55 bg-[var(--primary)]/12 px-2.5 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[var(--primary)]/22 cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>객관식 퀴즈</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddContent("mission")}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--patina)]/60 bg-[var(--patina)]/12 px-2.5 py-1.5 text-xs font-bold text-[var(--patina)] hover:bg-[var(--patina)]/22 cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Python 미션</span>
            </button>
            <button
              type="button"
              onClick={() => handleAddContent("chapter")}
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-bold text-[var(--fg)] hover:border-[var(--primary)] cursor-pointer"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>챕터 / 거점</span>
            </button>
          </div>
        </div>

        {units.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--fg-muted)]">
            이 권역에 등록된 세부 콘텐츠가 아직 없습니다. 상단의 &ldquo;+ 콘텐츠 추가&rdquo; 버튼으로 학습 가이드·퀴즈·실습 미션·챕터를 바로 등록해 보세요.
          </div>
        ) : (
          <div className="space-y-2.5">
            {units.map((unit, index) => {
              const isEditing = editingUnitKey === unit.unitKey;
              const isMission = unit.unitType === "mission";
              return (
                <div
                  key={unit.unitKey}
                  className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                      <div className="inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface)]">
                        <button
                          type="button"
                          disabled={index === 0 || isPending}
                          onClick={() => handleMoveUnit(index, -1)}
                          title="위로 이동"
                          aria-label={`${unit.title} 위로 이동`}
                          className="p-1 text-[var(--fg-muted)] hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={index === units.length - 1 || isPending}
                          onClick={() => handleMoveUnit(index, 1)}
                          title="아래로 이동"
                          aria-label={`${unit.title} 아래로 이동`}
                          className="p-1 border-l border-[var(--border)] text-[var(--fg-muted)] hover:text-[var(--primary)] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => patchUnit(unit.unitKey, { isVisible: !unit.isVisible })}
                        title={unit.isVisible ? "공개 중 (클릭 시 숨김)" : "숨김 (클릭 시 공개)"}
                        className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          unit.isVisible
                            ? "border-[var(--patina)]/50 bg-[var(--patina)]/15 text-[var(--patina)]"
                            : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                        }`}
                      >
                        {unit.isVisible ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                        <span>{unit.isVisible ? "공개" : "숨김"}</span>
                      </button>

                      <span className="rounded border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-1.5 py-0.5 text-[10.5px] font-bold text-[var(--primary)] shrink-0">
                        {UNIT_TYPE_LABELS[unit.unitType]}
                      </span>

                      <span className="font-mono text-[10.5px] rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[var(--fg-muted)] hidden sm:inline">
                        {unit.unitKey}
                      </span>

                      <input
                        type="text"
                        value={unit.title}
                        onChange={(e) => patchUnit(unit.unitKey, { title: e.target.value })}
                        className="flex-1 min-w-[160px] rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-bold"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={unit.accessPolicy}
                        onChange={(e) =>
                          patchUnit(unit.unitKey, {
                            accessPolicy: e.target.value as UnitAccessPolicy,
                          })
                        }
                        className="rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold"
                      >
                        {(Object.keys(UNIT_ACCESS_LABELS) as UnitAccessPolicy[]).map((ap) => (
                          <option key={ap} value={ap}>
                            {UNIT_ACCESS_LABELS[ap]}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingUnitKey(isEditing ? null : unit.unitKey);
                          setPyTestOutput(null);
                        }}
                        className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                          isEditing
                            ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                            : "border-[var(--primary)]/50 bg-[var(--primary)]/10 text-[var(--primary)] hover:bg-[var(--primary)]/20"
                        }`}
                      >
                        {isMission ? (
                          <Code2 className="h-3.5 w-3.5" />
                        ) : (
                          <Pencil className="h-3 w-3" />
                        )}
                        <span>{isMission ? "코드 편집" : "내용 편집"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isPending || !migrationReady}
                        onClick={() => handleSaveUnit(unit)}
                        className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        <Save className="h-3 w-3" />
                        <span>저장</span>
                      </button>

                      {unit.isCustom && (
                        <button
                          type="button"
                          disabled={isPending || !migrationReady}
                          onClick={() => handleDeleteUnit(unit.unitKey)}
                          className="inline-flex items-center rounded border border-red-500/40 p-1 text-red-500 hover:bg-red-500/10 cursor-pointer"
                          title="커스텀 콘텐츠 삭제"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {unit.accessPolicy === "class_only" && classes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pl-2">
                      <span className="text-[11px] text-[var(--fg-muted)]">허용 반:</span>
                      {classes.map((cls) => {
                        const checked = unit.classIds.includes(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() =>
                              patchUnit(unit.unitKey, {
                                classIds: checked
                                  ? unit.classIds.filter((id) => id !== cls.id)
                                  : [...unit.classIds, cls.id],
                              })
                            }
                            className={`rounded border px-2 py-0.5 text-[10.5px] font-semibold cursor-pointer ${
                              checked
                                ? "border-[var(--patina)] bg-[var(--patina)]/15 text-[var(--patina)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                            }`}
                          >
                            {checked ? "✓ " : ""}
                            {cls.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Type-Specific Inline Content Editor */}
                  {isEditing && unit.unitType === "mission" && (
                    <div className="rounded-lg border border-[var(--primary)]/40 bg-[var(--surface)] p-3 space-y-2.5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <label className="text-xs space-y-1">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            탭 짧은 라벨
                          </span>
                          <input
                            type="text"
                            value={String(unit.payload.shortLabel ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, shortLabel: e.target.value },
                              })
                            }
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-mono"
                          />
                        </label>
                        <label className="text-xs space-y-1">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            기대 출력 (자동 채점 기준)
                          </span>
                          <input
                            type="text"
                            value={String(unit.payload.expectedOutput ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, expectedOutput: e.target.value },
                              })
                            }
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-mono"
                          />
                        </label>
                      </div>

                      <label className="text-xs space-y-1 block">
                        <span className="font-semibold text-[var(--fg-muted)] block">
                          미션 지시문
                        </span>
                        <input
                          type="text"
                          value={String(unit.payload.instruction ?? unit.summary)}
                          onChange={(e) =>
                            patchUnit(unit.unitKey, {
                              summary: e.target.value,
                              payload: { ...unit.payload, instruction: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                        />
                      </label>

                      <label className="text-xs space-y-1 block">
                        <span className="font-semibold text-[var(--fg-muted)] block">힌트</span>
                        <input
                          type="text"
                          value={String(unit.payload.hint ?? "")}
                          onChange={(e) =>
                            patchUnit(unit.unitKey, {
                              payload: { ...unit.payload, hint: e.target.value },
                            })
                          }
                          className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-mono"
                        />
                      </label>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            초기 코드 (starterCode)
                          </span>
                          <textarea
                            rows={4}
                            value={String(unit.payload.starterCode ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, starterCode: e.target.value },
                              })
                            }
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs font-mono"
                          />
                        </label>
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            예시 정답 코드 (solutionCode)
                          </span>
                          <textarea
                            rows={4}
                            value={String(unit.payload.solutionCode ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, solutionCode: e.target.value },
                              })
                            }
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs font-mono"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={pyTesting}
                            onClick={() =>
                              void handleTestSolution(
                                String(unit.payload.solutionCode ?? ""),
                                String(unit.payload.expectedOutput ?? ""),
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--patina)] bg-[var(--patina)]/15 px-3 py-1 text-xs font-bold text-[var(--patina)] cursor-pointer"
                          >
                            {pyTesting ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Play className="h-3.5 w-3.5" />
                            )}
                            <span>Pyodide로 정답 코드 즉시 검증</span>
                          </button>
                          {pyTestOutput && (
                            <span className="font-mono text-xs text-[var(--fg)]">{pyTestOutput}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={isPending || !migrationReady}
                          onClick={() => handleSaveUnit(unit)}
                          className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>이 콘텐츠 저장</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {isEditing && unit.unitType === "guide" && (() => {
                    const steps = getGuideSteps(unit.payload);
                    return (
                      <div className="rounded-lg border border-[var(--patina)]/45 bg-[var(--surface)] p-3 space-y-2.5">
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            한 줄 요약
                          </span>
                          <input
                            type="text"
                            value={unit.summary}
                            onChange={(e) => patchUnit(unit.unitKey, { summary: e.target.value })}
                            placeholder="예: 핵심 개념 정리 및 참고 링크 안내"
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                          />
                        </label>

                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            본문 / 학습 안내 (body)
                          </span>
                          <textarea
                            rows={4}
                            value={String(unit.payload.body ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, body: e.target.value },
                              })
                            }
                            placeholder="학생에게 보여줄 설명, 실습 전 확인 사항, 학습 팁을 입력하세요."
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
                          />
                        </label>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          <label className="text-xs space-y-1 block">
                            <span className="font-semibold text-[var(--fg-muted)] block">
                              참고 자료 URL (resourceUrl)
                            </span>
                            <input
                              type="text"
                              value={String(unit.payload.resourceUrl ?? "")}
                              onChange={(e) =>
                                patchUnit(unit.unitKey, {
                                  payload: { ...unit.payload, resourceUrl: e.target.value },
                                })
                              }
                              placeholder="https://... 또는 /roadmap"
                              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-mono"
                            />
                          </label>
                          <label className="text-xs space-y-1 block">
                            <span className="font-semibold text-[var(--fg-muted)] block">
                              자료 버튼 라벨 (resourceLabel)
                            </span>
                            <input
                              type="text"
                              value={String(unit.payload.resourceLabel ?? "")}
                              onChange={(e) =>
                                patchUnit(unit.unitKey, {
                                  payload: { ...unit.payload, resourceLabel: e.target.value },
                                })
                              }
                              placeholder="예: 학습 문서 열기"
                              className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                            />
                          </label>
                        </div>

                        <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 space-y-2">
                          <div className="text-[11px] font-semibold text-[var(--fg-muted)]">
                            선택 · 3단계 점진적 힌트 (쉘터/단계별 안내에 표시)
                          </div>
                          {[
                            "1단계 · 방향 잡기",
                            "2단계 · 핵심 원리",
                            "3단계 · 결정적 실마리",
                          ].map((label, stepIdx) => (
                            <label key={label} className="text-xs space-y-1 block">
                              <span className="text-[11px] font-semibold text-[var(--fg-muted)] block">
                                {label}
                              </span>
                              <input
                                type="text"
                                value={steps[stepIdx]}
                                onChange={(e) => {
                                  const nextSteps: [string, string, string] = [...steps] as [
                                    string,
                                    string,
                                    string,
                                  ];
                                  nextSteps[stepIdx] = e.target.value;
                                  patchUnit(unit.unitKey, {
                                    payload: { ...unit.payload, steps: nextSteps },
                                  });
                                }}
                                placeholder="비워두면 3단계 힌트를 숨깁니다"
                                className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs"
                              />
                            </label>
                          ))}
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isPending || !migrationReady}
                            onClick={() => handleSaveUnit(unit)}
                            className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>이 콘텐츠 저장</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {isEditing && unit.unitType === "quiz" && (() => {
                    const options = getQuizOptions(unit.payload);
                    return (
                      <div className="rounded-lg border border-[var(--primary)]/45 bg-[var(--surface)] p-3 space-y-2.5">
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            퀴즈 요약
                          </span>
                          <input
                            type="text"
                            value={unit.summary}
                            onChange={(e) => patchUnit(unit.unitKey, { summary: e.target.value })}
                            placeholder="예: 핵심 개념 이해도 점검"
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                          />
                        </label>

                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            질문 (question)
                          </span>
                          <textarea
                            rows={2}
                            value={String(unit.payload.question ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, question: e.target.value },
                              })
                            }
                            placeholder="학생에게 출제할 객관식 질문을 입력하세요."
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
                          />
                        </label>

                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[var(--fg-muted)]">
                              선택지 및 정답 체크
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                patchUnit(unit.unitKey, {
                                  payload: {
                                    ...unit.payload,
                                    options: [
                                      ...options,
                                      { label: `선택지 ${options.length + 1}`, isCorrect: false },
                                    ],
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--primary)] cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                              <span>선택지 추가</span>
                            </button>
                          </div>

                          {options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const next = options.map((o, i) => ({
                                    ...o,
                                    isCorrect: i === optIdx,
                                  }));
                                  patchUnit(unit.unitKey, {
                                    payload: { ...unit.payload, options: next },
                                  });
                                }}
                                className={`shrink-0 rounded border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                  opt.isCorrect
                                    ? "border-[var(--patina)] bg-[var(--patina)]/18 text-[var(--patina)]"
                                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                                }`}
                              >
                                {opt.isCorrect ? "✓ 정답" : "오답"}
                              </button>
                              <input
                                type="text"
                                value={opt.label}
                                onChange={(e) => {
                                  const next = options.map((o, i) =>
                                    i === optIdx ? { ...o, label: e.target.value } : o,
                                  );
                                  patchUnit(unit.unitKey, {
                                    payload: { ...unit.payload, options: next },
                                  });
                                }}
                                placeholder={`선택지 ${optIdx + 1}`}
                                className="flex-1 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                              />
                              {options.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = options.filter((_, i) => i !== optIdx);
                                    patchUnit(unit.unitKey, {
                                      payload: { ...unit.payload, options: next },
                                    });
                                  }}
                                  title="선택지 삭제"
                                  className="rounded border border-[var(--border)] p-1 text-[var(--fg-muted)] hover:text-red-500 cursor-pointer"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>

                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            정답 해설 (explanation)
                          </span>
                          <textarea
                            rows={2}
                            value={String(unit.payload.explanation ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, explanation: e.target.value },
                              })
                            }
                            placeholder="정답 이유와 보충 설명을 입력하세요."
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] p-2 text-xs"
                          />
                        </label>

                        <div className="flex justify-end">
                          <button
                            type="button"
                            disabled={isPending || !migrationReady}
                            onClick={() => handleSaveUnit(unit)}
                            className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
                          >
                            <Save className="h-3.5 w-3.5" />
                            <span>이 콘텐츠 저장</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}

                  {isEditing && (unit.unitType === "chapter" || unit.unitType === "spot") && (
                    <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] p-3 space-y-2.5">
                      <label className="text-xs space-y-1 block">
                        <span className="font-semibold text-[var(--fg-muted)] block">
                          챕터 · 거점 요약 설명
                        </span>
                        <input
                          type="text"
                          value={unit.summary}
                          onChange={(e) => patchUnit(unit.unitKey, { summary: e.target.value })}
                          placeholder="학습 목표나 핵심 명령어/주제를 요약해 주세요."
                          className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                        />
                      </label>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            연결 학습 자료 URL (resourceUrl)
                          </span>
                          <input
                            type="text"
                            value={String(unit.payload.resourceUrl ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, resourceUrl: e.target.value },
                              })
                            }
                            placeholder="https://... 또는 /..."
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs font-mono"
                          />
                        </label>
                        <label className="text-xs space-y-1 block">
                          <span className="font-semibold text-[var(--fg-muted)] block">
                            안내 / 공지 메모 (notice)
                          </span>
                          <input
                            type="text"
                            value={String(unit.payload.notice ?? "")}
                            onChange={(e) =>
                              patchUnit(unit.unitKey, {
                                payload: { ...unit.payload, notice: e.target.value },
                              })
                            }
                            placeholder="예: 실습 전 환경 점검 필수"
                            className="w-full rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-xs"
                          />
                        </label>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={isPending || !migrationReady}
                          onClick={() => handleSaveUnit(unit)}
                          className="inline-flex items-center gap-1 rounded bg-[var(--primary)] px-3 py-1 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>이 콘텐츠 저장</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

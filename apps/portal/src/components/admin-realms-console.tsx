"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lock,
  Save,
  SlidersHorizontal,
} from "lucide-react";
import {
  bulkSetRealmStatusAction,
  saveRealmConfigAction,
} from "@/app/admin/realms/actions";
import { REALM_REGIONS } from "@/lib/explorer-world";
import {
  CONTROLLED_REALMS,
  DEFAULT_REALM_UNITS,
  REALM_ACCESS_LABELS,
  REALM_STATUS_LABELS,
  type ControlledRealmMeta,
  type RealmAccessPolicy,
  type RealmConfigRow,
  type RealmControlStatus,
} from "@/lib/realm-control";
import type {
  AdminClassOption,
  RealmClassAccessRow,
} from "@/lib/realm-control-server";

interface AdminRealmsConsoleProps {
  initialConfigs: RealmConfigRow[];
  initialClassAccess: RealmClassAccessRow[];
  unitCounts: Record<string, number>;
  classes: AdminClassOption[];
  migrationReady: boolean;
}

const REGION_FILTERS = [
  { id: "all", label: "전체 권역 (18)" },
  { id: "hub", label: "아스트롤라베 환성 · 근교 답사" },
  ...REALM_REGIONS.filter((r) => r.id !== "all").map((r) => ({
    id: r.id,
    label: r.shortLabel,
  })),
];

export function AdminRealmsConsole({
  initialConfigs,
  initialClassAccess,
  unitCounts,
  classes,
  migrationReady,
}: AdminRealmsConsoleProps) {
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [configsByKey, setConfigsByKey] = useState<Record<string, RealmConfigRow>>(() => {
    const map: Record<string, RealmConfigRow> = {};
    for (const row of initialConfigs) {
      map[row.realm_key] = row;
    }
    return map;
  });
  const [classAccessByKey, setClassAccessByKey] = useState<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    for (const row of initialClassAccess) {
      if (!row.is_enabled) continue;
      map[row.realm_key] = [...(map[row.realm_key] ?? []), row.class_id];
    }
    return map;
  });
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  function getRowState(meta: ControlledRealmMeta): {
    status: RealmControlStatus;
    accessPolicy: RealmAccessPolicy;
    noticeBanner: string;
    classIds: string[];
  } {
    const row = configsByKey[meta.realmKey];
    return {
      status: row?.status ?? meta.defaultStatus,
      accessPolicy: row?.access_policy ?? "all",
      noticeBanner: row?.notice_banner ?? "",
      classIds: classAccessByKey[meta.realmKey] ?? [],
    };
  }

  function updateLocal(
    meta: ControlledRealmMeta,
    patch: Partial<{
      status: RealmControlStatus;
      access_policy: RealmAccessPolicy;
      notice_banner: string | null;
    }>,
  ) {
    setConfigsByKey((prev) => {
      const existing = prev[meta.realmKey];
      return {
        ...prev,
        [meta.realmKey]: {
          realm_key: meta.realmKey,
          status: patch.status ?? existing?.status ?? meta.defaultStatus,
          access_policy: patch.access_policy ?? existing?.access_policy ?? "all",
          display_name: existing?.display_name ?? null,
          subtitle: existing?.subtitle ?? null,
          notice_banner:
            patch.notice_banner !== undefined
              ? patch.notice_banner
              : existing?.notice_banner ?? null,
          direct_site_url: existing?.direct_site_url ?? meta.defaultDirectUrl ?? null,
          open_at: existing?.open_at ?? null,
          close_at: existing?.close_at ?? null,
          sort_order: existing?.sort_order ?? 0,
        },
      };
    });
  }

  function toggleClassForRealm(realmKey: string, classId: string) {
    setClassAccessByKey((prev) => {
      const current = prev[realmKey] ?? [];
      const next = current.includes(classId)
        ? current.filter((id) => id !== classId)
        : [...current, classId];
      return { ...prev, [realmKey]: next };
    });
  }

  function handleSaveRow(meta: ControlledRealmMeta) {
    const row = getRowState(meta);
    const existing = configsByKey[meta.realmKey];
    startTransition(async () => {
      const res = await saveRealmConfigAction({
        realmKey: meta.realmKey,
        status: row.status,
        accessPolicy: row.accessPolicy,
        displayName: existing?.display_name ?? null,
        subtitle: existing?.subtitle ?? null,
        noticeBanner: row.noticeBanner || null,
        directSiteUrl: existing?.direct_site_url ?? null,
        openAt: existing?.open_at ?? null,
        closeAt: existing?.close_at ?? null,
        classIds: row.classIds,
      });
      if (res.ok) {
        setMessage({ kind: "ok", text: `「${meta.name}」 권역 통제 설정을 저장했습니다.` });
      } else {
        setMessage({ kind: "err", text: res.error ?? "저장에 실패했습니다." });
      }
    });
  }

  function handleApplyPreset(
    label: string,
    realmKeys: string[],
    status: RealmControlStatus,
  ) {
    startTransition(async () => {
      const res = await bulkSetRealmStatusAction({ realmKeys, status });
      if (res.ok) {
        for (const key of realmKeys) {
          const meta = CONTROLLED_REALMS.find((r) => r.realmKey === key);
          if (meta) updateLocal(meta, { status });
        }
        setMessage({ kind: "ok", text: `프리셋 [${label}]을(를) 적용했습니다.` });
      } else {
        setMessage({ kind: "err", text: res.error ?? "프리셋 적용에 실패했습니다." });
      }
    });
  }

  const visibleRealms = CONTROLLED_REALMS.filter(
    (r) => regionFilter === "all" || r.regionId === regionFilter,
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>총괄 관리자 전용 · 전 권역 중앙 통제</span>
          </div>
          <h1 className="font-display text-2xl font-bold mt-2">전 권역 콘텐츠 통제 콘솔</h1>
          <p className="text-sm text-[var(--fg-muted)] mt-1">
            아스트롤라베 환성·근교 답사(피토니아 공방)·16대 대륙의 공개 상태, 반별 접근 권한,
            내부 챕터/미션을 코드 배포 없이 실시간으로 제어합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isPending || !migrationReady}
            onClick={() =>
              handleApplyPreset(
                "핵심 5개 권역 개방",
                ["nearfield", "network", "linux", "sweng", "data"],
                "open",
              )
            }
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] disabled:opacity-50 cursor-pointer"
          >
            핵심 5개 권역 일괄 개방
          </button>
          <button
            type="button"
            disabled={isPending || !migrationReady}
            onClick={() =>
              handleApplyPreset(
                "미개방 12대륙 오픈예정 고정",
                CONTROLLED_REALMS.filter((r) => !r.defaultDirectUrl).map((r) => r.realmKey),
                "coming_soon",
              )
            }
            className="rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] disabled:opacity-50 cursor-pointer"
          >
            예정 12대륙 일괄 오픈예정
          </button>
        </div>
      </div>

      {!migrationReady && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-4 text-sm flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">DB 마이그레이션(010_realm_control_additive.sql) 적용 필요</div>
            <p className="text-xs text-[var(--fg-muted)] mt-1">
              현재 코드 기본값(Fallback)으로 미리보기 중입니다. Supabase에{" "}
              <code className="font-mono">supabase/migrations/010_realm_control_additive.sql</code>을
              적용하면 실시간 저장·반영이 활성화됩니다.
            </p>
          </div>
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

      {/* Region Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {REGION_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setRegionFilter(f.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              regionFilter === f.id
                ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--border-strong)]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Realms Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleRealms.map((meta) => {
          const row = getRowState(meta);
          const defaultUnitCount = DEFAULT_REALM_UNITS[meta.realmKey]?.length ?? 0;
          const dbUnitCount = unitCounts[meta.realmKey] ?? 0;
          const detailHref =
            meta.realmKey === "network" ? "/admin/ping9" : `/admin/realms/${meta.realmKey}`;

          return (
            <div
              key={meta.realmKey}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 flex flex-col gap-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Compass className="h-4 w-4 text-[var(--primary)] shrink-0" />
                    <h2 className="font-display text-base font-bold">{meta.name}</h2>
                    <span className="font-mono text-[10.5px] rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[var(--fg-muted)]">
                      {meta.realmKey}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--fg-muted)] mt-0.5">{meta.subject}</p>
                </div>

                <Link
                  href={detailHref}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--primary)] shrink-0"
                >
                  <span>
                    {meta.realmKey === "network"
                      ? "Ping9 콘솔"
                      : `세부 콘텐츠 (${Math.max(defaultUnitCount, dbUnitCount)})`}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="text-xs space-y-1">
                  <span className="text-[var(--fg-muted)] font-semibold block">공개 상태</span>
                  <select
                    value={row.status}
                    onChange={(e) =>
                      updateLocal(meta, { status: e.target.value as RealmControlStatus })
                    }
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
                  <span className="text-[var(--fg-muted)] font-semibold block">접근 권한</span>
                  <select
                    value={row.accessPolicy}
                    onChange={(e) =>
                      updateLocal(meta, {
                        access_policy: e.target.value as RealmAccessPolicy,
                      })
                    }
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    {(Object.keys(REALM_ACCESS_LABELS) as RealmAccessPolicy[]).map((ap) => (
                      <option key={ap} value={ap}>
                        {REALM_ACCESS_LABELS[ap]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* Class Access Selector when class_only */}
              {row.accessPolicy === "class_only" && (
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 space-y-1.5">
                  <div className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center gap-1">
                    <Lock className="h-3 w-3 text-[var(--primary)]" />
                    <span>허용 반 선택 ({row.classIds.length}개 선택됨)</span>
                  </div>
                  {classes.length === 0 ? (
                    <div className="text-[11px] text-[var(--fg-muted)]">등록된 반이 없습니다.</div>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {classes.map((cls) => {
                        const checked = row.classIds.includes(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => toggleClassForRealm(meta.realmKey, cls.id)}
                            className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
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
                </div>
              )}

              {/* Notice Banner Input + Save */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={row.noticeBanner}
                  onChange={(e) => updateLocal(meta, { notice_banner: e.target.value })}
                  placeholder="권역 상단 공지 배너 문구 (선택)"
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={isPending || !migrationReady}
                  onClick={() => handleSaveRow(meta)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>저장</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  Code2,
  Compass,
  Eye,
  FileCode2,
  History,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  loadCmsRevisionsAction,
  publishCmsItemAction,
  rollbackCmsItemAction,
  saveCmsDraftAction,
} from "@/app/admin/content/actions";
import {
  CMS_CONTENT_STATUS_LABELS,
  CMS_CONTENT_TYPES,
  CMS_CONTENT_TYPE_META,
  getDefaultPayloadForType,
  sanitizeCmsPayload,
  type CmsContentItem,
  type CmsContentRevision,
  type CmsContentStatus,
  type CmsContentType,
} from "@/lib/cms/types";
import { CONTROLLED_REALMS, type ControlledRealmMeta } from "@/lib/realm-control";

interface AdminContentStudioProps {
  initialItems: CmsContentItem[];
  migrationReady: boolean;
  initialRealmKey?: string;
}

interface PlanetGroupMeta {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly realmKeys: readonly string[];
}

const PLANET_GROUPS: readonly PlanetGroupMeta[] = [
  {
    id: "hub",
    label: "중앙 거점 · 지구 탐사",
    shortLabel: "중앙 거점",
    realmKeys: ["nearfield", "shelter", "python", "sql"],
  },
  {
    id: "earth",
    label: "지구 · 공통 기초",
    shortLabel: "지구 · 기초",
    realmKeys: ["git", "network"],
  },
  {
    id: "secura",
    label: "시큐라 행성 · 보안",
    shortLabel: "시큐라 · 보안",
    realmKeys: ["linux", "crypto"],
  },
  {
    id: "hexaris",
    label: "헥사리스 행성 · 인프라",
    shortLabel: "헥사리스 · 인프라",
    realmKeys: ["virtualization", "docker", "kubernetes", "cloud"],
  },
  {
    id: "asciia",
    label: "아스키아 행성 · 프론트엔드",
    shortLabel: "아스키아 · 프론트",
    realmKeys: ["hyperia", "componenta"],
  },
  {
    id: "boolia",
    label: "불리아 행성 · 풀스택",
    shortLabel: "불리아 · 풀스택",
    realmKeys: ["sweng", "cicd", "serva"],
  },
  {
    id: "logica",
    label: "로지카 행성 · 데이터",
    shortLabel: "로지카 · 데이터",
    realmKeys: ["data"],
  },
  {
    id: "langlia",
    label: "랑글리아 행성 · AI",
    shortLabel: "랑글리아 · AI",
    realmKeys: ["ml", "agent"],
  },
];

interface EditorDraftState {
  id?: string;
  realmKey: string;
  unitKey: string;
  contentType: CmsContentType;
  title: string;
  summary: string;
  sortOrder: number;
  status: CmsContentStatus;
  payloadText: string;
  publishedVersion: number;
  publishedAt: string | null;
  isNew: boolean;
}

const TYPE_ICON_MAP: Record<CmsContentType, React.ComponentType<{ className?: string }>> = {
  slg_stage: Compass,
  deep_guide: BookOpen,
  practice_quest: Code2,
  realm_briefing: Layers,
};

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  try {
    return new Intl.DateTimeFormat("ko-KR", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function itemToEditorState(item: CmsContentItem): EditorDraftState {
  return {
    id: item.id,
    realmKey: item.realm_key,
    unitKey: item.unit_key,
    contentType: item.content_type,
    title: item.title,
    summary: item.summary ?? "",
    sortOrder: item.sort_order ?? 0,
    status: item.status,
    payloadText: JSON.stringify(item.draft_payload ?? {}, null, 2),
    publishedVersion: item.published_version ?? 0,
    publishedAt: item.published_at,
    isNew: false,
  };
}

function createNewEditorState(
  realmKey: string,
  contentType: CmsContentType,
  existingCount: number,
): EditorDraftState {
  const num = String(existingCount + 1).padStart(2, "0");
  const prefixByType: Record<CmsContentType, string> = {
    slg_stage: `stage-${num}`,
    deep_guide: `guide-${num}`,
    practice_quest: `quest-${num}`,
    realm_briefing: `briefing-${num}`,
  };
  const titleByType: Record<CmsContentType, string> = {
    slg_stage: `새 시나리오 스테이지 ${num}`,
    deep_guide: `새 심화 가이드 ${num}`,
    practice_quest: `새 실습 퀘스트 ${num}`,
    realm_briefing: `권역 입항 브리핑 ${num}`,
  };

  return {
    realmKey,
    unitKey: prefixByType[contentType],
    contentType,
    title: titleByType[contentType],
    summary: CMS_CONTENT_TYPE_META[contentType].description,
    sortOrder: existingCount + 1,
    status: "draft",
    payloadText: JSON.stringify(getDefaultPayloadForType(contentType), null, 2),
    publishedVersion: 0,
    publishedAt: null,
    isNew: true,
  };
}

function parsePayloadText(
  contentType: CmsContentType,
  payloadText: string,
): { ok: true; payload: Record<string, unknown> } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(payloadText);
    const sanitized = sanitizeCmsPayload(contentType, parsed);
    if (!sanitized.ok) {
      return { ok: false, error: sanitized.error };
    }
    return { ok: true, payload: sanitized.payload };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? `JSON 구문 오류: ${err.message}` : "유효한 JSON 형식이 아닙니다.",
    };
  }
}

function LivePayloadPreview({
  editor,
  payload,
}: {
  editor: EditorDraftState;
  payload: Record<string, unknown> | null;
}) {
  if (!payload) {
    return (
      <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
        JSON 구문 오류를 수정하면 실시간 미리보기가 표시됩니다.
      </div>
    );
  }

  const TypeIcon = TYPE_ICON_MAP[editor.contentType];

  return (
    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--border)] pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/40 bg-[var(--primary)]/10 px-2 py-0.5 text-[10.5px] font-bold text-[var(--primary)]">
              <TypeIcon className="h-3 w-3" />
              <span>{CMS_CONTENT_TYPE_META[editor.contentType].shortLabel}</span>
            </span>
            <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--fg-muted)]">
              {editor.unitKey || "(unit_key 미입력)"}
            </span>
          </div>
          <h3 className="mt-1.5 font-display text-base font-bold text-[var(--fg)] break-words">
            {editor.title || "(제목 미입력)"}
          </h3>
          {editor.summary && (
            <p className="mt-0.5 text-xs text-[var(--fg-muted)] leading-relaxed">
              {editor.summary}
            </p>
          )}
        </div>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${
            editor.status === "published"
              ? "border-[var(--patina)]/50 bg-[var(--patina)]/12 text-[var(--patina)]"
              : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
          }`}
        >
          {CMS_CONTENT_STATUS_LABELS[editor.status]}
          {editor.publishedVersion > 0 ? ` v${editor.publishedVersion}` : ""}
        </span>
      </div>

      {/* Type-specific preview */}
      {editor.contentType === "slg_stage" && (
        <div className="space-y-2.5 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
              <span className="text-[10px] text-[var(--fg-muted)] block">거점 · 멘토</span>
              <span className="font-mono font-semibold text-[var(--fg)]">
                {String(payload.territoryId ?? "-")} / {String(payload.mentorId ?? "-")}
              </span>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
              <span className="text-[10px] text-[var(--fg-muted)] block">핵심 산출물</span>
              <span className="font-semibold text-[var(--fg)] truncate block">
                {String(payload.deliverable ?? "-")}
              </span>
            </div>
          </div>

          {Array.isArray(payload.steps) && payload.steps.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-[var(--fg-muted)]">
                진행 스텝 ({payload.steps.length})
              </div>
              {payload.steps.slice(0, 4).map((step, idx) => {
                const rec = (step && typeof step === "object" ? step : {}) as Record<string, unknown>;
                const stepType = String(rec.type ?? "dialogue");
                if (stepType === "decision") {
                  const choices = Array.isArray(rec.choices) ? rec.choices : [];
                  return (
                    <div
                      key={idx}
                      className="rounded-lg border border-[var(--primary)]/35 bg-[var(--surface)] p-2.5 space-y-1.5"
                    >
                      <div className="text-[11px] font-bold text-[var(--primary)]">
                        의사결정 #{idx + 1}: {String(rec.prompt ?? "")}
                      </div>
                      <div className="space-y-1">
                        {choices.map((ch, cIdx) => {
                          const c = (ch && typeof ch === "object" ? ch : {}) as Record<string, unknown>;
                          return (
                            <div
                              key={cIdx}
                              className="flex items-center justify-between gap-2 rounded border border-[var(--border)] bg-[var(--bg)] px-2 py-1 text-[11px]"
                            >
                              <span className="truncate">{String(c.label ?? `선택지 ${cIdx + 1}`)}</span>
                              {typeof c.xp === "number" && (
                                <span className="font-mono text-[10px] font-bold text-[var(--patina)] shrink-0">
                                  +{c.xp} XP
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5"
                  >
                    <div className="text-[10.5px] font-bold text-[var(--primary)]">
                      {String(rec.speaker ?? "멘토")}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-[var(--fg)] leading-relaxed">
                      {String(rec.text ?? "")}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {editor.contentType === "deep_guide" && (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {typeof payload.badge === "string" && payload.badge && (
              <span className="rounded border border-[var(--primary)]/40 bg-[var(--primary)]/10 px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--primary)]">
                {payload.badge}
              </span>
            )}
            {typeof payload.readingMinutes === "number" && (
              <span className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                예상 학습 시간 {payload.readingMinutes}분
              </span>
            )}
          </div>
          {typeof payload.subtitle === "string" && payload.subtitle && (
            <div className="font-semibold text-[var(--fg)]">{payload.subtitle}</div>
          )}
          {typeof payload.body_markdown === "string" && (
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 font-mono text-[11px] leading-relaxed text-[var(--fg)]">
              {payload.body_markdown}
            </pre>
          )}
          {Array.isArray(payload.tacticsCodex) && payload.tacticsCodex.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-[var(--fg-muted)]">
                핵심 전법 요약 ({payload.tacticsCodex.length})
              </div>
              {payload.tacticsCodex.map((t, idx) => {
                const rec = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2"
                  >
                    <div className="font-semibold text-[var(--fg)]">{String(rec.title ?? "")}</div>
                    <div className="text-[11px] text-[var(--fg-muted)]">
                      {String(rec.summary ?? "")}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {editor.contentType === "practice_quest" && (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[10.5px]">
              <Terminal className="h-3 w-3 text-[var(--primary)]" />
              <span>{String(payload.questMode ?? "python_code")}</span>
            </span>
            {typeof payload.xpReward === "number" && (
              <span className="font-mono text-[11px] font-bold text-[var(--patina)] tabular-nums">
                보상 +{payload.xpReward} XP
              </span>
            )}
          </div>
          {typeof payload.instruction === "string" && (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-[11.5px] leading-relaxed">
              {payload.instruction}
            </div>
          )}
          {typeof payload.starterCode === "string" && (
            <div>
              <div className="text-[10.5px] font-bold text-[var(--fg-muted)] mb-1">시작 코드</div>
              <pre className="max-h-28 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 font-mono text-[11px]">
                {payload.starterCode}
              </pre>
            </div>
          )}
          {typeof payload.expectedOutput === "string" && payload.expectedOutput && (
            <div className="rounded-lg border border-[var(--patina)]/40 bg-[var(--patina)]/10 px-2.5 py-1.5 font-mono text-[11px] text-[var(--patina)]">
              기대 출력: {payload.expectedOutput}
            </div>
          )}
          {Array.isArray(payload.hints) && payload.hints.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-[var(--fg-muted)]">
                3단계 힌트 ({payload.hints.length})
              </div>
              {payload.hints.map((h, idx) => (
                <div
                  key={idx}
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--fg-muted)]"
                >
                  {idx + 1}. {String(h)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editor.contentType === "realm_briefing" && (
        <div className="space-y-2.5 text-xs">
          {typeof payload.quote === "string" && payload.quote && (
            <blockquote className="rounded-lg border-l-2 border-[var(--primary)] bg-[var(--surface)] px-3 py-2 italic text-[var(--fg)]">
              &ldquo;{payload.quote}&rdquo;
            </blockquote>
          )}
          {typeof payload.arrivalBriefing === "string" && payload.arrivalBriefing && (
            <p className="text-[11.5px] leading-relaxed text-[var(--fg)]">
              {payload.arrivalBriefing}
            </p>
          )}
          {Array.isArray(payload.mascotTips) && payload.mascotTips.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10.5px] font-bold text-[var(--fg-muted)]">탐험 팁</div>
              {payload.mascotTips.map((tip, idx) => (
                <div
                  key={idx}
                  className="rounded border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px]"
                >
                  {String(tip)}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function AdminContentStudio({
  initialItems,
  migrationReady,
  initialRealmKey,
}: AdminContentStudioProps) {
  const validInitialRealm = useMemo(() => {
    if (initialRealmKey && CONTROLLED_REALMS.some((r) => r.realmKey === initialRealmKey)) {
      return initialRealmKey;
    }
    return CONTROLLED_REALMS[0]?.realmKey ?? "nearfield";
  }, [initialRealmKey]);

  const [items, setItems] = useState<CmsContentItem[]>(initialItems);
  const [selectedRealmKey, setSelectedRealmKey] = useState<string>(validInitialRealm);
  const [realmSearch, setRealmSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | CmsContentType>("all");
  const [editor, setEditor] = useState<EditorDraftState>(() => {
    const firstInRealm = initialItems.find((it) => it.realm_key === validInitialRealm);
    return firstInRealm
      ? itemToEditorState(firstInRealm)
      : createNewEditorState(validInitialRealm, "slg_stage", 0);
  });
  const [changeNote, setChangeNote] = useState("");
  const [revisions, setRevisions] = useState<CmsContentRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const realmByKey = useMemo(
    () => new Map(CONTROLLED_REALMS.map((r) => [r.realmKey, r])),
    [],
  );

  const selectedRealmMeta: ControlledRealmMeta =
    realmByKey.get(selectedRealmKey) ?? CONTROLLED_REALMS[0];

  // Counts per realm
  const countsByRealm = useMemo(() => {
    const map: Record<string, { published: number; draft: number; total: number }> = {};
    for (const item of items) {
      const curr = map[item.realm_key] ?? { published: 0, draft: 0, total: 0 };
      curr.total += 1;
      if (item.status === "published") curr.published += 1;
      else if (item.status === "draft") curr.draft += 1;
      map[item.realm_key] = curr;
    }
    return map;
  }, [items]);

  // 7-planet tree with search filter
  const groupedPlanets = useMemo(() => {
    const query = realmSearch.trim().toLowerCase();
    const assigned = new Set<string>();

    const groups = PLANET_GROUPS.map((group) => {
      const realms = group.realmKeys
        .map((key) => {
          const found = realmByKey.get(key);
          if (found) assigned.add(key);
          return found;
        })
        .filter((r): r is ControlledRealmMeta => Boolean(r))
        .filter((r) => {
          if (!query) return true;
          return (
            r.name.toLowerCase().includes(query) ||
            r.englishName.toLowerCase().includes(query) ||
            r.realmKey.toLowerCase().includes(query) ||
            group.label.toLowerCase().includes(query)
          );
        });
      return { ...group, realms };
    }).filter((g) => g.realms.length > 0);

    const unassigned = CONTROLLED_REALMS.filter((r) => !assigned.has(r.realmKey)).filter((r) => {
      if (!query) return true;
      return (
        r.name.toLowerCase().includes(query) ||
        r.realmKey.toLowerCase().includes(query)
      );
    });
    if (unassigned.length > 0) {
      groups.push({
        id: "other",
        label: "기타 권역",
        shortLabel: "기타",
        realmKeys: unassigned.map((r) => r.realmKey),
        realms: unassigned,
      });
    }
    return groups;
  }, [realmByKey, realmSearch]);

  const realmItems = useMemo(() => {
    return items
      .filter((it) => it.realm_key === selectedRealmKey)
      .filter((it) => (typeFilter === "all" ? true : it.content_type === typeFilter))
      .sort((a, b) => a.sort_order - b.sort_order || a.unit_key.localeCompare(b.unit_key));
  }, [items, selectedRealmKey, typeFilter]);

  const parsedPayload = useMemo(
    () => parsePayloadText(editor.contentType, editor.payloadText),
    [editor.contentType, editor.payloadText],
  );

  // Load revisions whenever an existing DB item is selected
  useEffect(() => {
    const itemId = editor.id;
    if (!itemId || !migrationReady) {
      setRevisions([]);
      return;
    }

    let cancelled = false;
    setLoadingRevisions(true);
    loadCmsRevisionsAction(itemId)
      .then((res) => {
        if (!cancelled && res.ok) {
          setRevisions(res.revisions);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingRevisions(false);
      });

    return () => {
      cancelled = true;
    };
  }, [editor.id, editor.publishedVersion, migrationReady]);

  function handleSelectRealm(realmKey: string) {
    setSelectedRealmKey(realmKey);
    setFeedback(null);
    const list = items
      .filter((it) => it.realm_key === realmKey)
      .sort((a, b) => a.sort_order - b.sort_order);
    if (list.length > 0) {
      setEditor(itemToEditorState(list[0]));
    } else {
      setEditor(createNewEditorState(realmKey, "slg_stage", 0));
    }
  }

  function handleSelectItem(item: CmsContentItem) {
    setFeedback(null);
    setEditor(itemToEditorState(item));
  }

  function handleStartNewItem(contentType: CmsContentType) {
    setFeedback(null);
    const countInRealm = items.filter(
      (it) => it.realm_key === selectedRealmKey && it.content_type === contentType,
    ).length;
    setEditor(createNewEditorState(selectedRealmKey, contentType, countInRealm));
  }

  function handleFormatJson() {
    if (!parsedPayload.ok) {
      setFeedback({ kind: "err", text: parsedPayload.error });
      return;
    }
    setEditor((prev) => ({
      ...prev,
      payloadText: JSON.stringify(parsedPayload.payload, null, 2),
    }));
    setFeedback({ kind: "ok", text: "JSON 페이로드를 보기 좋게 정리했습니다." });
  }

  function handleApplyStarterTemplate() {
    const starter = getDefaultPayloadForType(editor.contentType);
    setEditor((prev) => ({
      ...prev,
      payloadText: JSON.stringify(starter, null, 2),
    }));
    setFeedback({
      kind: "ok",
      text: `${CMS_CONTENT_TYPE_META[editor.contentType].shortLabel} 기본 템플릿을 채웠습니다.`,
    });
  }

  function upsertLocalItem(saved: CmsContentItem) {
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.id === saved.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = saved;
        return next;
      }
      return [...prev, saved];
    });
  }

  function handleSaveDraft() {
    if (!parsedPayload.ok) {
      setFeedback({ kind: "err", text: parsedPayload.error });
      return;
    }
    if (!editor.unitKey.trim() || !editor.title.trim()) {
      setFeedback({ kind: "err", text: "유닛 키(unitKey)와 제목은 필수 입력 항목입니다." });
      return;
    }

    if (!migrationReady) {
      // Local fallback preview save
      const nowIso = new Date().toISOString();
      const localItem: CmsContentItem = {
        id: editor.id ?? `local-${Date.now().toString(36)}`,
        realm_key: editor.realmKey,
        unit_key: editor.unitKey.trim(),
        content_type: editor.contentType,
        title: editor.title.trim(),
        summary: editor.summary.trim() || null,
        status: "draft",
        draft_payload: parsedPayload.payload,
        published_payload: null,
        published_version: 0,
        sort_order: editor.sortOrder,
        updated_by: null,
        published_by: null,
        published_at: null,
        created_at: nowIso,
        updated_at: nowIso,
      };
      upsertLocalItem(localItem);
      setEditor(itemToEditorState(localItem));
      setFeedback({
        kind: "ok",
        text: "로컬 프리뷰 초안에 반영했습니다. (019 마이그레이션 적용 후 DB에 영구 저장됩니다.)",
      });
      return;
    }

    startTransition(async () => {
      const res = await saveCmsDraftAction({
        id: editor.isNew ? undefined : editor.id,
        realm_key: editor.realmKey,
        unit_key: editor.unitKey.trim(),
        content_type: editor.contentType,
        title: editor.title.trim(),
        summary: editor.summary.trim() || null,
        draft_payload: parsedPayload.payload,
        sort_order: editor.sortOrder,
      });

      if (res.ok && res.item) {
        upsertLocalItem(res.item);
        setEditor(itemToEditorState(res.item));
        setFeedback({ kind: "ok", text: `「${res.item.title}」 초안을 저장했습니다.` });
      } else {
        setFeedback({ kind: "err", text: res.error ?? "초안 저장에 실패했습니다." });
      }
    });
  }

  function handlePublish() {
    if (!migrationReady) {
      setFeedback({
        kind: "err",
        text: "DB 마이그레이션(019_content_cms_additive.sql) 적용 후에 즉시 배포를 사용할 수 있습니다.",
      });
      return;
    }
    if (!parsedPayload.ok) {
      setFeedback({ kind: "err", text: parsedPayload.error });
      return;
    }
    if (!editor.unitKey.trim() || !editor.title.trim()) {
      setFeedback({ kind: "err", text: "유닛 키(unitKey)와 제목을 먼저 입력해 주세요." });
      return;
    }

    startTransition(async () => {
      // Save latest draft before publishing so live payload matches editor
      const draftRes = await saveCmsDraftAction({
        id: editor.isNew ? undefined : editor.id,
        realm_key: editor.realmKey,
        unit_key: editor.unitKey.trim(),
        content_type: editor.contentType,
        title: editor.title.trim(),
        summary: editor.summary.trim() || null,
        draft_payload: parsedPayload.payload,
        sort_order: editor.sortOrder,
      });

      if (!draftRes.ok || !draftRes.item) {
        setFeedback({ kind: "err", text: draftRes.error ?? "배포 전 초안 저장에 실패했습니다." });
        return;
      }

      const pubRes = await publishCmsItemAction({
        itemId: draftRes.item.id,
        realmKey: draftRes.item.realm_key,
        changeNote: changeNote.trim() || null,
      });

      if (pubRes.ok && pubRes.item) {
        upsertLocalItem(pubRes.item);
        setEditor(itemToEditorState(pubRes.item));
        setChangeNote("");
        setFeedback({
          kind: "ok",
          text: `「${pubRes.item.title}」 v${pubRes.item.published_version} 배포를 완료했습니다.`,
        });
      } else {
        setFeedback({ kind: "err", text: pubRes.error ?? "콘텐츠 배포에 실패했습니다." });
      }
    });
  }

  function handleRollback(version: number, publishNow: boolean) {
    if (!editor.id || !migrationReady) return;
    startTransition(async () => {
      const res = await rollbackCmsItemAction({
        itemId: editor.id!,
        realmKey: editor.realmKey,
        version,
        publishNow,
      });
      if (res.ok && res.item) {
        upsertLocalItem(res.item);
        setEditor(itemToEditorState(res.item));
        setFeedback({
          kind: "ok",
          text: publishNow
            ? `v${version} 리비전으로 복원하여 v${res.item.published_version} 즉시 배포했습니다.`
            : `v${version} 리비전을 초안(Draft)으로 불러왔습니다.`,
        });
      } else {
        setFeedback({ kind: "err", text: res.error ?? "리비전 복원에 실패했습니다." });
      }
    });
  }

  return (
    <div
      data-qa="scr-admin-04-cms"
      className="p-4 sm:p-6 max-w-[1600px] mx-auto space-y-4"
    >
      {/* Top Header */}
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            <BookOpenCheck className="h-3.5 w-3.5" />
            <span>CONTENT CMS STUDIO · 7행성 · 16대 대륙</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-[var(--fg)]">
            콘텐츠 CMS 스튜디오
          </h1>
          <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
            SLG 스테이지 · 심화 가이드 도감 · 실습 퀘스트 · 권역 브리핑을 초안 편집, 실시간 미리보기, 버전 배포/롤백으로 관리합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/realms/${encodeURIComponent(selectedRealmMeta.realmKey)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--primary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>이 권역 접근 통제</span>
          </Link>
          <Link
            href={`/api/cms/${encodeURIComponent(selectedRealmMeta.realmKey)}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--fg)] hover:border-[var(--primary)]"
          >
            <FileCode2 className="h-3.5 w-3.5 text-[var(--patina)]" />
            <span>공개 JSON API 확인</span>
          </Link>
        </div>
      </header>

      {/* Migration Status Banner */}
      {!migrationReady && (
        <div className="rounded-xl border border-amber-500/45 bg-amber-500/10 p-3.5 text-xs flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-[var(--fg)]">
              CMS DB 마이그레이션(019_content_cms_additive.sql) 미적용 — 로컬 초안 프리뷰 모드로 동작 중입니다
            </div>
            <p className="text-[var(--fg-muted)]">
              Supabase에 <code className="font-mono">supabase/migrations/019_content_cms_additive.sql</code>을
              적용하면 초안 영구 저장, 즉시 배포, 리비전 롤백이 활성화됩니다. 현재 화면에서도 콘텐츠 작성과 실시간 미리보기를 테스트할 수 있습니다.
            </p>
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center gap-2 ${
            feedback.kind === "ok"
              ? "border-[var(--patina)]/50 bg-[var(--patina)]/10 text-[var(--patina)]"
              : "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
          }`}
        >
          {feedback.kind === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* 3-Pane Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANE: 7 Planets & Realms Tree */}
        <aside
          data-qa="zone-admin-02-planet-tree"
          className="xl:col-span-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-3.5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-[var(--fg)]">
              7행성 · 권역 트리
            </h2>
            <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums text-[var(--fg-muted)]">
              {CONTROLLED_REALMS.length}개 권역
            </span>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--fg-muted)]" />
            <input
              type="text"
              value={realmSearch}
              onChange={(e) => setRealmSearch(e.target.value)}
              placeholder="권역 이름 또는 키 검색..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] pl-8 pr-2.5 py-1.5 text-xs text-[var(--fg)] placeholder:text-[var(--fg-muted)]"
            />
          </div>

          <div className="space-y-3 max-h-[68vh] overflow-y-auto pr-0.5">
            {groupedPlanets.map((group) => (
              <div key={group.id} className="space-y-1">
                <div className="px-2 pt-1 text-[10.5px] font-bold tracking-wider text-[var(--fg-muted)]">
                  {group.label}
                </div>
                {group.realms.map((realm) => {
                  const active = realm.realmKey === selectedRealmKey;
                  const counts = countsByRealm[realm.realmKey] ?? {
                    published: 0,
                    draft: 0,
                    total: 0,
                  };
                  return (
                    <button
                      key={realm.realmKey}
                      type="button"
                      onClick={() => handleSelectRealm(realm.realmKey)}
                      className={`w-full text-left rounded-xl border px-2.5 py-2 transition cursor-pointer ${
                        active
                          ? "border-[var(--primary)] bg-[var(--primary)]/12"
                          : "border-transparent hover:border-[var(--border)] hover:bg-[var(--bg)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className={`text-xs font-bold truncate ${
                            active ? "text-[var(--primary)]" : "text-[var(--fg)]"
                          }`}
                        >
                          {realm.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0 font-mono text-[10px] tabular-nums">
                          {counts.published > 0 && (
                            <span
                              title="배포됨"
                              className="rounded border border-[var(--patina)]/40 bg-[var(--patina)]/12 px-1.5 py-0.5 font-bold text-[var(--patina)]"
                            >
                              P {counts.published}
                            </span>
                          )}
                          {counts.draft > 0 && (
                            <span
                              title="초안"
                              className="rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-bold text-[var(--fg-muted)]"
                            >
                              D {counts.draft}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-[var(--fg-muted)] truncate">
                        {realm.realmKey}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER PANE: Unit List + Structured Content Editor */}
        <section
          data-qa="zone-admin-03-editor"
          className="xl:col-span-5 space-y-4"
        >
          {/* Realm Unit List */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--fg)]">
                  {selectedRealmMeta.name}
                </h2>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  {selectedRealmMeta.subject}
                </p>
              </div>
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[10.5px] font-bold tabular-nums text-[var(--fg-muted)]">
                {realmItems.length}건
              </span>
            </div>

            {/* Add New Content Type Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[var(--fg-muted)] mr-0.5">
                새 콘텐츠 추가:
              </span>
              {CMS_CONTENT_TYPES.map((type) => {
                const Icon = TYPE_ICON_MAP[type];
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => handleStartNewItem(type)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                  >
                    <Plus className="h-3 w-3 text-[var(--primary)]" />
                    <Icon className="h-3 w-3" />
                    <span>{CMS_CONTENT_TYPE_META[type].shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Type Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setTypeFilter("all")}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                  typeFilter === "all"
                    ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                }`}
              >
                전체
              </button>
              {CMS_CONTENT_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTypeFilter(type)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                    typeFilter === type
                      ? "border-[var(--primary)] bg-[var(--primary)] text-white"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)]"
                  }`}
                >
                  {CMS_CONTENT_TYPE_META[type].shortLabel}
                </button>
              ))}
            </div>

            {/* Items */}
            {realmItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)]/60 p-4 text-center text-xs text-[var(--fg-muted)]">
                이 권역에 등록된 CMS 콘텐츠가 아직 없습니다. 상단의 유형 버튼으로 새 초안을 작성해 보세요.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
                {realmItems.map((item) => {
                  const selected = !editor.isNew && editor.id === item.id;
                  const Icon = TYPE_ICON_MAP[item.content_type];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectItem(item)}
                      className={`w-full text-left rounded-xl border px-3 py-2 flex items-center justify-between gap-2 transition cursor-pointer ${
                        selected
                          ? "border-[var(--primary)] bg-[var(--primary)]/10"
                          : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <Icon className="h-3.5 w-3.5 text-[var(--primary)] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[var(--fg)] truncate">
                            {item.title}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--fg-muted)] truncate">
                            {item.unit_key} · {CMS_CONTENT_TYPE_META[item.content_type].shortLabel}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${
                          item.status === "published"
                            ? "border-[var(--patina)]/45 bg-[var(--patina)]/12 text-[var(--patina)]"
                            : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                        }`}
                      >
                        {CMS_CONTENT_STATUS_LABELS[item.status]}
                        {item.published_version > 0 ? ` v${item.published_version}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Content Editor Form */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold text-[var(--fg)]">
                  {editor.isNew ? "새 콘텐츠 초안 작성" : "콘텐츠 편집"}
                </span>
                <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10px] font-bold text-[var(--primary)]">
                  {CMS_CONTENT_TYPE_META[editor.contentType].shortLabel}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleApplyStarterTemplate}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>기본 템플릿</span>
                </button>
                <button
                  type="button"
                  onClick={handleFormatJson}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                >
                  <FileCode2 className="h-3 w-3" />
                  <span>JSON 정렬</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="text-xs space-y-1">
                <span className="font-semibold text-[var(--fg-muted)] block">콘텐츠 유형</span>
                <select
                  value={editor.contentType}
                  disabled={!editor.isNew}
                  onChange={(e) => {
                    const nextType = e.target.value as CmsContentType;
                    setEditor((prev) => ({
                      ...prev,
                      contentType: nextType,
                      payloadText: JSON.stringify(getDefaultPayloadForType(nextType), null, 2),
                    }));
                  }}
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-65"
                >
                  {CMS_CONTENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {CMS_CONTENT_TYPE_META[type].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs space-y-1">
                <span className="font-semibold text-[var(--fg-muted)] block">유닛 키 (unit_key)</span>
                <input
                  type="text"
                  value={editor.unitKey}
                  onChange={(e) => setEditor((prev) => ({ ...prev, unitKey: e.target.value }))}
                  placeholder={CMS_CONTENT_TYPE_META[editor.contentType].unitKeyPlaceholder}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs"
                />
              </label>

              <label className="text-xs space-y-1 sm:col-span-2">
                <span className="font-semibold text-[var(--fg-muted)] block">제목 (title)</span>
                <input
                  type="text"
                  value={editor.title}
                  onChange={(e) => setEditor((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="학습자에게 표시될 콘텐츠 제목"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs font-semibold"
                />
              </label>

              <label className="text-xs space-y-1 sm:col-span-2">
                <span className="font-semibold text-[var(--fg-muted)] block">요약 (summary)</span>
                <input
                  type="text"
                  value={editor.summary}
                  onChange={(e) => setEditor((prev) => ({ ...prev, summary: e.target.value }))}
                  placeholder="한 줄 설명 또는 학습 목표"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
                />
              </label>

              <label className="text-xs space-y-1">
                <span className="font-semibold text-[var(--fg-muted)] block">정렬 순서 (sort_order)</span>
                <input
                  type="number"
                  value={editor.sortOrder}
                  onChange={(e) =>
                    setEditor((prev) => ({
                      ...prev,
                      sortOrder: Number.parseInt(e.target.value || "0", 10) || 0,
                    }))
                  }
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs tabular-nums"
                />
              </label>

              <div className="text-xs space-y-1 flex flex-col justify-end">
                <div
                  className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold flex items-center gap-1.5 ${
                    parsedPayload.ok
                      ? "border-[var(--patina)]/45 bg-[var(--patina)]/10 text-[var(--patina)]"
                      : "border-red-500/45 bg-red-500/10 text-red-600 dark:text-red-400"
                  }`}
                >
                  {parsedPayload.ok ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>JSON 스키마 검증 통과</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{parsedPayload.error}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <label className="block text-xs space-y-1">
              <span className="font-semibold text-[var(--fg-muted)] block">
                구조화 JSON 페이로드 (draft_payload)
              </span>
              <textarea
                rows={14}
                spellCheck={false}
                value={editor.payloadText}
                onChange={(e) => setEditor((prev) => ({ ...prev, payloadText: e.target.value }))}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-3 font-mono text-[11.5px] leading-relaxed text-[var(--fg)] focus:border-[var(--primary)] focus:outline-none"
              />
            </label>
          </div>
        </section>

        {/* RIGHT PANE: Live Preview + Publish / Rollback Controls */}
        <aside
          data-qa="zone-admin-04-preview"
          className="xl:col-span-4 space-y-4"
        >
          {/* Live Preview Card */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
              <div className="flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-[var(--primary)]" />
                <h2 className="font-display text-sm font-bold text-[var(--fg)]">
                  실시간 미리보기
                </h2>
              </div>
              <span className="font-mono text-[10.5px] text-[var(--fg-muted)]">
                {editor.realmKey}/{editor.unitKey || "new"}
              </span>
            </div>

            <LivePayloadPreview
              editor={editor}
              payload={parsedPayload.ok ? parsedPayload.payload : null}
            />
          </div>

          {/* Draft / Publish Control Box */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <h2 className="font-display text-sm font-bold text-[var(--fg)] border-b border-[var(--border)] pb-2">
              저장 · 배포 제어
            </h2>

            <label className="block text-xs space-y-1">
              <span className="font-semibold text-[var(--fg-muted)] block">
                배포 변경 메모 (선택)
              </span>
              <input
                type="text"
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                placeholder="예: 1단계 힌트 문구 보완 및 오타 수정"
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 text-xs"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-qa="ui-admin-07-save-draft"
                disabled={isPending || !parsedPayload.ok}
                onClick={handleSaveDraft}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)] hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-50 cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                <span>초안 저장 (Draft)</span>
              </button>

              <button
                type="button"
                data-qa="ui-admin-08-publish"
                disabled={isPending || !parsedPayload.ok || !migrationReady}
                onClick={handlePublish}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--primary)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-50 cursor-pointer"
              >
                {isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>즉시 배포 (Publish)</span>
              </button>
            </div>

            {editor.publishedAt && (
              <div className="text-[11px] text-[var(--fg-muted)] tabular-nums">
                최근 배포: v{editor.publishedVersion} ({formatDateTime(editor.publishedAt)})
              </div>
            )}
          </div>

          {/* Revision History & Rollback */}
          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
              <div className="flex items-center gap-1.5">
                <History className="h-4 w-4 text-[var(--primary)]" />
                <h2 className="font-display text-sm font-bold text-[var(--fg)]">
                  배포 리비전 이력
                </h2>
              </div>
              <span className="font-mono text-[10.5px] text-[var(--fg-muted)] tabular-nums">
                {revisions.length}개 버전
              </span>
            </div>

            {loadingRevisions ? (
              <div className="flex items-center gap-2 py-4 justify-center text-xs text-[var(--fg-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>리비전 이력을 불러오는 중입니다...</span>
              </div>
            ) : revisions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)]/60 p-3.5 text-center text-[11.5px] text-[var(--fg-muted)]">
                아직 배포된 리비전이 없습니다. 초안을 저장하고 즉시 배포하면 버전 스냅샷이 자동 기록됩니다.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[var(--primary)]">
                        v{rev.version}
                      </span>
                      <span className="text-[10.5px] text-[var(--fg-muted)] tabular-nums">
                        {formatDateTime(rev.created_at)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--fg-muted)]">
                      {rev.change_note || "변경 메모 없음"}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isPending || !migrationReady}
                        onClick={() => handleRollback(rev.version, false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 text-[10.5px] font-semibold text-[var(--fg)] hover:border-[var(--primary)] disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>초안 복원</span>
                      </button>
                      <button
                        type="button"
                        disabled={isPending || !migrationReady}
                        onClick={() => handleRollback(rev.version, true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--patina)]/50 bg-[var(--patina)]/12 px-2 py-1 text-[10.5px] font-bold text-[var(--patina)] hover:bg-[var(--patina)]/20 disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>이 버전으로 복원 배포</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

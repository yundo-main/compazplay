"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Footprints,
  LampDesk,
  Sailboat,
  ScrollText,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import {
  COMPAZ_GUILDS,
  COMPAZ_HQ,
  COMPAZ_NEARFIELD,
  COMPAZ_SANCTUARY,
  COMPAZ_SHELTER,
  COMPAZ_WARP_GATE,
  EXPLORATION_RANKS,
  GUILD_CERT_TIERS,
  SANCTUARY_CERT_TIERS,
  getCharactersByRealm,
  type GuildKey,
} from "@compazplay/registry";
import { CompassLogo } from "@/components/compass-logo";
import { ExplorerStudyView } from "@/components/explorer-study-view";
import { RankingBoard } from "@/components/ranking-board";
import { RoadmapVoyageMap } from "@/components/roadmap-voyage-map";
import { RoadmapWorldMap } from "@/components/roadmap-world-map";
import type {
  ExplorerStudySummary,
  RealmKey,
  WorldRealmState,
} from "@/lib/explorer-world";
import { NEARFIELD_SPOTS } from "@/lib/nearfield-expedition";
import {
  AUTH_MODE_LABELS,
  CATEGORY_LABELS,
  VISIBILITY_LABELS,
  type PortalSite,
  type SiteCategory,
} from "@/lib/portal-types";
import {
  STEP_STATUS_LABELS,
  type MergedRoadmapStep,
  type StepStatus,
  type StudentRoadmapBundle,
} from "@/lib/roadmap-types";

export type PortalModalKind =
  | null
  | "hq"
  | "shelter"
  | "guilds"
  | "ranking"
  | "globe"
  | "study"
  | "sites"
  | "roadmap";

const CATEGORY_TABS: Array<{ value: "all" | SiteCategory; label: string }> = [
  { value: "all", label: "전체" },
  { value: "course", label: "정규 과정" },
  { value: "lab", label: "실습 랩" },
  { value: "docs", label: "문서 · 가이드" },
  { value: "tool", label: "학습 도구" },
];

export interface PortalQuickModalsProps {
  activeModal: PortalModalKind;
  onChangeModal: (modal: PortalModalKind) => void;
  onOpenVoyage: () => void;
  feedbackBanner: string | null;
  supabaseConfigured: boolean;
  isPreviewMode: boolean;
  userEmail: string;
  nearfieldDoneCount: number;
  activeSites: PortalSite[];
  realmStates: WorldRealmState[];
  selectedRealmKey: RealmKey;
  studySummary: ExplorerStudySummary;
  bundles: StudentRoadmapBundle[];
  activeBundle: StudentRoadmapBundle | null;
  onSelectBundleId: (id: string) => void;
  noteDrafts: Record<string, string>;
  onNoteDraftChange: (key: string, value: string) => void;
  onSaveStep: (step: MergedRoadmapStep, nextStatus: StepStatus) => void;
  isPending: boolean;
  onSelectRealm: (realmKey: RealmKey, openDialogue?: boolean) => void;
  onEnterRealmDetail: (realmKey: RealmKey) => void;
  onGrantLicense: (realmKey: RealmKey) => void;
  guildStyleByKey: Record<GuildKey, { shortLabel: string; color: string }>;
  realmShortLabelByKey: Record<RealmKey, string>;
}

export function PortalQuickModals({
  activeModal,
  onChangeModal,
  onOpenVoyage,
  feedbackBanner,
  supabaseConfigured,
  isPreviewMode,
  userEmail,
  nearfieldDoneCount,
  activeSites,
  realmStates,
  selectedRealmKey,
  studySummary,
  bundles,
  activeBundle,
  onSelectBundleId,
  noteDrafts,
  onNoteDraftChange,
  onSaveStep,
  isPending,
  onSelectRealm,
  onEnterRealmDetail,
  onGrantLicense,
  guildStyleByKey,
  realmShortLabelByKey,
}: PortalQuickModalsProps) {
  const [selectedCategory, setSelectedCategory] = useState<"all" | SiteCategory>("all");
  const [query, setQuery] = useState("");

  const filteredSites = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeSites.filter((site) => {
      const matchesCategory = selectedCategory === "all" || site.category === selectedCategory;
      const matchesQuery =
        q.length === 0 ||
        site.title.toLowerCase().includes(q) ||
        (site.description ?? "").toLowerCase().includes(q) ||
        site.slug.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activeSites, selectedCategory, query]);

  if (activeModal === null) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0705]/78 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onChangeModal(null);
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#d4a657]/60 bg-[var(--bg)] text-[var(--fg)] shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <CompassLogo className="w-7 h-7" />
            <h2 className="font-display text-base sm:text-lg font-bold">
              {activeModal === "hq" && `${COMPAZ_HQ.name} · ${COMPAZ_SANCTUARY.name} & 지구 탐사`}
              {activeModal === "shelter" && `${COMPAZ_SHELTER.dimensionName} · ${COMPAZ_SHELTER.name}`}
              {activeModal === "ranking" && "컴파즈 개인별 · 6대 길드별 종합 랭킹"}
              {activeModal === "guilds" && "6대 길드 행성 · 탐험 & 길드 & 생츄어리 인증 등급"}
              {activeModal === "globe" && "지구 3D 지구본 · 컴파즈 성해"}
              {activeModal === "study" && "나의 서재 · 성장 기록 및 공인인증"}
              {activeModal === "sites" && `연결된 교육 사이트 (${activeSites.length})`}
              {activeModal === "roadmap" && "대륙 탐사 로드맵 & 단계 기록"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onChangeModal(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-1 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
          >
            <span>닫기</span>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="portal-slg-scroll flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {feedbackBanner && (
            <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[var(--patina)] shrink-0" />
              <span>{feedbackBanner}</span>
            </div>
          )}

          {activeModal === "ranking" && (
            <RankingBoard supabaseConfigured={supabaseConfigured} />
          )}

          {activeModal === "guilds" && (
            <div className="space-y-5">
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                컴파즈 세계에는 학습 순서(Act)가 없습니다. 탐험가는 원하는 <strong>6대 길드(직업군)</strong>에 등록해 관리 대륙의 의뢰를 자유롭게 수행하며, 다른 길드의 대륙도 언제든 방문할 수 있습니다.
              </p>

              <div className="space-y-3">
                {COMPAZ_GUILDS.map((guild) => {
                  const guildStyle = guildStyleByKey[guild.key];
                  const characters = guild.realmKeys.flatMap((rk) =>
                    getCharactersByRealm(rk)
                  );
                  return (
                    <div
                      key={guild.key}
                      className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: guildStyle.color }}
                          />
                          <h3 className="font-display text-sm sm:text-base font-bold">
                            {guild.name}
                          </h3>
                          <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                            {guild.englishName}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {guild.realmKeys.map((rk) => (
                            <button
                              key={rk}
                              type="button"
                              onClick={() => {
                                onSelectRealm(rk as RealmKey, true);
                                onChangeModal(null);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-bold hover:border-[var(--primary)] hover:text-[var(--primary)] cursor-pointer"
                            >
                              <Compass className="h-3 w-3" />
                              <span>{realmShortLabelByKey[rk as RealmKey] ?? rk}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                        {guild.summary}
                      </p>

                      {characters.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {characters.map((ch) => (
                            <div
                              key={ch.id}
                              className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs space-y-1"
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: ch.accentColor }}
                                />
                                <strong>{ch.name}</strong>
                                <span className="text-[11px] text-[var(--fg-muted)]">· {ch.role}</span>
                              </div>
                              <p className="text-[11px] text-[var(--fg-muted)] leading-snug">{ch.bio}</p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[var(--fg-muted)] italic">
                          담당 길드 멘토 배정 예정
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                  <h4 className="font-display text-sm font-bold">탐험 등급 (개인 · 5단계)</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {EXPLORATION_RANKS.map((r) => (
                      <span
                        key={r.key}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                        title={r.condition}
                      >
                        <strong>{r.tier}. {r.name}</strong>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                  <h4 className="font-display text-sm font-bold">길드 인증 (일반 · 3단계)</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {GUILD_CERT_TIERS.map((t) => (
                      <span
                        key={t.key}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                        title={`${t.englishName} (${t.mode})`}
                      >
                        <strong>{t.name}</strong>
                      </span>
                    ))}
                  </div>
                </div>
                <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-2">
                  <h4 className="font-display text-sm font-bold">생츄어리 인증 (최상위)</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {SANCTUARY_CERT_TIERS.map((t) => (
                      <span
                        key={t.key}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs"
                        title={`${t.englishName} (${t.mode})`}
                      >
                        <strong>{t.name}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeModal === "hq" && (
            <div className="space-y-5">
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                {COMPAZ_HQ.tagline}
              </p>

              {/* 생츄어리 (아스트롤라베 환성 내부 지도) */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/18 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>{COMPAZ_SANCTUARY.englishName} · 아스트롤라베 환성 내부 구역</span>
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">{COMPAZ_SANCTUARY.name}</h3>
                    <p className="text-xs text-[var(--fg-muted)]">{COMPAZ_SANCTUARY.tagline}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href="/sanctuary"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>생츄어리 입장</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href="/guilds"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                    >
                      <ScrollText className="h-3.5 w-3.5" />
                      <span>길드 전당 · 장인 시험장</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {COMPAZ_SANCTUARY.zones.map((zone) => (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => onChangeModal("study")}
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-left text-xs hover:border-[var(--primary)] transition cursor-pointer"
                    >
                      <div className="font-bold text-[var(--fg)]">{zone.name}</div>
                      <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{zone.summary}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* 아스트롤라베 길드 전당 · 장인 시험장 */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                      <ScrollText className="h-3.5 w-3.5" />
                      <span>Guild Hall &amp; Artisan Trial · 6대 길드</span>
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">
                      길드 전당 · 장인 시험장
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)]">
                      6대 길드 등록(견습), 실무 의뢰 완수(기능공), 온라인 장인 시험(80% 이상 합격 시 장인 인증)과 5단계 개인 탐험 등급을 관리합니다.
                    </p>
                  </div>
                  <Link
                    href="/guilds"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                  >
                    <ScrollText className="h-3.5 w-3.5" />
                    <span>길드 전당 입장</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* 아스트롤라베 집결소 (원정대 · 반) */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                      <Flag className="h-3.5 w-3.5" />
                      <span>Muster Hall · 아스트롤라베 환성 원정대 집결소</span>
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">
                      아스트롤라베 집결소 · 원정대
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)]">
                      원정대장(강사)이 발급한 집결 코드로 공식 학습 원정대(반)에 합류하고 원정대 깃발·공동 목표 문장을 확인합니다.
                    </p>
                  </div>
                  <Link
                    href="/muster"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>집결소 입장</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {/* 워프게이트 · 랑글리아 행성 (아스트롤라베 환성 지하 고대 천문 유적) */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4a657]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{COMPAZ_WARP_GATE.englishName} · {COMPAZ_WARP_GATE.location}</span>
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">
                      {COMPAZ_WARP_GATE.name} · 랑글리아 행성 (AI 길드)
                    </h3>
                    <p className="text-xs text-[var(--fg-muted)]">{COMPAZ_WARP_GATE.tagline}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeModal(null);
                        onOpenVoyage();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--patina)] bg-[var(--patina-soft)] px-3 py-1.5 text-xs font-bold text-[var(--patina)] hover:brightness-110 transition cursor-pointer"
                    >
                      <Sailboat className="h-3.5 w-3.5" />
                      <span>리카호 출항</span>
                    </button>
                    <Link
                      href={COMPAZ_WARP_GATE.path}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                    >
                      <span>워프게이트 이동</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>

              {/* 지구 탐사 (환성 출발 공통 기초 구역) */}
              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--patina-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--patina)]">
                      <Footprints className="h-3.5 w-3.5" />
                      <span>지구 탐사 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                    </span>
                    <h3 className="mt-1.5 font-display text-base font-bold">아스트롤라베 환성 · 지구 탐사 입문</h3>
                  </div>
                  <Link
                    href="/expedition/nearfield"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 text-xs font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 transition"
                  >
                    <span>지구 탐사 출발하기</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {COMPAZ_NEARFIELD.sites.map((spot) => (
                    <Link
                      key={spot.id}
                      href="/expedition/nearfield"
                      className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs hover:border-[var(--primary)] transition"
                    >
                      <div className="font-bold">{spot.name}</div>
                      <p className="mt-1 text-[11px] text-[var(--fg-muted)]">{spot.summary}</p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#d4a657]/35 bg-[var(--surface-subtle)] px-4 py-3 text-xs">
                <span className="text-[var(--fg-muted)]">
                  공부 중 잠시 숨을 고르거나 3단계 힌트가 필요하다면 궤도를 도는 <strong>{COMPAZ_SHELTER.dimensionName} ({COMPAZ_SHELTER.name})</strong> 로 {COMPAZ_SHELTER.portalName}을 여세요.
                </span>
                <button
                  type="button"
                  onClick={() => onChangeModal("shelter")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#d4a657]/60 bg-[#d4a657]/15 px-3 py-1.5 font-bold text-[var(--primary)] hover:bg-[#d4a657]/25 cursor-pointer"
                >
                  <LampDesk className="h-3.5 w-3.5" />
                  <span>쉘터 위성 소환</span>
                </button>
              </div>
            </div>
          )}

          {activeModal === "shelter" && (
            <div className="space-y-4">
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                컴파즈 성해 밖 <strong>이면 차원</strong>에 떠 있는 <strong>컴파즈 쉘터</strong>입니다.
                공부 중 막히거나 지칠 때 귀환 포털로 소환해 잠시 숨을 고르고 <strong>3단계 힌트</strong>를 얻거나, 지구 중앙 <strong>아스트롤라베 환성</strong>의 지구 탐사·나의 서재로 이동할 수 있습니다.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link
                  href="/shelter"
                  className="rounded-2xl border-2 border-[var(--primary)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3 hover:shadow-md transition"
                >
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary)]/15 px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
                      <LampDesk className="h-3.5 w-3.5" />
                      <span>포털 소환 · 3단계 힌트실</span>
                    </div>
                    <h3 className="font-display text-lg font-bold">컴파즈 쉘터 힌트실</h3>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      Ping9·리눅스·SW·데이터·지구 탐사 중 막혔을 때 정답 스포일러 없이 1→2→3단계 실마리를 확인하고 바로 복귀합니다.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                    <span>컴파즈 쉘터 입장</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <Link
                  href="/expedition/nearfield"
                  className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3 hover:border-[var(--primary)] hover:shadow-md transition"
                >
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--patina-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--patina)]">
                      <Footprints className="h-3.5 w-3.5" />
                      <span>지구 공통 기초 입문 ({nearfieldDoneCount}/{NEARFIELD_SPOTS.length})</span>
                    </div>
                    <h3 className="font-display text-lg font-bold">지구 탐사 떠나기</h3>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      나침반 광장, 봉화 등대 언덕(미니 터미널), 장인의 공방 터, 여명 출항 부두, 피토니아 공방·타불라 서고에서 공통 기초를 체험해 보세요.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                    <span>지구 탐사 지도로 이동</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => onChangeModal("study")}
                  className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 text-left flex flex-col justify-between gap-3 hover:border-[var(--primary)] transition cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>탐험 수첩 · 공인 인증</span>
                    </div>
                    <h3 className="font-display text-lg font-bold">나의 서재 열기</h3>
                    <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                      탐험가 등급({studySummary.currentLevel.title}), 완료한 단계({studySummary.totalCompletedSteps}개), 획득한 인증서를 한곳에서 확인합니다.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                    <span>나의 서재 보기 →</span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {activeModal === "globe" && (
            <RoadmapWorldMap
              realmStates={realmStates}
              activeRealmKey={selectedRealmKey}
              studyLevelTitle={studySummary.currentLevel.title}
              offlineCertCount={studySummary.offlineCertCount}
              onSelectRealm={(key) => onSelectRealm(key, false)}
              onEnterRealmDetail={onEnterRealmDetail}
              onOpenStudy={() => onChangeModal("study")}
              onGrantLicense={onGrantLicense}
            />
          )}

          {activeModal === "study" && (
            <ExplorerStudyView
              summary={studySummary}
              userEmail={userEmail}
              isPreviewMode={isPreviewMode}
              onEnterRealm={onEnterRealmDetail}
              onBackToWorld={() => onChangeModal("globe")}
            />
          )}

          {activeModal === "sites" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORY_TABS.map((tab) => {
                    const active = selectedCategory === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        onClick={() => setSelectedCategory(tab.value)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                          active
                            ? "bg-[var(--primary)] text-[var(--primary-fg)] font-semibold"
                            : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="교육 사이트 검색..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSites.map((site) => {
                  const isIntegrated = site.auth_mode === "supabase_sso";
                  return (
                    <article
                      key={site.id}
                      className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] p-5 flex flex-col justify-between gap-4 transition"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[var(--surface-subtle)] text-[var(--fg-muted)] border border-[var(--border)]">
                              {CATEGORY_LABELS[site.category]}
                            </span>
                            {site.badge && site.badge.trim().toUpperCase() !== "SSO" && (
                              <span
                                className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                                style={{
                                  backgroundColor: "var(--brass-soft)",
                                  color: "var(--primary)",
                                }}
                              >
                                {site.badge}
                              </span>
                            )}
                          </div>
                          <span className="px-2 py-0.5 rounded-md border border-[var(--border)] text-xs text-[var(--fg-muted)] shrink-0">
                            {VISIBILITY_LABELS[site.visibility]}
                          </span>
                        </div>

                        <div>
                          <h3 className="font-display text-base font-bold group-hover:text-[var(--primary)] transition">
                            {site.title}
                          </h3>
                          <p className="text-xs text-[var(--fg-muted)] mt-1 leading-relaxed">
                            {site.description || site.url}
                          </p>
                          <div className="mt-2 font-mono text-[11px] text-[var(--fg-muted)] truncate">
                            {site.url.replace(/^https?:\/\//, "")}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs ${
                            isIntegrated
                              ? "text-[var(--patina)] font-semibold"
                              : "text-[var(--fg-muted)]"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isIntegrated ? "bg-[var(--patina)]" : "bg-[var(--fg-muted)]"
                            }`}
                          />
                          {AUTH_MODE_LABELS[site.auth_mode]}
                        </span>

                        <a
                          href={site.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] group-hover:bg-[var(--primary)] group-hover:text-[var(--primary-fg)] text-xs font-semibold transition"
                        >
                          <span>바로 이동</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {activeModal === "roadmap" && activeBundle && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {bundles.map((b) => (
                    <button
                      key={b.assignment.id}
                      type="button"
                      onClick={() => onSelectBundleId(b.assignment.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        b.assignment.id === activeBundle.assignment.id
                          ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                          : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)]"
                      }`}
                    >
                      {b.roadmap.title} ({b.stats.percent}%)
                    </button>
                  ))}
                </div>
                <Link
                  href="/roadmap"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  <span>전체 로드맵 페이지 열기</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <RoadmapVoyageMap
                bundle={activeBundle}
                noteDrafts={noteDrafts}
                onNoteDraftChange={onNoteDraftChange}
                onSaveStep={onSaveStep}
                isPending={isPending}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeBundle.steps.map((step) => (
                  <div
                    key={step.key}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold">{step.title}</span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--fg-muted)]">
                        <Clock className="w-3 h-3" />
                        {STEP_STATUS_LABELS[step.effectiveStatus]}
                      </span>
                    </div>
                    {step.description && (
                      <p className="text-xs text-[var(--fg-muted)]">{step.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

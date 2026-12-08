"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
  CloudFog,
  Compass,
  Flag,
  HelpCircle,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from "lucide-react";
import { ExpeditionCrestSvg } from "@/components/expedition-banner-crest";
import {
  EXPEDITION_BANNER_COLORS,
  EXPEDITION_CRESTS,
  getBannerColorPreset,
  type ExpeditionCrestId,
} from "@/lib/expeditions";
import {
  createScoutParty,
  fetchExpeditionScoutLeague,
  joinScoutParty,
  leaveScoutParty,
  postScoutNote,
  SCOUT_FRAGMENT_RULES,
  SCOUT_MAX_MEMBERS,
  SCOUT_MIN_MEMBERS,
  SCOUT_SEA_KEYS,
  SCOUT_TIERS,
  type ExpeditionScoutLeagueData,
  type ScoutNoteType,
  type ScoutSeaKey,
} from "@/lib/scouts";

type ScoutTabId = "leaderboard" | "seas" | "duels" | "notes";

interface ScoutLeaguePanelProps {
  classId: string;
  expeditionName: string;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
}

const NOTE_TYPE_META: Record<
  ScoutNoteType,
  { label: string; badgeClass: string }
> = {
  question: {
    label: "질문",
    badgeClass: "border-[#d4a657]/55 bg-[#d4a657]/15 text-[#f0c97a]",
  },
  answer: {
    label: "답변 (+5 조각)",
    badgeClass: "border-[#57a998]/55 bg-[#2d6a5e]/25 text-[#9cf0da]",
  },
  note: {
    label: "정찰 노트",
    badgeClass: "border-[#7d6952]/55 bg-[#282019] text-[#d9cbb3]",
  },
};

function formatDateShort(iso: string | null): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  } catch {
    return "";
  }
}

export function ScoutLeaguePanel({
  classId,
  expeditionName,
  isAuthenticated,
  supabaseConfigured,
}: ScoutLeaguePanelProps) {
  const [activeTab, setActiveTab] = useState<ScoutTabId>("leaderboard");
  const [league, setLeague] = useState<ExpeditionScoutLeagueData | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // 새 정찰대 결성 폼 상태
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [partyName, setPartyName] = useState("");
  const [partyColor, setPartyColor] = useState<string>(
    EXPEDITION_BANNER_COLORS[1].hex
  );
  const [partyCrest, setPartyCrest] = useState<ExpeditionCrestId>("compass");
  const [partyMotto, setPartyMotto] = useState("");

  // 정찰 기록 작성 폼 상태
  const [noteFilter, setNoteFilter] = useState<"all" | ScoutNoteType>("all");
  const [noteType, setNoteType] = useState<ScoutNoteType>("note");
  const [noteSeaKey, setNoteSeaKey] = useState<ScoutSeaKey | "">("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const loadLeague = useCallback(async () => {
    if (!classId) return;
    setLoading(true);
    const data = await fetchExpeditionScoutLeague(classId);
    setLeague(data);
    setLoading(false);
  }, [classId]);

  useEffect(() => {
    setFeedback(null);
    setErrorMsg(null);
    setShowCreateForm(false);
    void loadLeague();
  }, [loadLeague]);

  const parties = useMemo(() => league?.parties ?? [], [league]);
  const seaPioneers = useMemo(() => league?.seaPioneers ?? [], [league]);
  const duels = useMemo(() => league?.duels ?? [], [league]);
  const notes = useMemo(() => league?.notes ?? [], [league]);
  const myPartyId = league?.myPartyId ?? null;

  const myParty = useMemo(
    () => parties.find((p) => p.id === myPartyId) ?? null,
    [parties, myPartyId]
  );

  const filteredNotes = useMemo(() => {
    if (noteFilter === "all") return notes;
    return notes.filter((n) => n.noteType === noteFilter);
  }, [notes, noteFilter]);

  const clearedSeaCount = useMemo(
    () => seaPioneers.filter((s) => s.fogCleared).length,
    [seaPioneers]
  );

  async function handleCreateParty(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    setBusyAction(true);

    const res = await createScoutParty({
      classId,
      name: partyName,
      bannerColor: partyColor,
      bannerCrest: partyCrest,
      motto: partyMotto,
    });
    setBusyAction(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "정찰대 결성에 실패했습니다.");
      return;
    }

    setPartyName("");
    setPartyMotto("");
    setShowCreateForm(false);
    setFeedback("새 정찰대를 결성했습니다. 원정대 대원들을 모아 3~6인 편성을 완성해 보세요.");
    await loadLeague();
  }

  async function handleJoinParty(partyId: string, name: string) {
    setErrorMsg(null);
    setFeedback(null);
    setBusyAction(true);

    const res = await joinScoutParty(partyId);
    setBusyAction(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "정찰대 합류에 실패했습니다.");
      return;
    }

    setFeedback(`‘${name}’ 정찰대에 합류했습니다.`);
    await loadLeague();
  }

  async function handleLeaveParty(partyId: string, name: string) {
    if (!window.confirm(`‘${name}’ 정찰대에서 탈퇴할까요?`)) return;
    setErrorMsg(null);
    setFeedback(null);
    setBusyAction(true);

    const res = await leaveScoutParty(partyId);
    setBusyAction(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "정찰대 탈퇴에 실패했습니다.");
      return;
    }

    setFeedback(`‘${name}’ 정찰대에서 탈퇴했습니다.`);
    await loadLeague();
  }

  async function handlePostNote(e: React.FormEvent) {
    e.preventDefault();
    if (!myPartyId) return;
    setErrorMsg(null);
    setFeedback(null);
    setBusyAction(true);

    const res = await postScoutNote({
      partyId: myPartyId,
      noteType,
      title: noteTitle,
      content: noteContent,
      seaKey: noteSeaKey || null,
    });
    setBusyAction(false);

    if (!res.ok) {
      setErrorMsg(res.error ?? "정찰 기록 등록에 실패했습니다.");
      return;
    }

    setNoteTitle("");
    setNoteContent("");
    setFeedback(
      noteType === "answer"
        ? "질문 답변을 등록했습니다. 정찰대 지도 조각 +5가 적립됩니다."
        : "정찰 기록을 등록했습니다."
    );
    await loadLeague();
  }

  return (
    <section className="rounded-2xl border border-[#d4a657]/40 bg-[#1e1712] p-5 sm:p-6 space-y-5">
      {/* 헤더 */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#3a2e23] pb-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/40 bg-[#d4a657]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#f0c97a]">
            <Compass className="h-3.5 w-3.5" />
            <span>정찰대 &amp; 원정대 내부 리그</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#fff3d4]">
            {expeditionName} · {league?.seasonLabel ?? "현재 정찰 시즌"}
          </h2>
          <p className="text-xs text-[#b09d85]">
            원정대 안에서 {SCOUT_MIN_MEMBERS}~{SCOUT_MAX_MEMBERS}인 정찰대를 결성해 지도 조각을 모으고,{" "}
            <strong className="text-[#f0c97a]">1인 평균 순위</strong>로 공정하게 겨룹니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {myParty ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#57a998]/50 bg-[#162d27] px-3 py-1.5 text-xs font-bold text-[#9cf0da]">
              <Flag className="h-3.5 w-3.5" />
              <span>내 정찰대: {myParty.name}</span>
            </span>
          ) : (
            isAuthenticated &&
            supabaseConfigured && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab("leaderboard");
                  setShowCreateForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#9a6b2f] px-3.5 py-1.5 text-xs font-bold text-[#fff8eb] transition hover:bg-[#b57f39] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{showCreateForm ? "결성 폼 닫기" : "새 정찰대 결성"}</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={() => void loadLeague()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#534231] bg-[#15100c] px-3 py-1.5 text-xs font-semibold text-[#d9cbb3] transition hover:border-[#d4a657] cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>새로고침</span>
          </button>
        </div>
      </div>

      {/* 알림 메시지 */}
      {league?.fallbackMode === "fallback" && (
        <div className="rounded-xl border border-[#534231] bg-[#282019] px-4 py-2.5 text-xs text-[#cbb695]">
          정찰대 리그 데이터베이스 마이그레이션이 아직 적용되지 않았거나 오프라인 상태입니다. 기본 리그 구조와 규칙을 표시합니다.
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-[#8c3b3b] bg-[#8c3b3b]/20 px-4 py-2.5 text-xs text-[#f5b7b1]">
          {errorMsg}
        </div>
      )}
      {feedback && (
        <div className="rounded-xl border border-[#2d6a5e] bg-[#2d6a5e]/25 px-4 py-2.5 text-xs text-[#9cf0da]">
          {feedback}
        </div>
      )}

      {/* 4개 내부 탭 네비게이션 */}
      <div
        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
        role="tablist"
        aria-label="정찰대 리그 섹션"
      >
        {(
          [
            {
              id: "leaderboard" as const,
              label: "개척 기록판",
              sub: `정찰대 ${parties.length}개`,
              icon: Trophy,
            },
            {
              id: "seas" as const,
              label: "해역 개척전",
              sub: `안개 해제 ${clearedSeaCount}/${SCOUT_SEA_KEYS.length}`,
              icon: Compass,
            },
            {
              id: "duels" as const,
              label: "정찰 대결",
              sub: `1:1 대결 ${duels.length}건`,
              icon: Swords,
            },
            {
              id: "notes" as const,
              label: "정찰 기록",
              sub: `공유 노트 ${notes.length}건`,
              icon: BookOpen,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition cursor-pointer ${
                active
                  ? "border-[#d4a657] bg-[#2a1f12] text-[#fff3d4]"
                  : "border-[#3a2e23] bg-[#15100c] text-[#b09d85] hover:border-[#534231] hover:text-[#f4ebdc]"
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? "text-[#f0c97a]" : "text-[#8c7b67]"
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{tab.label}</div>
                <div className="text-[10px] opacity-80 truncate tabular-nums">
                  {tab.sub}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 탭 1: 개척 기록판 (1인 평균 순위 + 결성/합류/탈퇴) */}
      {activeTab === "leaderboard" && (
        <div className="space-y-4">
          {/* 새 정찰대 결성 폼 */}
          {showCreateForm && !myParty && (
            <form
              onSubmit={handleCreateParty}
              className="rounded-xl border border-[#d4a657]/50 bg-[#15100c] p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#fff2d2]">
                  새 정찰대 결성 (내가 정찰대장이 됩니다)
                </h3>
                <span className="text-[11px] text-[#b09d85]">
                  원정대당 1개 정찰대만 소속 가능
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#d9cbb3]">
                    정찰대 이름 (2~40자)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    placeholder="예: 북극성 선봉 정찰대"
                    className="w-full rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-2 text-xs text-[#f4ebdc] placeholder:text-[#7f6d59] focus:border-[#d4a657] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-[#d9cbb3]">
                    정찰대 모토 (선택)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={partyMotto}
                    onChange={(e) => setPartyMotto(e.target.value)}
                    placeholder="예: 매일 한 걸음씩 미탐험 해역의 안개를 걷는다"
                    className="w-full rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-2 text-xs text-[#f4ebdc] placeholder:text-[#7f6d59] focus:border-[#d4a657] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#d9cbb3]">
                    깃발 색상
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {EXPEDITION_BANNER_COLORS.map((c) => {
                      const selected =
                        partyColor.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setPartyColor(c.hex)}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                            selected
                              ? "border-[#f0c97a] bg-[#2a1f12] text-[#fff2d2]"
                              : "border-[#3a2e23] bg-[#1e1712] text-[#b09d85]"
                          }`}
                        >
                          <span
                            className="h-3 w-3 rounded-full border border-white/30"
                            style={{ backgroundColor: c.hex }}
                          />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#d9cbb3]">
                    정찰대 문장
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {EXPEDITION_CRESTS.map((crest) => {
                      const selected = partyCrest === crest.id;
                      return (
                        <button
                          key={crest.id}
                          type="button"
                          onClick={() => setPartyCrest(crest.id)}
                          className={`flex flex-col items-center gap-0.5 rounded-lg border py-1.5 text-[10px] cursor-pointer ${
                            selected
                              ? "border-[#f0c97a] bg-[#2a1f12] text-[#f0c97a]"
                              : "border-[#3a2e23] bg-[#1e1712] text-[#b09d85]"
                          }`}
                          title={crest.label}
                        >
                          <ExpeditionCrestSvg crest={crest.id} className="h-4 w-4" />
                          <span className="truncate">{crest.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-lg border border-[#534231] px-3 py-1.5 text-xs text-[#cbb695] hover:border-[#d4a657] cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={busyAction || partyName.trim().length < 2}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#9a6b2f] px-4 py-1.5 text-xs font-bold text-[#fff8eb] hover:bg-[#b57f39] disabled:opacity-50 cursor-pointer"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>{busyAction ? "결성 중..." : "정찰대 결성하기"}</span>
                </button>
              </div>
            </form>
          )}

          {/* 순위 리스트 */}
          {loading ? (
            <div className="rounded-xl border border-[#3a2e23] bg-[#15100c] p-6 text-center text-xs text-[#b09d85]">
              개척 기록판을 불러오는 중입니다...
            </div>
          ) : parties.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#534231] bg-[#15100c]/80 p-6 text-center space-y-2">
              <p className="font-display text-sm font-bold text-[#fff2d2]">
                아직 결성된 정찰대가 없습니다
              </p>
              <p className="text-xs text-[#b09d85]">
                원정대 대원 3~6명이 모여 첫 정찰대를 결성하고 해역 개척전과 정찰 시즌을 시작해 보세요.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {parties.map((party, idx) => {
                const rank = idx + 1;
                const colorPreset = getBannerColorPreset(party.bannerColor);
                const canJoin =
                  isAuthenticated &&
                  supabaseConfigured &&
                  !myPartyId &&
                  !party.isMember &&
                  party.memberCount < SCOUT_MAX_MEMBERS;

                return (
                  <div
                    key={party.id}
                    className={`rounded-xl border p-4 transition ${
                      party.isMember
                        ? "border-[#57a998]/60 bg-[#17231e]"
                        : "border-[#3a2e23] bg-[#15100c]"
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3 min-w-0">
                        {/* 순위 배지 */}
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold tabular-nums ${
                            rank === 1
                              ? "border-[#f0c97a]/70 bg-[#d4a657]/20 text-[#f0c97a]"
                              : rank <= 3
                                ? "border-[#b8873c]/50 bg-[#2a1f12] text-[#e6c484]"
                                : "border-[#3a2e23] bg-[#1e1712] text-[#b09d85]"
                          }`}
                        >
                          {rank}위
                        </div>

                        {/* 정찰대 문장 */}
                        <div
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                          style={{
                            backgroundColor: `${colorPreset.hex}cc`,
                            borderColor: `${colorPreset.trimHex}88`,
                            color: colorPreset.trimHex,
                          }}
                        >
                          <ExpeditionCrestSvg
                            crest={party.bannerCrest}
                            className="h-6 w-6"
                          />
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="font-display text-sm sm:text-base font-bold text-[#fff5df] truncate">
                              {party.name}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/45 bg-[#d4a657]/12 px-2 py-0.5 text-[10px] font-bold text-[#f0c97a]">
                              <Award className="h-3 w-3" />
                              <span>
                                {party.tier.stage}단계 {party.tier.label}
                              </span>
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                                party.eligible
                                  ? "border-[#57a998]/50 bg-[#2d6a5e]/20 text-[#9cf0da]"
                                  : "border-[#b8873c]/45 bg-[#2a1f12] text-[#e6c484]"
                              }`}
                            >
                              <Users className="h-3 w-3" />
                              <span>
                                {party.eligible
                                  ? `${party.memberCount}/${SCOUT_MAX_MEMBERS}인 정식 편성`
                                  : `모집 중 ${party.memberCount}/${SCOUT_MIN_MEMBERS}`}
                              </span>
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-[#b09d85] truncate">
                            정찰대장 {party.leaderName}
                            {party.motto ? ` · “${party.motto}”` : ""}
                          </p>
                        </div>
                      </div>

                      {/* 1인 평균 지도 조각 & 합류/탈퇴 버튼 */}
                      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-[10px] text-[#a9967c]">
                            1인 평균 지도 조각
                          </div>
                          <div className="font-display text-lg font-bold tabular-nums text-[#f0c97a]">
                            {party.avgFragments.toFixed(1)}
                            <span className="ml-1 text-[11px] font-normal text-[#b09d85]">
                              (총 {party.totalFragments})
                            </span>
                          </div>
                        </div>

                        {canJoin && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => void handleJoinParty(party.id, party.name)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#2d6a5e] px-3 py-1.5 text-xs font-bold text-[#eefaf6] transition hover:bg-[#378273] disabled:opacity-50 cursor-pointer"
                          >
                            <LogIn className="h-3.5 w-3.5" />
                            <span>합류</span>
                          </button>
                        )}
                        {party.isMember && (
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => void handleLeaveParty(party.id, party.name)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#8c3b3b]/60 bg-[#8c3b3b]/15 px-3 py-1.5 text-xs font-semibold text-[#f5b7b1] transition hover:bg-[#8c3b3b]/30 disabled:opacity-50 cursor-pointer"
                          >
                            <LogOut className="h-3.5 w-3.5" />
                            <span>탈퇴</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* 정찰 단계 & 지도 조각 획득 규칙 요약 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2 border-t border-[#3a2e23]">
            <div className="rounded-xl border border-[#3a2e23] bg-[#15100c] p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#f0c97a]">
                정찰 단계 (1인 평균 지도 조각 기준)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {SCOUT_TIERS.map((tier) => (
                  <div
                    key={tier.id}
                    className="rounded-lg border border-[#3a2e23] bg-[#1e1712] p-2.5 text-[11px]"
                  >
                    <div className="font-bold text-[#fff2d2]">
                      {tier.stage}단계 {tier.label}
                    </div>
                    <div className="font-mono text-[10px] text-[#f0c97a]">
                      {tier.rangeLabel}
                    </div>
                    <div className="mt-1 text-[10px] text-[#b09d85]">
                      {tier.flagLabel}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#3a2e23] bg-[#15100c] p-3.5 space-y-2">
              <div className="text-xs font-bold text-[#f0c97a]">
                지도 조각 적립 기준
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SCOUT_FRAGMENT_RULES.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-lg border border-[#3a2e23] bg-[#1e1712] px-2.5 py-2 text-[11px]"
                    title={rule.description}
                  >
                    <div className="flex items-center justify-between gap-1 font-bold text-[#f4ebdc]">
                      <span className="truncate">{rule.label}</span>
                      <span className="font-mono text-[10px] text-[#9cf0da] shrink-0">
                        {rule.pointsLabel}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 탭 2: 해역 개척전 (Sea Pioneering) */}
      {activeTab === "seas" && (
        <div className="space-y-3">
          <p className="text-xs text-[#b09d85]">
            각 해역(5대 해역 + 랑글리아 행성)에서 지도 조각을 가장 많이 모은 정찰대가 그 해역의 안개를 걷어 내고 깃발을 세웁니다.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {seaPioneers.map((entry) => {
              const pioneer = entry.pioneerParty;
              const colorPreset = pioneer
                ? getBannerColorPreset(pioneer.bannerColor)
                : null;
              return (
                <div
                  key={entry.seaKey}
                  className={`rounded-xl border p-4 space-y-3 ${
                    entry.fogCleared
                      ? "border-[#57a998]/50 bg-[#16231e]"
                      : "border-[#3a2e23] bg-[#15100c]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] uppercase tracking-wider text-[#b09d85]">
                        {entry.englishName}
                      </div>
                      <h3 className="font-display text-base font-bold text-[#fff3d4]">
                        {entry.seaLabel}
                      </h3>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                        entry.fogCleared
                          ? "border-[#57a998]/60 bg-[#2d6a5e]/30 text-[#9cf0da]"
                          : "border-[#534231] bg-[#282019] text-[#a9967c]"
                      }`}
                    >
                      {entry.fogCleared ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" />
                          <span>안개 걷힘</span>
                        </>
                      ) : (
                        <>
                          <CloudFog className="h-3 w-3" />
                          <span>미개척 안개</span>
                        </>
                      )}
                    </span>
                  </div>

                  <p className="text-[11px] text-[#b09d85]">
                    {entry.description}
                  </p>

                  {pioneer && colorPreset ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d4a657]/35 bg-[#1e1712] px-3 py-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                          style={{
                            backgroundColor: `${colorPreset.hex}cc`,
                            borderColor: `${colorPreset.trimHex}88`,
                            color: colorPreset.trimHex,
                          }}
                        >
                          <ExpeditionCrestSvg
                            crest={pioneer.bannerCrest}
                            className="h-4 w-4"
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#fff2d2] truncate">
                            {pioneer.name}
                          </div>
                          <div className="text-[10px] text-[#f0c97a]">
                            {pioneer.tier.label} · 1위 개척 깃발
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-[#9cf0da] shrink-0">
                        {entry.fragments} 조각
                      </span>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-[#3a2e23] bg-[#1b140e] px-3 py-2 text-[11px] text-[#8c7b67]">
                      아직 이 해역에서 지도 조각을 획득한 정찰대가 없습니다.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 탭 3: 정찰 대결 (1:1 Scout Duel) */}
      {activeTab === "duels" && (
        <div className="space-y-3">
          <p className="text-xs text-[#b09d85]">
            같은 원정대의 두 정찰대가 동일한 의뢰 세트를 두고 겨룹니다. 먼저 완수한 정찰대가 걸린 지도 조각을 획득합니다.
          </p>

          {duels.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#534231] bg-[#15100c]/80 p-6 text-center space-y-1.5">
              <Swords className="mx-auto h-5 w-5 text-[#d4a657]" />
              <p className="font-display text-sm font-bold text-[#fff2d2]">
                등록된 1:1 정찰 대결이 없습니다
              </p>
              <p className="text-xs text-[#b09d85]">
                원정대장(강사)이 원정대 관리 콘솔에서 정찰 대결을 개설하면 이곳에 대진표가 표시됩니다.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {duels.map((duel) => {
                const isCompleted = duel.status === "completed";
                return (
                  <div
                    key={duel.id}
                    className={`rounded-xl border p-4 space-y-3 ${
                      isCompleted
                        ? "border-[#57a998]/45 bg-[#17221d]"
                        : "border-[#d4a657]/45 bg-[#15100c]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#fff2d2]">
                        <Swords className="h-3.5 w-3.5 text-[#f0c97a]" />
                        <span className="truncate">{duel.questSetName}</span>
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                          isCompleted
                            ? "border-[#57a998]/55 bg-[#2d6a5e]/25 text-[#9cf0da]"
                            : "border-[#d4a657]/55 bg-[#d4a657]/15 text-[#f0c97a]"
                        }`}
                      >
                        {isCompleted ? "대결 완료" : "진행 중"}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2 rounded-lg border border-[#3a2e23] bg-[#1e1712] px-3 py-2.5 text-center text-xs">
                      <div
                        className={`font-bold truncate ${
                          duel.winnerPartyId === duel.challengerPartyId
                            ? "text-[#f0c97a]"
                            : "text-[#f4ebdc]"
                        }`}
                      >
                        {duel.challengerPartyName}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-[#b09d85]">
                        VS
                      </div>
                      <div
                        className={`font-bold truncate ${
                          duel.winnerPartyId === duel.opponentPartyId
                            ? "text-[#f0c97a]"
                            : "text-[#f4ebdc]"
                        }`}
                      >
                        {duel.opponentPartyName}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#cbb695] tabular-nums">
                        걸린 지도 조각:{" "}
                        <strong className="text-[#f0c97a]">
                          {duel.wagerFragments} 조각
                        </strong>
                      </span>
                      {isCompleted && duel.winnerPartyName ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[#9cf0da]">
                          <Trophy className="h-3.5 w-3.5" />
                          <span>승자: {duel.winnerPartyName}</span>
                        </span>
                      ) : (
                        <span className="text-[#a9967c]">
                          승자 판정 대기 중
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 탭 4: 정찰 기록 (공유 노트 · 질문/답변) */}
      {activeTab === "notes" && (
        <div className="space-y-4">
          {/* 작성 폼 */}
          {myParty ? (
            <form
              onSubmit={handlePostNote}
              className="rounded-xl border border-[#534231] bg-[#15100c] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#fff2d2]">
                  <ScrollText className="h-3.5 w-3.5 text-[#f0c97a]" />
                  <span>정찰 기록 남기기 ({myParty.name})</span>
                </div>
                <span className="text-[11px] text-[#9cf0da]">
                  유형을 ‘답변’으로 등록하면 지도 조각 +5가 자동 적립됩니다.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: "question" as const, label: "질문", icon: HelpCircle },
                      { id: "answer" as const, label: "답변 (+5)", icon: MessageSquare },
                      { id: "note" as const, label: "정찰 노트", icon: BookOpen },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = noteType === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setNoteType(opt.id)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-bold cursor-pointer ${
                          active
                            ? "border-[#d4a657] bg-[#2a1f12] text-[#f0c97a]"
                            : "border-[#3a2e23] bg-[#1e1712] text-[#b09d85]"
                        }`}
                      >
                        <Icon className="h-3 w-3" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <select
                  value={noteSeaKey}
                  onChange={(e) =>
                    setNoteSeaKey(e.target.value as ScoutSeaKey | "")
                  }
                  className="rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-1.5 text-xs text-[#f4ebdc]"
                  aria-label="관련 해역 선택"
                >
                  <option value="">관련 해역 (선택 사항)</option>
                  {SCOUT_SEA_KEYS.map((sea) => (
                    <option key={sea.key} value={sea.key}>
                      {sea.label} ({sea.englishName})
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="제목 입력"
                  className="rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-1.5 text-xs text-[#f4ebdc] placeholder:text-[#7f6d59] focus:border-[#d4a657] focus:outline-none"
                />
              </div>

              <textarea
                rows={3}
                required
                minLength={2}
                maxLength={2000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="의뢰 풀이, 막힌 질문, 다른 대원 질문에 대한 답변이나 학습 자료를 공유해 주세요."
                className="w-full rounded-lg border border-[#534231] bg-[#1e1712] px-3 py-2 text-xs text-[#f4ebdc] placeholder:text-[#7f6d59] focus:border-[#d4a657] focus:outline-none"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    busyAction ||
                    noteTitle.trim().length < 2 ||
                    noteContent.trim().length < 2
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#9a6b2f] px-4 py-1.5 text-xs font-bold text-[#fff8eb] hover:bg-[#b57f39] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{busyAction ? "등록 중..." : "정찰 기록 등록"}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="rounded-xl border border-[#3a2e23] bg-[#15100c] px-4 py-3 text-xs text-[#cbb695]">
              정찰대에 합류하거나 새 정찰대를 결성하면 정찰 기록(질문 · 답변 · 풀이 노트)을 작성할 수 있습니다.
            </div>
          )}

          {/* 필터 바 */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all" as const, label: "전체" },
                { id: "question" as const, label: "질문" },
                { id: "answer" as const, label: "답변" },
                { id: "note" as const, label: "정찰 노트" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setNoteFilter(f.id)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold cursor-pointer ${
                  noteFilter === f.id
                    ? "border-[#d4a657] bg-[#2a1f12] text-[#f0c97a]"
                    : "border-[#3a2e23] bg-[#15100c] text-[#b09d85] hover:border-[#534231]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* 기록 목록 */}
          {filteredNotes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#534231] bg-[#15100c]/80 p-6 text-center text-xs text-[#b09d85]">
              아직 등록된 정찰 기록이 없습니다. 첫 질문이나 풀이 노트를 남겨 보세요.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredNotes.map((note) => {
                const meta = NOTE_TYPE_META[note.noteType];
                const seaLabel = note.seaKey
                  ? SCOUT_SEA_KEYS.find((s) => s.key === note.seaKey)?.label
                  : null;
                return (
                  <article
                    key={note.id}
                    className="rounded-xl border border-[#3a2e23] bg-[#15100c] p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        {seaLabel && (
                          <span className="rounded-full border border-[#534231] bg-[#1e1712] px-2 py-0.5 text-[10px] text-[#d9cbb3]">
                            {seaLabel}
                          </span>
                        )}
                        <span className="font-semibold text-[#f0c97a]">
                          {note.partyName}
                        </span>
                        <span className="text-[#8c7b67]">· {note.authorName}</span>
                      </div>
                      {note.createdAt && (
                        <span className="font-mono text-[10px] text-[#8c7b67]">
                          {formatDateShort(note.createdAt)}
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs sm:text-sm font-bold text-[#fff3d4]">
                      {note.title}
                    </h4>
                    <p className="text-xs text-[#cbb695] whitespace-pre-wrap leading-relaxed">
                      {note.content}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 하단: 용병단 (Mercenary Company) — 비활성 안내 배너 */}
      <div className="rounded-xl border border-dashed border-[#534231] bg-[#15100c]/90 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#534231] bg-[#282019] text-[#a9967c]">
            <Lock className="h-4 w-4" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs sm:text-sm font-bold text-[#e6d5bc]">
                용병단 (Mercenary Company)
              </span>
              <span className="rounded-full border border-[#534231] bg-[#282019] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#a9967c]">
                현재 비활성 · 추후 개방 예정
              </span>
            </div>
            <p className="text-[11px] text-[#a9967c] leading-relaxed">
              원정대(반) 밖 스터디그룹인 용병단은 현재 비활성 상태입니다. 추후 아스트롤라베 환성 용병 주점이 열리면 명성 기반 공개 리그와 길드 의뢰 계약이 함께 개방됩니다.
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#3a2e23] bg-[#1e1712] px-2.5 py-1 text-[10px] font-semibold text-[#8c7b67] shrink-0">
          <Shield className="h-3.5 w-3.5" />
          <span>반 밖 공개 리그 준비 중</span>
        </div>
      </div>
    </section>
  );
}

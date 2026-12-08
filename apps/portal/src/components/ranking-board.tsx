"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Crown, RefreshCw, Shield, Trophy, Users } from "lucide-react";
import { COMPAZ_GUILDS, COMPAZ_SEAS, type GuildKey } from "@compazplay/registry";
import {
  fetchGuildLeaderboard,
  fetchGuildMemberLeaderboard,
  fetchIndividualLeaderboard,
  formatGuildCertLabel,
  joinCompazGuild,
  RANK_CODE_LABELS,
  type GuildMemberRankEntry,
  type GuildRankEntry,
  type IndividualRankEntry,
} from "@/lib/ranking";

interface RankingBoardProps {
  supabaseConfigured: boolean;
}

const GUILD_MAP = new Map(COMPAZ_GUILDS.map((g) => [g.key, g]));
const SEA_BY_GUILD = new Map(
  COMPAZ_SEAS.filter((s) => s.guildKey).map((s) => [s.guildKey!, s])
);

export function RankingBoard({ supabaseConfigured }: RankingBoardProps) {
  const [tab, setTab] = useState<"individual" | "guild">("individual");
  const [individuals, setIndividuals] = useState<IndividualRankEntry[]>([]);
  const [guilds, setGuilds] = useState<GuildRankEntry[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);
  const [selectedGuild, setSelectedGuild] = useState<GuildKey>("security");
  const [guildMembers, setGuildMembers] = useState<GuildMemberRankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadRankings = useCallback(async () => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    const [indRes, gRes] = await Promise.all([
      fetchIndividualLeaderboard(50),
      fetchGuildLeaderboard(),
    ]);
    if (indRes.error) setError(indRes.error);
    if (gRes.error) setError(gRes.error);
    setIndividuals(indRes.items);
    setMyUserId(indRes.myUserId);
    setGuilds(gRes.items);
    setLoading(false);
  }, [supabaseConfigured]);

  const loadGuildMembers = useCallback(
    async (guildKey: GuildKey) => {
      if (!supabaseConfigured) return;
      const rows = await fetchGuildMemberLeaderboard(guildKey, 30);
      setGuildMembers(rows);
    },
    [supabaseConfigured]
  );

  useEffect(() => {
    void loadRankings();
  }, [loadRankings]);

  useEffect(() => {
    if (tab === "guild") {
      void loadGuildMembers(selectedGuild);
    }
  }, [tab, selectedGuild, loadGuildMembers]);

  const myRank = individuals.find((i) => i.userId === myUserId) ?? null;

  async function handleJoinGuild(guildKey: GuildKey) {
    setError(null);
    const err = await joinCompazGuild(guildKey);
    if (err) {
      setError(err);
      return;
    }
    const gName = GUILD_MAP.get(guildKey)?.name ?? guildKey;
    setNotice(`${gName}에 등록되었습니다! (견습 등급 부여)`);
    await Promise.all([loadRankings(), loadGuildMembers(guildKey)]);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => setTab("individual")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
              tab === "individual"
                ? "bg-[var(--primary)] text-white"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>개인별 탐험 랭킹</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("guild")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
              tab === "guild"
                ? "bg-[var(--primary)] text-white"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>6대 길드 · 해역 랭킹</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadRankings()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--primary)] cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>새로고침</span>
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-[var(--patina)]/40 bg-[var(--patina-soft)] px-4 py-2.5 text-xs text-[var(--patina)]">
          {notice}
        </div>
      )}

      {myRank && (
        <div className="rounded-2xl border-2 border-[var(--primary)]/60 bg-[var(--surface)] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--primary)]/15 font-mono text-sm font-extrabold text-[var(--primary)]">
              #{myRank.rankPosition}
            </span>
            <div>
              <div className="text-xs font-bold text-[var(--fg)]">
                내 순위: {myRank.displayName} ·{" "}
                <span className="text-[var(--primary)]">
                  {RANK_CODE_LABELS[myRank.rankCode] ?? myRank.rankCode}
                </span>
              </div>
              <div className="text-[11px] text-[var(--fg-muted)]">
                완료 레슨 {myRank.lessonCount}개 · 로드맵 {myRank.roadmapStepCount}단계
                {myRank.primaryGuild
                  ? ` · ${GUILD_MAP.get(myRank.primaryGuild)?.name ?? myRank.primaryGuild} (${formatGuildCertLabel(
                      myRank.sanctuaryTier,
                      myRank.sanctuaryStars,
                      myRank.isGrandmaster
                    )})`
                  : " · 길드 미등록"}
              </div>
            </div>
          </div>
          <div className="font-mono text-lg font-extrabold text-[var(--primary)]">
            {myRank.totalScore.toLocaleString()} 점
          </div>
        </div>
      )}

      {tab === "individual" ? (
        <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--fg-muted)]">
                <th className="py-2 pr-3 font-semibold">순위</th>
                <th className="py-2 pr-3 font-semibold">탐험가</th>
                <th className="py-2 pr-3 font-semibold">탐험 등급</th>
                <th className="py-2 pr-3 font-semibold">주력 길드 · 인증</th>
                <th className="py-2 pr-3 font-semibold text-right">실습/단계</th>
                <th className="py-2 font-semibold text-right">종합 점수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {individuals.map((row) => {
                const isMe = row.userId === myUserId;
                const gName = row.primaryGuild
                  ? GUILD_MAP.get(row.primaryGuild)?.name ?? row.primaryGuild
                  : "미등록";
                return (
                  <tr
                    key={row.userId}
                    className={isMe ? "bg-[var(--primary)]/10 font-semibold" : "hover:bg-[var(--surface-subtle)]/50"}
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold">
                      {row.rankPosition <= 3 ? (
                        <span className="inline-flex items-center gap-1 text-[var(--primary)]">
                          <Crown className="w-3.5 h-3.5" />
                          <span>#{row.rankPosition}</span>
                        </span>
                      ) : (
                        `#${row.rankPosition}`
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      {row.displayName}
                      {isMe && (
                        <span className="ml-1.5 rounded bg-[var(--primary)] px-1.5 py-0.5 text-[10px] text-white">
                          나
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]">
                        {RANK_CODE_LABELS[row.rankCode] ?? row.rankCode}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[11px]">
                      {row.primaryGuild ? (
                        <span>
                          {gName} ·{" "}
                          <strong className="text-[var(--patina)]">
                            {formatGuildCertLabel(
                              row.sanctuaryTier,
                              row.sanctuaryStars,
                              row.isGrandmaster
                            )}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-[var(--fg-muted)]">길드 미등록</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-[11px] text-[var(--fg-muted)]">
                      {row.lessonCount} / {row.roadmapStepCount}
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-[var(--primary)]">
                      {row.totalScore.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {guilds.map((g) => {
              const meta = GUILD_MAP.get(g.guildKey);
              const sea = SEA_BY_GUILD.get(g.guildKey);
              const active = selectedGuild === g.guildKey;
              return (
                <div
                  key={g.guildKey}
                  className={`rounded-2xl border p-4 space-y-2.5 transition ${
                    active
                      ? "border-[var(--primary)] bg-[var(--primary)]/8"
                      : "border-[var(--border-strong)] bg-[var(--surface)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedGuild(g.guildKey)}
                      className="text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-[var(--primary)]">
                          #{g.rankPosition}
                        </span>
                        <span className="font-display text-sm font-bold">
                          {meta?.name ?? g.guildKey}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--fg-muted)]">
                        {sea
                          ? `${sea.name} (${sea.englishName})`
                          : g.guildKey === "ai"
                            ? "랑글리아 행성 (Langlia Planet)"
                            : ""}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleJoinGuild(g.guildKey)}
                      className="rounded-lg border border-[var(--primary)]/60 bg-[var(--primary)]/12 px-2.5 py-1 text-[11px] font-bold text-[var(--primary)] hover:bg-[var(--primary)]/20 cursor-pointer"
                    >
                      길드 등록
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-[var(--surface-subtle)] p-2 text-center text-[11px]">
                    <div>
                      <div className="text-[var(--fg-muted)]">길드원</div>
                      <div className="font-mono font-bold">{g.memberCount}명</div>
                    </div>
                    <div>
                      <div className="text-[var(--fg-muted)]">장인+</div>
                      <div className="font-mono font-bold text-[var(--patina)]">
                        {g.certifiedCount}명
                      </div>
                    </div>
                    <div>
                      <div className="text-[var(--fg-muted)]">총점</div>
                      <div className="font-mono font-bold text-[var(--primary)]">
                        {g.totalScore.toLocaleString()}
                      </div>
                    </div>
                  </div>
                  {g.topMemberName && (
                    <div className="text-[11px] text-[var(--fg-muted)]">
                      선두 길드원: <strong className="text-[var(--fg)]">{g.topMemberName}</strong>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--primary)]" />
                <h3 className="font-display text-sm font-bold">
                  {GUILD_MAP.get(selectedGuild)?.name ?? selectedGuild} 내부 랭킹
                </h3>
              </div>
              <span className="text-[11px] text-[var(--fg-muted)]">
                평균 {guilds.find((x) => x.guildKey === selectedGuild)?.avgScore.toLocaleString() ?? 0}점
              </span>
            </div>

            {guildMembers.length === 0 ? (
              <p className="text-xs text-[var(--fg-muted)]">
                아직 이 길드에 등록한 탐험가가 없습니다. 상단의 &ldquo;길드 등록&rdquo; 버튼으로 첫 번째 길드원이 되어 보세요!
              </p>
            ) : (
              <div className="space-y-1.5">
                {guildMembers.map((m) => (
                  <div
                    key={m.userId}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[var(--primary)]">
                        #{m.rankPosition}
                      </span>
                      <span className="font-semibold">{m.displayName}</span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--patina-soft)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--patina)]">
                        <Award className="w-3 h-3" />
                        <span>
                          {formatGuildCertLabel(
                            m.sanctuaryTier,
                            m.sanctuaryStars,
                            m.isGrandmaster
                          )}
                        </span>
                      </span>
                    </div>
                    <span className="font-mono font-bold">{m.memberScore.toLocaleString()} 점</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

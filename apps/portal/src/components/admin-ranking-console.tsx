"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, Trophy } from "lucide-react";
import { COMPAZ_GUILDS, type GuildKey } from "@compazplay/registry";
import { listAdminUsers, writeAdminAuditLog, type AdminUserRow } from "@/lib/admin-ping9";
import { adminUpdateGuildCertification } from "@/lib/ranking";
import { RankingBoard } from "@/components/ranking-board";

interface AdminRankingConsoleProps {
  isAdmin: boolean;
  supabaseConfigured: boolean;
}

export function AdminRankingConsole({
  isAdmin,
  supabaseConfigured,
}: AdminRankingConsoleProps) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [targetUserId, setTargetUserId] = useState<string>("");
  const [guildKey, setGuildKey] = useState<GuildKey>("security");
  const [tier, setTier] = useState<"novice" | "member" | "artisan" | "master">("member");
  const [stars, setStars] = useState<number>(1);
  const [isGrandmaster, setIsGrandmaster] = useState<boolean>(false);
  const [bonusScore, setBonusScore] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadUsers = useCallback(async () => {
    if (!supabaseConfigured || !isAdmin) return;
    const res = await listAdminUsers();
    setUsers(res.users);
    if (res.users.length > 0 && !targetUserId) {
      setTargetUserId(res.users[0].userId);
    }
  }, [isAdmin, supabaseConfigured, targetUserId]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleSaveCert(e: React.FormEvent) {
    e.preventDefault();
    if (!targetUserId) return;
    setError(null);
    setMessage(null);
    const parsedBonus =
      bonusScore.trim() !== "" && !Number.isNaN(Number(bonusScore))
        ? Number(bonusScore)
        : undefined;
    const err = await adminUpdateGuildCertification({
      userId: targetUserId,
      guildKey,
      sanctuaryTier: isGrandmaster ? "master" : tier,
      sanctuaryStars: isGrandmaster ? 3 : stars,
      isGrandmaster,
      bonusScore: parsedBonus,
    });
    if (err) {
      setError(err);
      return;
    }
    await writeAdminAuditLog("sanctuary.certify", {
      targetUserId,
      payload: { guildKey, tier, stars, isGrandmaster, bonusScore: parsedBonus },
    });
    setMessage("길드 인증 및 랭킹 점수를 반영했습니다.");
    setRefreshKey((k) => k + 1);
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="border-b border-[var(--border)] pb-4">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
          <Trophy className="w-3.5 h-3.5" />
          <span>RANKING &amp; SANCTUARY</span>
        </div>
        <h1 className="mt-1.5 font-display text-2xl font-bold">
          개인별 · 길드별 랭킹 &amp; 생츄어리 인증 관리
        </h1>
        <p className="mt-1 text-xs text-[var(--fg-muted)]">
          탐험가의 6대 길드 인증(견습~장인), 생츄어리 인증(마스터 ★1~★3 · 그랜드마스터) 및 보너스 점수를 부여하고 실시간 랭킹을 확인합니다.
        </p>
      </header>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}
      {message && (
        <div className="rounded-xl border border-[var(--patina)]/40 bg-[var(--patina-soft)] px-4 py-2.5 text-xs text-[var(--patina)]">
          {message}
        </div>
      )}

      {isAdmin && (
        <section className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[var(--primary)]" />
            <h2 className="font-display text-base font-bold">길드 · 생츄어리 인증 및 보너스 점수 부여</h2>
          </div>
          <form onSubmit={handleSaveCert} className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-2.5 items-end">
            <div className="lg:col-span-2">
              <label className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">대상 탐험가</label>
              <select
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
              >
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">길드</label>
              <select
                value={guildKey}
                onChange={(e) => setGuildKey(e.target.value as GuildKey)}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
              >
                {COMPAZ_GUILDS.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">인증 등급</label>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as typeof tier)}
                disabled={isGrandmaster}
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-3 py-2 text-xs"
              >
                <option value="novice">견습</option>
                <option value="member">정회원</option>
                <option value="artisan">장인 (온라인)</option>
                <option value="master">마스터 (오프라인)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--fg-muted)] mb-1">별(★) / 보너스</label>
              <div className="flex items-center gap-1.5">
                <select
                  value={stars}
                  onChange={(e) => setStars(Number(e.target.value))}
                  disabled={tier !== "master" && !isGrandmaster}
                  className="w-20 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-2 text-xs"
                >
                  <option value={1}>★1</option>
                  <option value={2}>★2</option>
                  <option value={3}>★3</option>
                </select>
                <input
                  type="number"
                  value={bonusScore}
                  onChange={(e) => setBonusScore(e.target.value)}
                  placeholder="보너스점"
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isGrandmaster}
                  onChange={(e) => setIsGrandmaster(e.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>그랜드마스터</span>
              </label>
              <button
                type="submit"
                className="rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white cursor-pointer shrink-0"
              >
                저장
              </button>
            </div>
          </form>
        </section>
      )}

      <RankingBoard key={refreshKey} supabaseConfigured={supabaseConfigured} />
    </main>
  );
}

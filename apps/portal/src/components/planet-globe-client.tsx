"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Anchor,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  Globe2,
  Info,
  Lock,
  Map as MapIcon,
  MapPin,
  Orbit,
  Quote,
  RotateCw,
  ScrollText,
  ShieldAlert,
  Ship,
  Sparkles,
  Star,
  Users,
  X,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { PlanetAtlas2DStage } from "@/components/planet-atlas-2d-stage";
import {
  PlanetObservatorySvg,
  type ObservatoryLandform,
  type ObservatoryNode,
  type ObservatoryRoute,
} from "@/components/planet-observatory-svg";
import { RekcahVoyageModal } from "@/components/rekcah-voyage-modal";
import {
  EXPLORER_REALMS,
  type RealmKey,
  type RealmLandform,
} from "@/lib/explorer-world";
import {
  EMPTY_GUILD_HALL_STATE,
  fetchMyGuildHallState,
  getGuildQuestsByGuild,
  loadLocalGuildHallState,
  type GuildHallKey,
  type GuildHallState,
  type GuildRankKey,
} from "@/lib/guild-hall";
import {
  EARTH_DOMAINS,
  getPlanetCharacterById,
  getPlanetKeyForRealm,
  PLANET_ORDER,
  resolveAllPlanetsWithManifest,
  type EarthDomainConfig,
  type PlanetCharacter,
  type PlanetConfig,
  type PlanetKey,
  type PlanetMascot,
  type ResolvedContinentState,
  type ResolvedPlanetState,
} from "@/lib/planets-config";
import type {
  EffectiveRealmManifest,
  RealmControlStatus,
} from "@/lib/realm-control";
import {
  computeRekcahCrew,
  extractMasteredGuildKeys,
  loadLocalEarthCompleted,
  loadLocalRekcahCrewState,
  type RekcahCrewSummary,
} from "@/lib/voyage";

export interface PlanetGlobeClientProps {
  planetKey: PlanetKey;
  initialContinentKey?: string;
  displayName: string;
  isAdmin: boolean;
  isAuthenticated: boolean;
  supabaseConfigured: boolean;
  realmManifest?: EffectiveRealmManifest | null;
}

const STATUS_META: Record<
  RealmControlStatus,
  {
    readonly label: string;
    readonly chipClass: string;
    readonly dotColor: string;
  }
> = {
  open: {
    label: "운영 중",
    chipClass:
      "border-[#5ebea6]/45 bg-[#2d6a5e]/25 text-[#9cf0da]",
    dotColor: "#7ee3ca",
  },
  beta: {
    label: "베타",
    chipClass:
      "border-[#f0c97a]/45 bg-[#9a6b2f]/25 text-[#f4d88c]",
    dotColor: "#f0c97a",
  },
  locked: {
    label: "잠금",
    chipClass:
      "border-[#8a7d6a]/45 bg-[#3a3127]/45 text-[#c8bba6]",
    dotColor: "#a8987d",
  },
  coming_soon: {
    label: "개방 예정",
    chipClass:
      "border-[#c9a252]/35 bg-[#2a2219]/60 text-[#d8c4a0]",
    dotColor: "#e6c37a",
  },
  hidden: {
    label: "숨김 (관리자)",
    chipClass:
      "border-[#b8975d]/45 bg-[#2b2318]/75 text-[#d9c49e]",
    dotColor: "#c9b48c",
  },
};

function StatusBadge({ status }: { status: RealmControlStatus }) {
  const meta = STATUS_META[status] ?? STATUS_META.coming_soon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${meta.chipClass}`}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.dotColor }}
      />
      {meta.label}
    </span>
  );
}

function CharacterMedallion({
  character,
  accent,
  size = "md",
}: {
  character: PlanetCharacter;
  accent: string;
  size?: "sm" | "md";
}) {
  const boxClass = size === "sm" ? "h-9 w-9 text-xs" : "h-12 w-12 text-sm";
  const initial = character.name.slice(0, 1);

  if (character.image) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-full border bg-[#14100b] ${boxClass}`}
        style={{ borderColor: `${accent}88` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={character.image}
          alt={character.name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-full border font-display font-bold shadow-inner ${boxClass}`}
      style={{
        borderColor: `${accent}88`,
        background:
          "radial-gradient(circle at 35% 30%, rgba(240,201,122,0.22), rgba(20,16,11,0.92))",
        color: "#f4d88c",
      }}
      aria-hidden="true"
    >
      {initial}
    </div>
  );
}

function GuildMasteryHud({
  planet,
  guildState,
  crewSummary,
}: {
  planet: PlanetConfig;
  guildState: GuildHallState;
  crewSummary: RekcahCrewSummary;
}) {
  const guildKey = planet.guildKey as GuildHallKey | null;
  if (!guildKey) return null;

  const membership = guildState.memberships[guildKey];
  const rank: GuildRankKey | null = membership?.rank ?? null;
  const guildQuests = getGuildQuestsByGuild(guildKey);
  const completedQuests = guildQuests.filter(
    (q) => guildState.quests[q.slug]?.status === "completed",
  ).length;
  const totalQuests = guildQuests.length;

  const primaryMascot = planet.mascots[0];
  const mascotCrew = primaryMascot
    ? crewSummary.roster.find((m) => m.id === primaryMascot.id)
    : null;
  const isBoarded = Boolean(mascotCrew?.boarded);

  const step1Done = rank !== null;
  const step2Done = rank === "journeyman" || rank === "artisan";
  const step3Done = rank === "artisan";
  const step4Done = isBoarded;

  const steps = [
    {
      step: 1,
      title: "견습 · 길드 등록",
      detail: step1Done ? "등록 완료" : "미등록 · 길드 전당 방문",
      done: step1Done,
      href: `/guilds?guild=${guildKey}`,
    },
    {
      step: 2,
      title: "기능공 · 대륙 의뢰",
      detail: `의뢰 ${completedQuests}/${totalQuests} 완료`,
      done: step2Done,
      href: `/guilds?guild=${guildKey}`,
    },
    {
      step: 3,
      title: "장인 · 온라인 인증",
      detail: step3Done ? "장인 인증 완료" : "장인 시험장 도전",
      done: step3Done,
      href: `/guilds?guild=${guildKey}`,
    },
    {
      step: 4,
      title: primaryMascot
        ? `${primaryMascot.name} · 리카호 승선`
        : "마스코트 승선",
      detail: step4Done
        ? `승선 완료 (${crewSummary.boardedCount}/${crewSummary.totalCount})`
        : "장인 인증 시 승선",
      done: step4Done,
      href: `/guilds?guild=${guildKey}`,
    },
  ];

  return (
    <div className="mt-4 rounded-xl border border-[#d4a657]/25 bg-[#0f0c09]/70 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[#f0c97a]" />
          <span className="text-xs font-semibold text-[#f3e6cf]">
            {planet.guildName} 마스터리 진행 트랙
          </span>
        </div>
        <Link
          href={`/guilds?guild=${guildKey}`}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#f0c97a] transition-colors hover:text-[#fff3cc]"
        >
          길드 전당 · 시험장 이동
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s) => (
          <Link
            key={s.step}
            href={s.href}
            className={`group flex items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
              s.done
                ? "border-[#5ebea6]/40 bg-[#2d6a5e]/18 hover:border-[#7ee3ca]/60"
                : "border-[#d4a657]/20 bg-[#1a140f]/75 hover:border-[#d4a657]/45"
            }`}
          >
            <div
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                s.done
                  ? "bg-[#2d6a5e] text-[#e6fff8]"
                  : "border border-[#c9a252]/45 bg-[#120e0a] text-[#d8c4a0]"
              }`}
            >
              {s.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.step}
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#f5ebd9]">
                {s.title}
              </div>
              <div
                className={`mt-0.5 text-[11px] ${
                  s.done ? "text-[#9cf0da]" : "text-[#b8a58b]"
                }`}
              >
                {s.detail}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function EarthMasteryHud({
  guildState,
  crewSummary,
  onOpenVoyage,
}: {
  guildState: GuildHallState;
  crewSummary: RekcahCrewSummary;
  onOpenVoyage: () => void;
}) {
  const spotsCount = guildState.earthCompletedSpots.length;
  const earthDone = guildState.earthCertEarned;
  const pinguBoarded = Boolean(
    crewSummary.roster.find((m) => m.id === "pingu")?.boarded,
  );
  const pullyBoarded = Boolean(
    crewSummary.roster.find((m) => m.id === "pully")?.boarded,
  );
  const bothBoarded = pinguBoarded && pullyBoarded;

  return (
    <div className="mt-4 rounded-xl border border-[#d4a657]/30 bg-[#0d1921]/80 p-3.5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Compass className="h-4 w-4 text-[#f0c97a]" />
          <span className="text-xs font-semibold text-[#f3e6cf]">
            지구 탐사 완주 · 리카호 출항 준비 트랙
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenVoyage}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#f0c97a]/55 bg-[#9a6b2f]/35 px-3 py-1 text-[11px] font-semibold text-[#fff3cc] transition-colors hover:bg-[#9a6b2f]/55"
        >
          <Ship className="h-3.5 w-3.5" />
          워프게이트 · 리카호 출항하기
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <Link
          href="/expedition/nearfield"
          className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
            spotsCount >= 6
              ? "border-[#5ebea6]/40 bg-[#2d6a5e]/18"
              : "border-[#d4a657]/20 bg-[#152028]/75 hover:border-[#d4a657]/45"
          }`}
        >
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c9a252]/45 bg-[#10181f] text-[11px] font-bold text-[#f0c97a]">
            {spotsCount >= 6 ? <CheckCircle2 className="h-3.5 w-3.5 text-[#9cf0da]" /> : "1"}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#f5ebd9]">
              여명 반도 · 학문 군도 답사
            </div>
            <div className="mt-0.5 text-[11px] text-[#b8a58b]">
              입문 거점 {Math.min(spotsCount, 6)}/6 완료
            </div>
          </div>
        </Link>

        <Link
          href="/guilds"
          className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 transition-colors ${
            earthDone || bothBoarded
              ? "border-[#5ebea6]/40 bg-[#2d6a5e]/18"
              : "border-[#d4a657]/20 bg-[#152028]/75 hover:border-[#d4a657]/45"
          }`}
        >
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#c9a252]/45 bg-[#10181f] text-[11px] font-bold text-[#f0c97a]">
            {earthDone || bothBoarded ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-[#9cf0da]" />
            ) : (
              "2"
            )}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#f5ebd9]">
              핑구 · 풀리 리카호 승선
            </div>
            <div className="mt-0.5 text-[11px] text-[#b8a58b]">
              {bothBoarded
                ? `선원 합류 완료 (${crewSummary.boardedCount}/${crewSummary.totalCount})`
                : "초보 탐험가 증명서 획득 시 합류"}
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={onOpenVoyage}
          className="flex items-start gap-2.5 rounded-lg border border-[#d4a657]/35 bg-[#231b12]/75 px-3 py-2 text-left transition-colors hover:border-[#f0c97a]/60"
        >
          <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#f0c97a]/55 bg-[#17120c] text-[11px] font-bold text-[#f0c97a]">
            3
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#f5ebd9]">
              앞바다 석조 워프게이트 출항
            </div>
            <div className="mt-0.5 text-[11px] text-[#e6c989]">
              6대 길드 행성으로 성간 항해
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}

function GuildRosterCard({ planet }: { planet: PlanetConfig }) {
  const guildMaster =
    planet.characters.find((c) => c.id === planet.guildMasterId) ??
    planet.characters[0];
  const companions = planet.characters.filter((c) => c.id !== guildMaster?.id);

  if (!guildMaster) return null;

  return (
    <div className="rounded-2xl border border-[#d4a657]/25 bg-[#17120d]/90 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.42)]">
      <div className="flex items-start gap-3.5">
        <CharacterMedallion
          character={guildMaster}
          accent={planet.palette.accent}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-base font-bold text-[#f5ebd9]">
              {guildMaster.name}
            </span>
            <span className="rounded-full border border-[#d4a657]/35 bg-[#261d14] px-2 py-0.5 text-[11px] font-medium text-[#e6c989]">
              {guildMaster.role}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#b4a187]">
            {guildMaster.location} · {guildMaster.specialty}
          </p>
        </div>
      </div>

      <blockquote className="mt-3.5 flex gap-2 rounded-xl border border-[#d4a657]/20 bg-[#100d09]/85 p-3 text-xs leading-relaxed text-[#e5d8c0]">
        <Quote className="mt-0.5 h-4 w-4 shrink-0 text-[#c9a252]" />
        <span>“{guildMaster.quote}”</span>
      </blockquote>

      {companions.length > 0 && (
        <div className="mt-4 border-t border-[#d4a657]/18 pt-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#cbb89b]">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#d4a657]" />
              행성 소속 캐릭터단 ({planet.characters.length}인)
            </span>
            <span className="text-[#9e8c72]">{planet.guildName}</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {companions.map((char) => (
              <div
                key={char.id}
                className="flex items-start gap-2 rounded-lg border border-[#d4a657]/18 bg-[#120e0a]/80 p-2"
              >
                <CharacterMedallion
                  character={char}
                  accent={planet.palette.accent}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#f3e6cf]">
                    {char.name}
                  </div>
                  <div className="truncate text-[10px] text-[#c7b394]">
                    {char.role}
                  </div>
                  <div className="mt-0.5 line-clamp-1 text-[10px] text-[#9c8a70]">
                    {char.location}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function EarthDomainsDirectoryCard({
  selectedNodeId,
  onSelectDomain,
  onOpenVoyage,
}: {
  selectedNodeId: string | null;
  onSelectDomain: (id: string) => void;
  onOpenVoyage: () => void;
}) {
  return (
    <div className="rounded-2xl border border-[#d4a657]/28 bg-[#131b21]/92 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.42)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[11px] font-semibold tracking-wider text-[#f0c97a] uppercase">
            BINARIA OCEAN · 7 EARTH DOMAINS
          </div>
          <h2 className="mt-0.5 font-display text-base font-bold text-[#f5ebd9]">
            지구 영지 7곳 디렉터리
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenVoyage}
          className="inline-flex items-center gap-1 rounded-full border border-[#f0c97a]/50 bg-[#9a6b2f]/30 px-2.5 py-1 text-[11px] font-semibold text-[#fff3cc] hover:bg-[#9a6b2f]/50"
        >
          <Ship className="h-3.5 w-3.5" />
          워프게이트 출항
        </button>
      </div>

      <div className="mt-3.5 space-y-2">
        {EARTH_DOMAINS.map((domain) => {
          const isSelected = selectedNodeId === domain.id;
          const isInactive = domain.status === "coming_soon" || !domain.href;
          return (
            <div
              key={domain.id}
              className={`rounded-xl border p-2.5 transition-colors ${
                isSelected
                  ? "border-[#f0c97a]/70 bg-[#231d14]/85"
                  : isInactive
                    ? "border-[#7c7060]/30 bg-[#121619]/65 opacity-80"
                    : "border-[#d4a657]/20 bg-[#0e151a]/80 hover:border-[#d4a657]/45"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectDomain(domain.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-[#f0c97a]">
                      {domain.landformIcon}
                    </span>
                    <span className="text-xs font-bold text-[#f5ebd9]">
                      {domain.name}
                    </span>
                    <span className="text-[10px] text-[#a79880]">
                      {domain.terrainLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-[#bfb097]">
                    {domain.facilities}
                  </p>
                </button>
                {domain.id === "astrolabe-ring" ? (
                  <button
                    type="button"
                    onClick={onOpenVoyage}
                    className="shrink-0 rounded-lg border border-[#f0c97a]/45 bg-[#9a6b2f]/25 px-2 py-1 text-[11px] font-semibold text-[#f4d88c] hover:bg-[#9a6b2f]/45"
                  >
                    출항
                  </button>
                ) : domain.href && !isInactive ? (
                  <Link
                    href={domain.href}
                    className="inline-flex shrink-0 items-center gap-0.5 rounded-lg border border-[#d4a657]/35 bg-[#1b1610] px-2 py-1 text-[11px] font-semibold text-[#e6c989] hover:border-[#f0c97a]"
                  >
                    입장
                    <ArrowUpRight className="h-3 w-3" />
                  </Link>
                ) : (
                  <span className="shrink-0 rounded-lg border border-[#7c7060]/40 bg-[#1c1916] px-2 py-1 text-[10px] font-semibold text-[#a8987d]">
                    비활성
                  </span>
                )}
              </div>

              {domain.subLinks && domain.subLinks.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#d4a657]/15 pt-2">
                  {domain.subLinks.map((sub) => (
                    <Link
                      key={sub.id}
                      href={sub.href}
                      className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/25 bg-[#17130e] px-2 py-0.5 text-[10px] font-medium text-[#e7d4b0] hover:border-[#f0c97a]/60"
                    >
                      <span>{sub.name}</span>
                      <ArrowUpRight className="h-2.5 w-2.5 text-[#d4a657]" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MascotWelcomeCard({
  planet,
  mascots,
  crewSummary,
}: {
  planet: PlanetConfig;
  mascots: readonly PlanetMascot[];
  crewSummary: RekcahCrewSummary;
}) {
  if (mascots.length === 0) return null;

  return (
    <div className="rounded-2xl border border-[#d4a657]/28 bg-[#17120d]/92 p-5 shadow-[0_14px_34px_rgba(0,0,0,0.42)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Ship className="h-4 w-4 text-[#f0c97a]" />
          <h3 className="font-display text-sm font-bold text-[#f5ebd9]">
            {planet.isEarth
              ? "지구 극지 파트너 · 리카호 공동 선원"
              : "행성 마스코트 · 리카호 마중 파트너"}
          </h3>
        </div>
        <span className="rounded-full border border-[#d4a657]/30 bg-[#231b12] px-2.5 py-0.5 text-[11px] font-semibold text-[#f0c97a] tabular-nums">
          선원 {crewSummary.boardedCount}/{crewSummary.totalCount}
        </span>
      </div>

      <div className="mt-3.5 space-y-3">
        {mascots.map((mascot) => {
          const crewStatus = crewSummary.roster.find((r) => r.id === mascot.id);
          const boarded = Boolean(crewStatus?.boarded);
          return (
            <div
              key={mascot.id}
              className={`rounded-xl border p-3 ${
                boarded
                  ? "border-[#5ebea6]/40 bg-[#13221f]/80"
                  : "border-[#d4a657]/22 bg-[#110d09]/85"
              }`}
            >
              <div className="flex items-start gap-3">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#0d141a]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={mascot.image}
                    alt={`${mascot.name} (${mascot.species})`}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-sm font-bold text-[#f5ebd9]">
                      {mascot.name}
                    </span>
                    <span className="text-[11px] text-[#bda889]">
                      {mascot.species}
                    </span>
                    <span
                      className={`ml-auto inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                        boarded
                          ? "border-[#7ee3ca]/50 bg-[#2d6a5e]/35 text-[#9cf0da]"
                          : "border-[#c9a252]/35 bg-[#261d14] text-[#d8c4a0]"
                      }`}
                    >
                      {boarded ? (
                        <>
                          <Star className="h-2.5 w-2.5 fill-current" />
                          리카호 승선 완료
                        </>
                      ) : (
                        "승선 대기 중"
                      )}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#e6d7bd]">
                    “{boarded ? mascot.boardingLine : mascot.greeting}”
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#a7957a]">
                    <span>{mascot.location}</span>
                    <span>{mascot.unlockCondition}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex justify-end">
        <Link
          href={
            planet.guildKey
              ? `/guilds?guild=${planet.guildKey}`
              : "/expedition/nearfield"
          }
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#f0c97a] transition-colors hover:text-[#fff3cc]"
        >
          {planet.isEarth
            ? "여명 반도 지구 탐사 진행하기"
            : `${planet.guildName} 장인 시험장 바로가기`}
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function ContinentBriefingContent({
  planet,
  continent,
  openFallbackContinent,
  onSelectPrereqSamePlanet,
}: {
  planet: PlanetConfig;
  continent: ResolvedContinentState;
  openFallbackContinent: ResolvedContinentState | null;
  onSelectPrereqSamePlanet: (realmKey: RealmKey) => void;
}) {
  const [curriculumOpen, setCurriculumOpen] = useState(true);
  const mentor = getPlanetCharacterById(planet.key, continent.leadCharacterId);
  const canEnter = continent.accessible && Boolean(continent.href);

  const ctaLabel = `${continent.landformIcon} ${continent.name} ${continent.travelVerb}`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] tracking-wider text-[#c9a252]">
            {continent.coordinateLabel}
          </span>
          <StatusBadge status={continent.status} />
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/35 bg-[#241c13] px-2 py-0.5 text-xs font-semibold text-[#f0c97a]">
            <span>{continent.landformIcon}</span>
            <span>{continent.landformLabel}</span>
          </span>
          <h3 className="font-display text-lg font-bold text-[#f7eedc]">
            {continent.name}
          </h3>
          <span className="text-xs text-[#a9967a]">{continent.englishName}</span>
        </div>

        <p className="mt-1 text-xs font-medium text-[#d8c4a0]">
          {continent.subject}
        </p>
      </div>

      {/* Admin Notice Banner */}
      {continent.noticeBanner && (
        <div className="flex items-start gap-2 rounded-xl border border-[#f0c97a]/45 bg-[#362814]/85 p-3 text-xs leading-relaxed text-[#f7e7c4]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#f0c97a]" />
          <span>{continent.noticeBanner}</span>
        </div>
      )}

      {/* Summary */}
      <p className="text-xs leading-relaxed text-[#ddd0b8]">
        {continent.summary}
      </p>

      {/* Mentor Card */}
      {mentor && (
        <div className="rounded-xl border border-[#d4a657]/20 bg-[#100d09]/85 p-3">
          <div className="flex items-center gap-2.5">
            <CharacterMedallion
              character={mentor}
              accent={planet.palette.accent}
              size="sm"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#f5ebd9]">
                  {mentor.name}
                </span>
                <span className="text-[11px] text-[#c7b394]">{mentor.role}</span>
              </div>
              <div className="text-[10px] text-[#9b896f]">
                {mentor.specialty}
              </div>
            </div>
          </div>
          <p className="mt-2 text-[11px] italic leading-relaxed text-[#d9c8ab]">
            “{mentor.quote}”
          </p>
        </div>
      )}

      {/* Prerequisites */}
      {continent.prereqs.length > 0 && (
        <div>
          <div className="mb-1.5 text-[11px] font-semibold text-[#bda889]">
            선행 권장 항로 ({continent.prereqText})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {continent.prereqs.map((prereqKey) => {
              const prereqRealm = EXPLORER_REALMS[prereqKey];
              const prereqPlanet = getPlanetKeyForRealm(prereqKey);
              if (prereqPlanet === planet.key) {
                return (
                  <button
                    key={prereqKey}
                    type="button"
                    onClick={() => onSelectPrereqSamePlanet(prereqKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1710] px-2.5 py-0.5 text-[11px] font-medium text-[#e8d5b3] hover:border-[#f0c97a]"
                  >
                    <MapPin className="h-3 w-3 text-[#d4a657]" />
                    {prereqRealm.name}
                  </button>
                );
              }
              return (
                <Link
                  key={prereqKey}
                  href={`/planets/${prereqPlanet}?continent=${prereqKey}`}
                  className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#1e1710] px-2.5 py-0.5 text-[11px] font-medium text-[#e8d5b3] hover:border-[#f0c97a]"
                >
                  <Orbit className="h-3 w-3 text-[#d4a657]" />
                  {prereqRealm.name}
                  <ArrowUpRight className="h-3 w-3 text-[#c9a252]" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Highlights */}
      {continent.highlights.length > 0 && (
        <ul className="space-y-1.5">
          {continent.highlights.map((item, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2 text-xs text-[#e2d4bc]"
            >
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d4a657]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Curriculum Units Accordion */}
      {continent.units.length > 0 && (
        <div className="rounded-xl border border-[#d4a657]/22 bg-[#110d09]/80">
          <button
            type="button"
            onClick={() => setCurriculumOpen((prev) => !prev)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
          >
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f3e6cf]">
              <BookOpen className="h-3.5 w-3.5 text-[#f0c97a]" />
              커리큘럼 거점 프리뷰 ({continent.units.length}개)
            </span>
            {curriculumOpen ? (
              <ChevronUp className="h-4 w-4 text-[#c9a252]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#c9a252]" />
            )}
          </button>
          {curriculumOpen && (
            <div className="divide-y divide-[#d4a657]/12 border-t border-[#d4a657]/15 px-3.5 py-1.5">
              {continent.units.map((unit) => (
                <div key={unit.unitKey} className="py-2">
                  <div className="text-xs font-semibold text-[#efe2ca]">
                    {unit.title}
                  </div>
                  {unit.summary && (
                    <div className="mt-0.5 text-[11px] text-[#a9967a]">
                      {unit.summary}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Capstone Relic & Stage Cert */}
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-xl border border-[#d4a657]/20 bg-[#14100b]/80 p-2.5">
          <div className="text-[10px] font-semibold text-[#c9a252]">
            캡스톤 유물
          </div>
          <div className="mt-0.5 text-xs font-semibold text-[#f3e6cf]">
            {continent.capstoneRelicTitle}
          </div>
        </div>
        <div className="rounded-xl border border-[#d4a657]/20 bg-[#14100b]/80 p-2.5">
          <div className="text-[10px] font-semibold text-[#c9a252]">
            단계 자격
          </div>
          <div className="mt-0.5 text-xs font-semibold text-[#f3e6cf]">
            {continent.stageCertTitle}
          </div>
        </div>
      </div>

      {/* Direct Travel-Verb CTA */}
      <div className="pt-1">
        {canEnter && continent.href ? (
          continent.external ? (
            <a
              href={continent.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#9a6b2f] px-4 py-3 text-sm font-bold text-[#fff8ea] shadow-[0_8px_22px_rgba(154,107,47,0.38)] transition-colors hover:bg-[#b27c36]"
            >
              <span>{ctaLabel}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          ) : (
            <Link
              href={continent.href}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#9a6b2f] px-4 py-3 text-sm font-bold text-[#fff8ea] shadow-[0_8px_22px_rgba(154,107,47,0.38)] transition-colors hover:bg-[#b27c36]"
            >
              <span>{ctaLabel}</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )
        ) : (
          <div className="space-y-2.5">
            <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#8a7d6a]/35 bg-[#201a14] px-4 py-3 text-xs font-semibold text-[#b8a78f]">
              <Lock className="h-4 w-4 text-[#c9a252]" />
              <span>
                {continent.status === "locked"
                  ? "현재 관리자에 의해 접근이 제한된 구역입니다."
                  : "개방 준비 중인 대륙입니다. 곧 탐험 항로가 열립니다."}
              </span>
            </div>
            {openFallbackContinent &&
              openFallbackContinent.realmKey !== continent.realmKey && (
                <button
                  type="button"
                  onClick={() =>
                    onSelectPrereqSamePlanet(openFallbackContinent.realmKey)
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#d4a657]/35 bg-[#17120c] px-3 py-2 text-xs font-semibold text-[#f0c97a] transition-colors hover:border-[#f0c97a]"
                >
                  <Compass className="h-3.5 w-3.5" />
                  운영 중인 대륙 먼저 보기: {openFallbackContinent.name}
                </button>
              )}
          </div>
        )}
      </div>
    </div>
  );
}

function EarthDomainBriefingContent({
  domain,
  onOpenVoyage,
}: {
  domain: EarthDomainConfig;
  onOpenVoyage: () => void;
}) {
  const isInactive = domain.status === "coming_soon" || !domain.href;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] tracking-wider text-[#c9a252]">
            EARTH DOMAIN · {domain.englishName.toUpperCase()}
          </span>
          <StatusBadge status={domain.status} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-md border border-[#d4a657]/35 bg-[#241c13] px-2 py-0.5 text-xs font-semibold text-[#f0c97a]">
            <span>{domain.landformIcon}</span>
            <span>{domain.terrainLabel}</span>
          </span>
          <h3 className="font-display text-lg font-bold text-[#f7eedc]">
            {domain.name}
          </h3>
        </div>
      </div>

      <div className="rounded-xl border border-[#d4a657]/20 bg-[#100d09]/85 p-3">
        <div className="text-[10px] font-semibold text-[#c9a252]">
          주요 시설 · 거점
        </div>
        <div className="mt-1 text-xs font-medium text-[#efe2ca]">
          {domain.facilities}
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[#ddd0b8]">
        {domain.roleSummary}
      </p>

      {domain.subLinks && domain.subLinks.length > 0 && (
        <div className="space-y-2">
          <div className="text-[11px] font-semibold text-[#bda889]">
            세부 실습 거점
          </div>
          {domain.subLinks.map((sub) => (
            <Link
              key={sub.id}
              href={sub.href}
              className="flex items-center justify-between rounded-xl border border-[#d4a657]/28 bg-[#18130d] px-3.5 py-2.5 transition-colors hover:border-[#f0c97a]"
            >
              <div>
                <div className="text-xs font-bold text-[#f5ebd9]">
                  {sub.name}
                </div>
                <div className="mt-0.5 text-[11px] text-[#b8a58b]">
                  {sub.subject}
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-[#f0c97a]" />
            </Link>
          ))}
        </div>
      )}

      <div className="pt-1">
        {domain.id === "astrolabe-ring" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={onOpenVoyage}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#9a6b2f] px-4 py-3 text-xs font-bold text-[#fff8ea] hover:bg-[#b27c36]"
            >
              <Ship className="h-4 w-4" />
              워프게이트 출항하기
            </button>
            <Link
              href="/"
              className="flex items-center justify-center gap-1.5 rounded-xl border border-[#d4a657]/40 bg-[#1a140f] px-4 py-3 text-xs font-semibold text-[#f0c97a] hover:border-[#f0c97a]"
            >
              성해 지도 홈 이동
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : domain.href && !isInactive ? (
          <Link
            href={domain.href}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#f0c97a]/70 bg-[#9a6b2f] px-4 py-3 text-sm font-bold text-[#fff8ea] shadow-[0_8px_22px_rgba(154,107,47,0.38)] transition-colors hover:bg-[#b27c36]"
          >
            <span>
              {domain.landformIcon} {domain.name} 입장하기
            </span>
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        ) : (
          <div className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#8a7d6a]/35 bg-[#201a14] px-4 py-3 text-xs font-semibold text-[#b8a78f]">
            <Lock className="h-4 w-4 text-[#c9a252]" />
            <span>추후 개방 예정 구역입니다.</span>
          </div>
        )}
      </div>
    </div>
  );
}

export function PlanetGlobeClient({
  planetKey,
  initialContinentKey,
  displayName,
  isAdmin,
  isAuthenticated,
  supabaseConfigured,
  realmManifest = null,
}: PlanetGlobeClientProps) {
  const allPlanetsResolved = useMemo<Record<PlanetKey, ResolvedPlanetState>>(
    () => resolveAllPlanetsWithManifest(realmManifest ?? null),
    [realmManifest],
  );

  const resolvedPlanet = allPlanetsResolved[planetKey];
  const planet = resolvedPlanet.planet;
  const continents = resolvedPlanet.continents;

  // Initial selected node ID (supports ?continent=<realmKey|domainId>)
  const defaultSelectedId = useMemo(() => {
    if (initialContinentKey) {
      if (continents.some((c) => c.realmKey === initialContinentKey)) {
        return initialContinentKey;
      }
      if (
        planet.isEarth &&
        EARTH_DOMAINS.some((d) => d.id === initialContinentKey)
      ) {
        return initialContinentKey;
      }
    }
    const firstOpen = continents.find(
      (c) => c.status === "open" || c.status === "beta",
    );
    if (firstOpen) return firstOpen.realmKey;
    if (continents[0]) return continents[0].realmKey;
    if (planet.isEarth) return EARTH_DOMAINS[0]!.id;
    return null;
  }, [continents, initialContinentKey, planet.isEarth]);

  const [selectedId, setSelectedId] = useState<string | null>(defaultSelectedId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [voyageModalOpen, setVoyageModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"atlas2d" | "observatory">(() =>
    planet.isEarth ? "observatory" : "atlas2d",
  );

  const [guildState, setGuildState] = useState<GuildHallState>(
    EMPTY_GUILD_HALL_STATE,
  );
  const [crewSummary, setCrewSummary] = useState<RekcahCrewSummary>(() =>
    computeRekcahCrew({ earthCompleted: false, masteredGuildKeys: [] }),
  );

  // Sync selectedId & default viewMode when planetKey changes
  useEffect(() => {
    setSelectedId(defaultSelectedId);
    setHoveredId(null);
    setMobileDrawerOpen(false);
    setViewMode(planet.isEarth ? "observatory" : "atlas2d");
  }, [defaultSelectedId, planet.isEarth, planetKey]);

  // Hydrate guild mastery & Rekcah mascot crew state (Fallback-First)
  useEffect(() => {
    let active = true;
    const localGuild = loadLocalGuildHallState();
    setGuildState(localGuild);
    setCrewSummary(loadLocalRekcahCrewState());

    fetchMyGuildHallState()
      .then((remoteGuild) => {
        if (!active) return;
        setGuildState(remoteGuild);
        setCrewSummary(
          computeRekcahCrew({
            earthCompleted:
              remoteGuild.earthCertEarned || loadLocalEarthCompleted(),
            masteredGuildKeys: extractMasteredGuildKeys(remoteGuild),
          }),
        );
      })
      .catch(() => {
        // Fallback-First: keep local state
      });

    return () => {
      active = false;
    };
  }, [isAuthenticated, supabaseConfigured]);

  const selectedContinent = useMemo(
    () => continents.find((c) => c.realmKey === selectedId) ?? null,
    [continents, selectedId],
  );

  const selectedEarthDomain = useMemo(
    () =>
      planet.isEarth
        ? (EARTH_DOMAINS.find((d) => d.id === selectedId) ?? null)
        : null,
    [planet.isEarth, selectedId],
  );

  const openFallbackContinent = useMemo(
    () =>
      continents.find(
        (c) =>
          c.accessible &&
          Boolean(c.href) &&
          (c.status === "open" || c.status === "beta"),
      ) ?? null,
    [continents],
  );

  function syncUrlContinent(nodeId: string) {
    if (typeof window === "undefined") return;
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("continent", nodeId);
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore history errors
    }
  }

  function handleSelectNode(nodeId: string) {
    setSelectedId(nodeId);
    syncUrlContinent(nodeId);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDrawerOpen(true);
    }
  }

function toObservatoryLandform(landform: RealmLandform): ObservatoryLandform {
  if (landform === "newworld") return "frontier";
  return landform;
}

  // Build PlanetObservatorySvg nodes
  const observatoryNodes = useMemo<ObservatoryNode[]>(() => {
    const continentNodes: ObservatoryNode[] = continents.map((c) => ({
      id: c.realmKey,
      name: c.name,
      englishName: c.englishName,
      landform: toObservatoryLandform(c.landform),
      landformIcon: c.landformIcon,
      status: c.status,
      accessible: c.accessible,
      pinX: c.pinX,
      pinY: c.pinY,
      labelX: c.labelX,
      labelY: c.labelY,
      alignmentAngle: c.alignmentAngle,
      progressPercent: c.progressPercent,
      isAdminHiddenPreview: c.isHidden && resolvedPlanet.isAdminView,
      subtitle: c.subject,
    }));

    if (!planet.isEarth) {
      return continentNodes;
    }

    const domainNodes: ObservatoryNode[] = EARTH_DOMAINS.map((d) => ({
      id: d.id,
      name: d.name,
      englishName: d.englishName,
      landform: "realm",
      landformIcon: d.landformIcon,
      status: d.status,
      accessible: d.status !== "coming_soon" && Boolean(d.href),
      pinX: d.pinX,
      pinY: d.pinY,
      labelX: d.pinX,
      labelY: d.pinY + 26,
      subtitle: d.terrainLabel,
    }));

    return [...continentNodes, ...domainNodes];
  }, [continents, planet.isEarth, resolvedPlanet.isAdminView]);

  const observatoryRoutes = useMemo<ObservatoryRoute[]>(
    () =>
      planet.intraRoutes.map((r) => ({
        fromId: r.from,
        toId: r.to,
        label: r.label,
        dashed: true,
      })),
    [planet.intraRoutes],
  );

  const astrolabeRotation = useMemo(() => {
    if (selectedContinent) return selectedContinent.alignmentAngle;
    if (planet.constellation) return planet.constellation.angleDeg % 360;
    return 0;
  }, [planet.constellation, selectedContinent]);

  const constellationLabel = planet.constellation
    ? `${planet.constellation.name} · ${planet.constellation.latinName}`
    : "비나리아 대양 · 아스트롤라베 환성";

  const shelterHref = `/shelter?from=planet-${planetKey}&return=${encodeURIComponent(
    `/planets/${planetKey}`,
  )}`;

  const hasPlanetMascotBoarded = (key: PlanetKey): boolean => {
    const p = allPlanetsResolved[key].planet;
    if (p.mascots.length === 0) return false;
    return p.mascots.some((m) =>
      crewSummary.roster.some((r) => r.id === m.id && r.boarded),
    );
  };

  if (viewMode === "atlas2d" && !planet.isEarth) {
    return (
      <>
        <PlanetAtlas2DStage
          planetKey={planetKey}
          resolvedPlanet={resolvedPlanet}
          allPlanetsResolved={allPlanetsResolved}
          selectedContinent={selectedContinent}
          openFallbackContinent={openFallbackContinent}
          selectedId={selectedId}
          hoveredId={hoveredId}
          onSelectNode={(nodeId) => {
            setSelectedId(nodeId);
            syncUrlContinent(nodeId);
          }}
          onHoverNode={setHoveredId}
          displayName={displayName}
          isAdmin={isAdmin}
          guildState={guildState}
          crewSummary={crewSummary}
          observatoryNodes={observatoryNodes}
          observatoryRoutes={observatoryRoutes}
          astrolabeRotation={astrolabeRotation}
          constellationLabel={constellationLabel}
          onSwitchToObservatory={() => setViewMode("observatory")}
          onOpenVoyage={() => setVoyageModalOpen(true)}
        />

        {/* Rekcah Warp Gate Voyage Modal */}
        <RekcahVoyageModal
          open={voyageModalOpen}
          onClose={() => setVoyageModalOpen(false)}
          initialPlanetKey={planetKey === "earth" ? null : planetKey}
        />
      </>
    );
  }

  return (
    <div
      className="min-h-screen text-[#f4ebdc]"
      style={{
        background: `linear-gradient(155deg, ${planet.palette.bgFrom} 0%, ${planet.palette.bgVia} 48%, ${planet.palette.bgTo} 100%)`,
      }}
    >
      {/* Top Sticky Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#d4a657]/25 bg-[#120e0a]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#f0c97a]/60"
              aria-label="compazplay 성해 지도 홈으로 돌아가기"
            >
              <CompassLogo className="h-9 w-9" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate font-display text-base font-bold text-[#f7eedc] sm:text-lg">
                  {planet.name}
                </h1>
                <span
                  className="rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    borderColor: `${planet.palette.accent}55`,
                    backgroundColor: planet.palette.accentSoft,
                    color: planet.palette.accent,
                  }}
                >
                  {planet.guildName}
                </span>
                {isAdmin && (
                  <span className="rounded-full border border-[#f0c97a]/50 bg-[#9a6b2f]/30 px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#f4d88c]">
                    ADMIN
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] text-[#b4a187]">
                {planet.englishName} · {planet.etymology} · {displayName}
              </p>
            </div>
          </div>

          {/* Fixed Right Actions: 2D Atlas Toggle + Shelter Summon + Return to Earth / Star Sea */}
          <div className="flex items-center gap-2">
            {!planet.isEarth && (
              <button
                type="button"
                onClick={() => setViewMode("atlas2d")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#7ee3ca]/55 bg-[#15322d]/90 px-3 py-1.5 text-xs font-semibold text-[#c5fff0] transition-colors hover:border-[#7ee3ca] hover:bg-[#1e463f]"
              >
                <MapIcon className="h-3.5 w-3.5 text-[#7ee3ca]" />
                <span>2D 고지도</span>
              </button>
            )}
            <Link
              href={shelterHref}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#231b12] px-3 py-1.5 text-xs font-semibold text-[#f0c97a] transition-colors hover:border-[#f0c97a] hover:bg-[#2f2317]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>쉘터 소환</span>
            </Link>
            <Link
              href="/?view=atlas2d"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#17120d] px-3 py-1.5 text-xs font-semibold text-[#e6d6bc] transition-colors hover:border-[#f0c97a]/60 hover:text-[#fff6e5]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>
                {planet.isEarth ? "성해 지도로 돌아가기" : "지구 귀환"}
              </span>
            </Link>
          </div>
        </div>

        {/* Star Sea + 7-Planet Quick Switcher Bar */}
        <div className="border-t border-[#d4a657]/15 bg-[#0e0b08]/80">
          <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
            <Link
              href="/?view=starsea"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#17120d]/90 px-3 py-1 text-xs font-semibold text-[#e6d6bc] transition-colors hover:border-[#f0c97a]/65 hover:text-[#fff6e5]"
            >
              <Orbit className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>성해 지도</span>
            </Link>
            <Link
              href="/?view=atlas2d"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#d4a657]/30 bg-[#17120d]/90 px-3 py-1 text-xs font-semibold text-[#e6d6bc] transition-colors hover:border-[#f0c97a]/65 hover:text-[#fff6e5]"
            >
              <MapIcon className="h-3.5 w-3.5 text-[#f0c97a]" />
              <span>지구 지도</span>
            </Link>
            <span
              className="mx-0.5 h-4 w-px shrink-0 bg-[#d4a657]/25"
              aria-hidden="true"
            />
            {PLANET_ORDER.filter(
              (key) =>
                key !== "earth" &&
                (!allPlanetsResolved[key].isPlanetHidden || key === planetKey),
            ).map((key) => {
              const item = allPlanetsResolved[key];
              const isCurrent = key === planetKey;
              const boarded = hasPlanetMascotBoarded(key);
              return (
                <Link
                  key={key}
                  href={`/planets/${key}`}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    isCurrent
                      ? "border-[#f0c97a]/75 bg-[#2a2014] text-[#fff6e5] shadow-[0_0_12px_rgba(240,201,122,0.18)]"
                      : "border-[#d4a657]/20 bg-[#15110c]/85 text-[#c9b79c] hover:border-[#d4a657]/45 hover:text-[#f5ebd9]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: item.planet.palette.accent }}
                  />
                  <span>{item.planet.shortName}</span>
                  <span className="font-mono text-[10px] text-[#9e8c72] tabular-nums">
                    {item.openCount}/{item.totalCount}
                  </span>
                  {boarded && (
                    <Star
                      className="h-3 w-3 fill-[#f0c97a] text-[#f0c97a]"
                      aria-label="마스코트 승선 완료"
                    />
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Planet Hero + Mastery HUD */}
        <section
          className="relative overflow-hidden rounded-2xl border border-[#d4a657]/28 bg-[#15100c]/88 p-5 shadow-[0_18px_42px_rgba(0,0,0,0.45)] sm:p-6"
          style={{
            backgroundImage: `radial-gradient(circle at 85% 15%, ${planet.palette.glowRgba}, transparent 55%)`,
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/35 bg-[#221a12] px-2.5 py-0.5 text-[#f0c97a]">
                  <Globe2 className="h-3.5 w-3.5" />
                  {planet.constellation
                    ? `${planet.constellation.name} (${planet.constellation.latinName})`
                    : "비나리아 대양 · 공통 기초 행성"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#d4a657]/22 bg-[#1a140e] px-2.5 py-0.5 text-[#d4c2a3]">
                  <Anchor className="h-3 w-3 text-[#c9a252]" />
                  정박 항구: {planet.harbor.name}
                </span>
              </div>
              <h2 className="mt-2.5 font-display text-2xl font-bold text-[#f8f0e0] sm:text-3xl">
                {planet.name}
                <span className="ml-2 text-sm font-normal text-[#bda889]">
                  {planet.guildMission}
                </span>
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#d9ccb5] sm:text-sm">
                {planet.overview}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {!planet.isEarth && (
                <button
                  type="button"
                  onClick={() => setVoyageModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#d4a657]/40 bg-[#221a12] px-3.5 py-2 text-xs font-semibold text-[#f0c97a] transition-colors hover:border-[#f0c97a]"
                >
                  <Ship className="h-3.5 w-3.5" />
                  다른 행성 항해하기
                </button>
              )}
              <Link
                href="/?view=atlas2d"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                  planet.isEarth
                    ? "hidden"
                    : "border-[#d4a657]/25 bg-[#16110c] text-[#d8c4a0] hover:border-[#d4a657]/55"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                지구 2D 지도
              </Link>
            </div>
          </div>

          {/* Mastery Progress Track */}
          {planet.isEarth ? (
            <EarthMasteryHud
              guildState={guildState}
              crewSummary={crewSummary}
              onOpenVoyage={() => setVoyageModalOpen(true)}
            />
          ) : (
            <GuildMasteryHud
              planet={planet}
              guildState={guildState}
              crewSummary={crewSummary}
            />
          )}
        </section>

        {/* Main 2-Column Interactive Workspace */}
        <section className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Left 7 Columns: Observatory SVG Globe */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-[#d4a657]/28 bg-[#120e0a]/90 p-4 shadow-[0_18px_42px_rgba(0,0,0,0.48)] sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#f0c97a]">
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>천문 구체 관측도 · 아스트롤라베 정렬</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#b8a58b]">
                    {planet.isEarth
                      ? "남북 극지 대륙과 지구 영지 7곳을 클릭해 상세 정보와 출항 경로를 확인해 보세요."
                      : "대륙을 클릭하면 황동 아스트롤라베가 정렬되며 커리큘럼과 진입 경로가 열립니다."}
                  </p>
                </div>
                <span className="rounded-full border border-[#d4a657]/25 bg-[#1c150f] px-2.5 py-1 font-mono text-[11px] text-[#d8c4a0] tabular-nums">
                  {astrolabeRotation}° ALIGN
                </span>
              </div>

              {/* Observatory SVG */}
              <div className="flex items-center justify-center py-1">
                <PlanetObservatorySvg
                  planetKey={planetKey}
                  planetName={planet.name}
                  palette={planet.palette}
                  nodes={observatoryNodes}
                  selectedNodeId={selectedId}
                  hoveredNodeId={hoveredId}
                  onSelectNode={handleSelectNode}
                  onHoverNode={setHoveredId}
                  routes={observatoryRoutes}
                  harbor={{
                    name: planet.harbor.name,
                    x: planet.harbor.pinX,
                    y: planet.harbor.pinY,
                    description: planet.harbor.description,
                  }}
                  astrolabeRotation={astrolabeRotation}
                  constellationName={constellationLabel}
                  showHarbor={true}
                />
              </div>

              {/* Continent Quick Selector Chips */}
              <div className="mt-4 border-t border-[#d4a657]/18 pt-4">
                <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-[#cbb89b]">
                  <span>
                    {planet.isEarth
                      ? `지구 극지 대륙 (${continents.length}곳)`
                      : `소속 대륙 빠른 선택 (${continents.length}곳)`}
                  </span>
                  <span className="text-[#9e8c72] lg:hidden">
                    탭하면 상세 서랍이 열립니다
                  </span>
                </div>

                {continents.length === 0 ? (
                  <div className="rounded-xl border border-[#d4a657]/20 bg-[#19130d] p-4 text-center text-xs text-[#b8a58b]">
                    현재 공개된 대륙이 없습니다.
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {continents.map((c) => {
                      const active = selectedId === c.realmKey;
                      return (
                        <button
                          key={c.realmKey}
                          type="button"
                          onClick={() => handleSelectNode(c.realmKey)}
                          className={`flex items-start justify-between gap-2 rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-[#f0c97a]/75 bg-[#251d13]"
                              : "border-[#d4a657]/20 bg-[#17120c]/85 hover:border-[#d4a657]/45"
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs text-[#f0c97a]">
                                {c.landformIcon}
                              </span>
                              <span className="truncate text-xs font-bold text-[#f5ebd9]">
                                {c.name}
                              </span>
                            </div>
                            <div className="mt-0.5 truncate text-[11px] text-[#b4a187]">
                              {c.subject}
                            </div>
                          </div>
                          <StatusBadge status={c.status} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Legend */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#9e8c72]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#7ee3ca]" />
                    운영 중
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#f0c97a]" />
                    베타
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#e6c37a]" />
                    개방 예정
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[#a8987d]" />
                    잠금
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Anchor className="h-3 w-3 text-[#c9a252]" />
                    리카호 정박 항구
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 Columns: 3-Card Briefing Stack */}
          <div className="space-y-5 lg:col-span-5">
            {/* Card 1: Guild Master & Characters OR Earth 7 Domains Directory */}
            {planet.isEarth ? (
              <EarthDomainsDirectoryCard
                selectedNodeId={selectedId}
                onSelectDomain={handleSelectNode}
                onOpenVoyage={() => setVoyageModalOpen(true)}
              />
            ) : (
              <GuildRosterCard planet={planet} />
            )}

            {/* Card 2: Planet Mascot Welcome Card */}
            <MascotWelcomeCard
              planet={planet}
              mascots={planet.mascots}
              crewSummary={crewSummary}
            />

            {/* Card 3: Selected Continent / Domain Detail (Desktop inline) */}
            <div className="rounded-2xl border border-[#d4a657]/32 bg-[#17120d]/95 p-5 shadow-[0_16px_38px_rgba(0,0,0,0.48)]">
              <div className="mb-3 flex items-center gap-2 border-b border-[#d4a657]/18 pb-2.5">
                <ScrollText className="h-4 w-4 text-[#f0c97a]" />
                <span className="font-display text-sm font-bold text-[#f5ebd9]">
                  {selectedEarthDomain
                    ? "선택 영지 브리핑"
                    : "선택 대륙 상세 브리핑"}
                </span>
              </div>

              {selectedContinent ? (
                <ContinentBriefingContent
                  planet={planet}
                  continent={selectedContinent}
                  openFallbackContinent={openFallbackContinent}
                  onSelectPrereqSamePlanet={(key) => handleSelectNode(key)}
                />
              ) : selectedEarthDomain ? (
                <EarthDomainBriefingContent
                  domain={selectedEarthDomain}
                  onOpenVoyage={() => setVoyageModalOpen(true)}
                />
              ) : (
                <div className="flex items-center gap-2 py-6 text-xs text-[#b8a58b]">
                  <Info className="h-4 w-4 text-[#c9a252]" />
                  <span>지도에서 대륙이나 영지를 선택해 보세요.</span>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Mobile Bottom Preview Drawer (< 1024px) */}
      {mobileDrawerOpen && (selectedContinent || selectedEarthDomain) && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="선택 대륙 미리보기"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="max-h-[84dvh] w-full overflow-y-auto rounded-t-2xl border-t border-[#d4a657]/45 bg-[#17120d] p-5 shadow-[0_-16px_42px_rgba(0,0,0,0.65)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[#d4a657]/20 pb-3">
              <div className="flex items-center gap-2">
                <ScrollText className="h-4 w-4 text-[#f0c97a]" />
                <span className="font-display text-sm font-bold text-[#f5ebd9]">
                  {selectedEarthDomain
                    ? selectedEarthDomain.name
                    : selectedContinent?.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#d4a657]/35 bg-[#231b12] text-[#e6d6bc]"
                aria-label="미리보기 닫기"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedContinent ? (
              <ContinentBriefingContent
                planet={planet}
                continent={selectedContinent}
                openFallbackContinent={openFallbackContinent}
                onSelectPrereqSamePlanet={(key) => {
                  setSelectedId(key);
                  syncUrlContinent(key);
                }}
              />
            ) : selectedEarthDomain ? (
              <EarthDomainBriefingContent
                domain={selectedEarthDomain}
                onOpenVoyage={() => {
                  setMobileDrawerOpen(false);
                  setVoyageModalOpen(true);
                }}
              />
            ) : null}
          </div>
        </div>
      )}

      {/* Rekcah Warp Gate Voyage Modal */}
      <RekcahVoyageModal
        open={voyageModalOpen}
        onClose={() => setVoyageModalOpen(false)}
        initialPlanetKey={planetKey === "earth" ? null : planetKey}
      />
    </div>
  );
}

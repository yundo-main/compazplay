"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Compass,
  Footprints,
  LampDesk,
  MapPin,
  RotateCcw,
  Ship,
  Snowflake,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { PythoniaWorkbench } from "@/components/pythonia-workbench";
import { RekcahVoyageModal } from "@/components/rekcah-voyage-modal";
import { TabulaWorkbench } from "@/components/tabula-workbench";
import {
  CONTINENT_RECOMMENDATIONS,
  EARTH_POLAR_BASES,
  EMPTY_NEARFIELD_STATE,
  loadNearfieldState,
  NEARFIELD_SPOTS,
  runNearfieldTerminalCommand,
  saveNearfieldState,
  type NearfieldProgressState,
  type NearfieldSpotId,
  type PythonMissionId,
  type RecommendedTrackKey,
} from "@/lib/nearfield-expedition";
import { TABULA_SQL_MISSIONS, type TabulaMissionId } from "@/lib/tabula-sql";
import { syncExplorerRank } from "@/lib/guild-hall";
import type { VoyagePlanetKey } from "@/lib/voyage";

import {
  resolveNearfieldContent,
  type EffectiveRealmManifest,
} from "@/lib/realm-control";

interface NearfieldExpeditionClientProps {
  userEmail: string;
  manifest?: EffectiveRealmManifest | null;
}

const WALK_PATH_POINTS =
  "M 28 49 Q 23 35 24 21 Q 38 22 53 29 Q 61 31 68 36 Q 62 50 56 62 Q 66 61 76 56";

export function NearfieldExpeditionClient({
  userEmail,
  manifest = null,
}: NearfieldExpeditionClientProps) {
  const resolved = useMemo(() => resolveNearfieldContent(manifest), [manifest]);
  const spots = resolved.spots;
  const pythonMissions = resolved.pythonMissions;
  const displayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail || "탐험가";

  const [progress, setProgress] = useState<NearfieldProgressState>(EMPTY_NEARFIELD_STATE);
  const [activeSpotId, setActiveSpotId] = useState<NearfieldSpotId>("plaza");
  const [dialogueOpen, setDialogueOpen] = useState(true);
  const [rightTab, setRightTab] = useState<"spots" | "polar" | "gear">("spots");
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [voyageModalOpen, setVoyageModalOpen] = useState(false);
  const [voyageForceFull, setVoyageForceFull] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const initializedRef = useRef(false);
  const briefingRef = useRef<HTMLDivElement | null>(null);

  // Spot 1: Plaza quiz state
  const [plazaQ1, setPlazaQ1] = useState<string | null>(null);
  const [plazaQ2, setPlazaQ2] = useState<string | null>(null);

  // Spot 2: Beacon Hill mini terminal state
  const [termInput, setTermInput] = useState("");
  const [termLog, setTermLog] = useState<string[]>([
    "compaz-beacon-hill:~$ # ping 192.168.1.1 와 ls 를 차례로 실행해 보세요!",
  ]);
  const [ranPing, setRanPing] = useState(false);
  const [ranLs, setRanLs] = useState(false);

  // Spot 3: Workshop SW + Data micro challenge
  const [swPicked, setSwPicked] = useState<string | null>(null);
  const [dataPicked, setDataPicked] = useState<string | null>(null);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const saved = loadNearfieldState();
    setProgress(saved);
    if (saved.completedSpots.length > 0) {
      const allDone =
        spots.length > 0 && spots.every((s) => saved.completedSpots.includes(s.id));
      void syncExplorerRank(saved.completedSpots, allDone);
    }

    // Support direct hash links such as /expedition/nearfield#tabula or #pythonia
    const rawHash =
      typeof window !== "undefined"
        ? window.location.hash.replace(/^#/, "").trim().toLowerCase()
        : "";
    const hashSpot = rawHash ? spots.find((s) => s.id === rawHash) : undefined;
    if (hashSpot) {
      setActiveSpotId(hashSpot.id);
      setDialogueOpen(true);
      return;
    }

    // Focus first uncompleted spot on initial load only (non-linear free exploration thereafter)
    const nextUncompleted = spots.find((s) => !saved.completedSpots.includes(s.id));
    if (nextUncompleted) {
      setActiveSpotId(nextUncompleted.id);
    }
  }, [spots]);

  // Keep hash navigation (#pythonia, #tabula, etc.) reactive even after initial mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    function syncFromHash() {
      const rawHash = window.location.hash.replace(/^#/, "").trim().toLowerCase();
      if (!rawHash) return;
      const hashSpot = spots.find((s) => s.id === rawHash);
      if (hashSpot) {
        setActiveSpotId(hashSpot.id);
        setDialogueOpen(true);
      }
    }
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, [spots]);

  function handleSelectSpot(spotId: NearfieldSpotId) {
    setActiveSpotId(spotId);
    setDialogueOpen(true);
    const targetSpot = spots.find((s) => s.id === spotId);
    if (targetSpot) {
      showToast(`「${targetSpot.name}」 거점으로 이동했습니다.`);
    }
    if (typeof window !== "undefined") {
      try {
        window.history.replaceState(null, "", `#${spotId}`);
      } catch {
        // ignore history errors in restricted contexts
      }
      window.requestAnimationFrame(() => {
        briefingRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    }
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((cur) => (cur === msg ? null : cur));
    }, 3200);
  }

  function markSpotCompleted(spotId: NearfieldSpotId, recommended?: RecommendedTrackKey) {
    setProgress((prev) => {
      const nextSpots = prev.completedSpots.includes(spotId)
        ? prev.completedSpots
        : [...prev.completedSpots, spotId];
      const nextState: NearfieldProgressState = {
        completedSpots: nextSpots,
        completedPythonMissions: prev.completedPythonMissions ?? [],
        completedSqlMissions: prev.completedSqlMissions ?? [],
        recommendedTrack: recommended ?? prev.recommendedTrack,
        updatedAt: new Date().toISOString(),
      };
      saveNearfieldState(nextState);
      const allDone =
        spots.length > 0 && spots.every((s) => nextSpots.includes(s.id));
      void syncExplorerRank(nextSpots, allDone);
      return nextState;
    });
    const spot = NEARFIELD_SPOTS.find((s) => s.id === spotId);
    if (spot) {
      showToast(`✓ 「${spot.name}」 답사 완료! [${spot.rewardBadge}] 획득`);
    }
  }

  function handleResetNearfield() {
    saveNearfieldState(EMPTY_NEARFIELD_STATE);
    setProgress(EMPTY_NEARFIELD_STATE);
    setPlazaQ1(null);
    setPlazaQ2(null);
    setRanPing(false);
    setRanLs(false);
    setSwPicked(null);
    setDataPicked(null);
    setActiveSpotId("plaza");
    setTermLog(["compaz-beacon-hill:~$ # ping 192.168.1.1 와 ls 를 차례로 실행해 보세요!"]);
    showToast("지구 탐사 기록을 초기화했습니다.");
  }

  function handleRunTerminal(cmdRaw: string) {
    const cmd = cmdRaw.trim();
    if (!cmd) return;
    const res = runNearfieldTerminalCommand(cmd);
    setTermLog((prev) => [...prev.slice(-8), `explorer@beacon-hill:~$ ${cmd}`, ...res.output]);
    setTermInput("");

    const nextPing = ranPing || res.kind === "ping";
    const nextLs = ranLs || res.kind === "ls";
    if (res.kind === "ping") setRanPing(true);
    if (res.kind === "ls") setRanLs(true);

    if (nextPing && nextLs && !progress.completedSpots.includes("beacon-hill")) {
      markSpotCompleted("beacon-hill");
    }
  }

  function markPythonMissionPassed(missionId: PythonMissionId) {
    let completedPythoniaNow = false;
    setProgress((prev) => {
      const prevMissions = prev.completedPythonMissions ?? [];
      const nextMissions = prevMissions.includes(missionId)
        ? prevMissions
        : [...prevMissions, missionId];
      const allPythonDone =
        pythonMissions.length > 0 &&
        pythonMissions.every((m) => nextMissions.includes(m.id));
      const hadPythonia = prev.completedSpots.includes("pythonia");
      const nextSpots =
        allPythonDone && !hadPythonia
          ? [...prev.completedSpots, "pythonia" as NearfieldSpotId]
          : prev.completedSpots;
      if (allPythonDone && !hadPythonia) {
        completedPythoniaNow = true;
      }
      const nextState: NearfieldProgressState = {
        completedSpots: nextSpots,
        completedPythonMissions: nextMissions,
        completedSqlMissions: prev.completedSqlMissions ?? [],
        recommendedTrack: prev.recommendedTrack,
        updatedAt: new Date().toISOString(),
      };
      saveNearfieldState(nextState);
      if (allPythonDone && !hadPythonia) {
        const allDone =
          spots.length > 0 && spots.every((s) => nextSpots.includes(s.id));
        void syncExplorerRank(nextSpots, allDone);
      }
      return nextState;
    });
    if (completedPythoniaNow) {
      const spot = NEARFIELD_SPOTS.find((s) => s.id === "pythonia");
      if (spot) {
        showToast(`✓ 「${spot.name}」 Python 3 미션 모두 통과! [${spot.rewardBadge}] 획득`);
      }
    }
  }

  function markSqlMissionPassed(missionId: TabulaMissionId) {
    let completedTabulaNow = false;
    setProgress((prev) => {
      const prevMissions = prev.completedSqlMissions ?? [];
      const nextMissions = prevMissions.includes(missionId)
        ? prevMissions
        : [...prevMissions, missionId];
      const allSqlDone =
        TABULA_SQL_MISSIONS.length > 0 &&
        TABULA_SQL_MISSIONS.every((m) => nextMissions.includes(m.id));
      const hadTabula = prev.completedSpots.includes("tabula");
      const nextSpots =
        allSqlDone && !hadTabula
          ? [...prev.completedSpots, "tabula" as NearfieldSpotId]
          : prev.completedSpots;
      if (allSqlDone && !hadTabula) {
        completedTabulaNow = true;
      }
      const nextState: NearfieldProgressState = {
        completedSpots: nextSpots,
        completedPythonMissions: prev.completedPythonMissions ?? [],
        completedSqlMissions: nextMissions,
        recommendedTrack: prev.recommendedTrack,
        updatedAt: new Date().toISOString(),
      };
      saveNearfieldState(nextState);
      if (allSqlDone && !hadTabula) {
        const allDone =
          spots.length > 0 && spots.every((s) => nextSpots.includes(s.id));
        void syncExplorerRank(nextSpots, allDone);
      }
      return nextState;
    });
    if (completedTabulaNow) {
      const spot = NEARFIELD_SPOTS.find((s) => s.id === "tabula");
      if (spot) {
        showToast(`✓ 「${spot.name}」 SQL 기초 미션 모두 통과! [${spot.rewardBadge}] 획득`);
      }
    }
  }

  const activeSpot = spots.find((s) => s.id === activeSpotId) ?? spots[0]!;
  const completedCount = progress.completedSpots.filter((id) =>
    spots.some((s) => s.id === id),
  ).length;
  const totalSpotCount = spots.length;
  const allCleared = completedCount >= totalSpotCount;
  const recommendation = progress.recommendedTrack
    ? CONTINENT_RECOMMENDATIONS[progress.recommendedTrack]
    : null;

  const recommendedPlanetKey: VoyagePlanetKey | null =
    progress.recommendedTrack === "linux" || progress.recommendedTrack === "network"
      ? "secura"
      : progress.recommendedTrack === "sweng"
        ? "boolia"
        : progress.recommendedTrack === "data"
          ? "logica"
          : null;

  function openVoyageModal(forceFull = false) {
    setVoyageForceFull(forceFull);
    setVoyageModalOpen(true);
  }

  const isPlazaDone = progress.completedSpots.includes("plaza");
  const isBeaconDone = progress.completedSpots.includes("beacon-hill");
  const isWorkshopDone = progress.completedSpots.includes("workshop");
  const isPythoniaDone = progress.completedSpots.includes("pythonia");
  const isTabulaDone = progress.completedSpots.includes("tabula");
  const isPierDone = progress.completedSpots.includes("dawn-pier");

  const nextSpot =
    spots.find((s) => !progress.completedSpots.includes(s.id)) ??
    spots[totalSpotCount - 1]!;

  if (!resolved.accessible) {
    return (
      <main className="min-h-screen bg-[#15100c] text-[#f5efe3] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#d4a657]/50 bg-[#1e1712] p-6 text-center space-y-4 shadow-2xl">
          <CompassLogo className="w-12 h-12 mx-auto" />
          <h1 className="font-display text-xl font-bold text-[#f0c97a]">
            지구 탐사 권역이 현재 제한되어 있습니다
          </h1>
          <p className="text-xs leading-relaxed text-[#c9bba5]">
            {resolved.noticeBanner ||
              "총괄 관리자에 의해 이 권역의 접근이 잠금 또는 지정 반 전용으로 설정되어 있습니다."}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a] bg-[#8b5e24]/60 px-4 py-2 text-xs font-bold text-[#fffaf0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>컴파즈 세계 지도로 돌아가기</span>
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      className="portal-slg-stage"
      data-active-spot={activeSpot.id}
      aria-label="컴파즈 성해 · 지구 탐사 (공통 기초)"
    >
      {/* Zone 1: Overland Earth Expedition Map */}
      <section className="absolute inset-0 overflow-hidden bg-[#1a2920]" aria-label="지구 탐사 지도">
        <img
          src="/images/nearfield-land-map.webp"
          alt="지구 탐사 (공통 기초) 육상 탐험 지도"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="portal-slg-grid pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="portal-slg-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Winding Walking Trail SVG */}
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={WALK_PATH_POINTS}
            className="portal-slg-route portal-slg-route-open"
            style={{ stroke: "rgba(240, 201, 122, 0.82)", strokeWidth: 2.4 }}
          />
        </svg>

        {/* Walkable Overland Checkpoints */}
        {spots.map((spot) => {
          const done = progress.completedSpots.includes(spot.id);
          const isActive = activeSpot.id === spot.id;
          return (
            <button
              key={spot.id}
              type="button"
              data-spot-id={spot.id}
              aria-pressed={isActive}
              onClick={() => handleSelectSpot(spot.id)}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              aria-label={`${spot.name} (${spot.terrainLabel}) 답사`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer transition hover:scale-105 ${
                isActive ? "z-20" : "z-10"
              }`}
            >
              <span
                className={`portal-slg-tile ${
                  isActive
                    ? "portal-slg-tile-active"
                    : done
                      ? "portal-slg-tile-open"
                      : ""
                }`}
              >
                <span
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-[11px] font-mono font-extrabold shadow-lg ${
                    done
                      ? "border-[#7ee3ca] bg-[#153932]/95 text-[#7ee3ca]"
                      : isActive
                        ? "border-[#f0c97a] bg-[#2a1d0f]/95 text-[#fff1c6]"
                        : "border-[#d4a657]/75 bg-[#18120d]/92 text-[#f0c97a]"
                  }`}
                >
                  {done ? "✓" : `0${spot.order}`}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#d4a657]/50 bg-[#140f0b]/92 px-2.5 py-0.5 shadow-lg whitespace-nowrap">
                <span className="text-[11.5px] font-bold text-[#f5efe3]">{spot.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[9.5px] font-extrabold ${
                    done
                      ? "bg-[#48a894]/30 text-[#7ee3ca]"
                      : isActive
                        ? "bg-[#e29d47]/30 text-[#ffe3a8]"
                        : "bg-[#d4a657]/18 text-[#d4a657]"
                  }`}
                >
                  {done ? "답사 완료" : isActive ? "탐사 중" : "도보 이동"}
                </span>
              </span>
            </button>
          );
        })}
      </section>

      {/* Zone 2: Top Commander & Novice Readiness HUD Bar */}
      <header className="absolute top-0 left-0 right-0 z-30 flex flex-wrap items-center justify-between gap-2.5 border-b border-[#d4a657]/40 bg-gradient-to-b from-[#110c08]/95 to-[#18120d]/86 px-3.5 py-2 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/"
            title="컴파즈 세계 지도로 돌아가기"
            className="inline-flex items-center gap-2 rounded-full border border-[#d4a657]/45 bg-[#221a13]/90 py-0.5 pl-0.5 pr-3 transition hover:border-[#f0c97a]"
          >
            <CompassLogo className="w-8 h-8" />
            <span className="flex flex-col leading-tight">
              <span className="font-display text-[13px] font-bold text-[#f0c97a]">컴파즈 (CompaZ)</span>
              <span className="text-[10px] text-[#7ee3ca]">지구 탐사 · 공통 기초 (Earth)</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-2 border-l border-[#d4a657]/25 pl-2.5">
            <Footprints className="h-4 w-4 text-[#f0c97a]" />
            <div className="flex flex-col leading-tight">
              <strong className="text-xs text-[#f5efe3]">{displayName} 탐험가</strong>
              <span className="font-mono text-[10px] text-[#b8a58b]">
                지구 탐사 {completedCount}/{totalSpotCount} 완료
              </span>
            </div>
          </div>
        </div>

        {/* Readiness Meters */}
        <div className="hidden lg:flex items-center gap-1.5" aria-label="초보 탐험가 준비도 지표">
          {[
            { label: "기초 감각", done: isPlazaDone, color: "#d4a657" },
            { label: "터미널", done: isBeaconDone, color: "#48a894" },
            { label: "설계·분석", done: isWorkshopDone, color: "#e29d47" },
            { label: "파이썬", done: isPythoniaDone, color: "#c9a24b" },
            { label: "SQL 서고", done: isTabulaDone, color: "#7ee3ca" },
            { label: "원정 준비", done: isPierDone, color: "#6db8d4" },
          ].map((m) => (
            <div
              key={m.label}
              className="min-w-[74px] rounded-lg border border-[#d4a657]/25 bg-[#0e0a07]/70 px-2 py-1"
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span className="text-[#b8a58b] font-semibold">{m.label}</span>
                <span className="font-mono font-bold text-[#f5efe3]">
                  {m.done ? "100%" : "0%"}
                </span>
              </div>
              <div className="mt-1 h-1 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: m.done ? "100%" : "12%", backgroundColor: m.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => openVoyageModal(false)}
            title="리카호를 타고 워프게이트를 지나 6대 길드 행성으로 출항"
            className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#a87630] to-[#7a511c] px-2.5 py-1.5 text-[11px] font-bold text-[#fffaf0] shadow transition hover:brightness-110 cursor-pointer"
          >
            <Ship className="h-3.5 w-3.5" />
            <span>리카호 출항 · 별바다 항해</span>
          </button>
          <Link
            href="/shelter?from=nearfield&return=%2Fexpedition%2Fnearfield"
            title="탐험 중 막혔을 때 쉘터를 소환해 힌트 확인"
            className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a]/65 bg-[#332312]/90 px-2.5 py-1.5 text-[11px] font-bold text-[#fff1cb] transition hover:border-[#f0c97a] hover:bg-[#473119]"
          >
            <LampDesk className="h-3.5 w-3.5 text-[#f0c97a]" />
            <span className="hidden sm:inline">쉘터 소환 (힌트)</span>
          </Link>
          <button
            type="button"
            onClick={() => setDialogueOpen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/35 bg-[#1e1712]/85 px-2.5 py-1.5 text-[11px] font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] cursor-pointer"
          >
            <span>{dialogueOpen ? "지도 크게 보기" : "미션 창 열기"}</span>
          </button>
          <button
            type="button"
            onClick={handleResetNearfield}
            title="지구 탐사 초기화"
            className="inline-flex items-center gap-1 rounded-lg border border-[#d4a657]/30 bg-[#1e1712]/85 px-2 py-1.5 text-[11px] text-[#b8a58b] hover:border-[#f0c97a] hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-lg border border-[#48a894]/55 bg-[#16342e]/90 px-2.5 py-1.5 text-[11px] font-bold text-[#7ee3ca] hover:border-[#7ee3ca]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>세계 지도</span>
          </Link>
        </div>
      </header>

      {/* Zone 3: Right Tactical Panel */}
      <aside
        className="hidden md:block absolute top-[62px] right-3.5 z-[25] w-[264px] overflow-hidden rounded-xl border border-[#d4a657]/40 bg-[#16110d]/92 shadow-2xl backdrop-blur-md"
        aria-label="지구 탐사 거점 · 극지 기지 · 획득 장비"
      >
        <div className="grid grid-cols-3 border-b border-[#d4a657]/35 bg-[#0e0a07]/60">
          <button
            type="button"
            onClick={() => setRightTab("spots")}
            className={`py-2 text-[11px] font-bold transition cursor-pointer ${
              rightTab === "spots"
                ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                : "text-[#b8a58b] hover:text-[#f5efe3]"
            }`}
          >
            거점 ({completedCount}/{totalSpotCount})
          </button>
          <button
            type="button"
            onClick={() => setRightTab("polar")}
            className={`py-2 text-[11px] font-bold transition cursor-pointer ${
              rightTab === "polar"
                ? "bg-[#48a894]/20 text-[#7ee3ca] shadow-[inset_0_-2px_0_#7ee3ca]"
                : "text-[#b8a58b] hover:text-[#f5efe3]"
            }`}
          >
            극지 2기지
          </button>
          <button
            type="button"
            onClick={() => setRightTab("gear")}
            className={`py-2 text-[11px] font-bold transition cursor-pointer ${
              rightTab === "gear"
                ? "bg-[#d4a657]/18 text-[#f0c97a] shadow-[inset_0_-2px_0_#f0c97a]"
                : "text-[#b8a58b] hover:text-[#f5efe3]"
            }`}
          >
            장비 ({completedCount})
          </button>
        </div>

        <div className="portal-slg-scroll max-h-[290px] overflow-y-auto p-2 flex flex-col gap-1.5">
          {rightTab === "spots"
            ? spots.map((spot) => {
                const done = progress.completedSpots.includes(spot.id);
                const active = activeSpot.id === spot.id;
                return (
                  <button
                    key={spot.id}
                    type="button"
                    data-panel-spot-id={spot.id}
                    aria-pressed={active}
                    onClick={() => handleSelectSpot(spot.id)}
                    className={`w-full flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                      active
                        ? "border-[#f0c97a] bg-[#d4a657]/18"
                        : "border-[#d4a657]/20 bg-white/[0.03] hover:border-[#d4a657]/55"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-bold text-[#f5efe3]">
                        {spot.shortLabel}
                      </span>
                      <span className="block truncate text-[10px] text-[#b8a58b]">
                        {spot.terrainLabel}
                      </span>
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        done
                          ? "bg-[#48a894]/28 text-[#7ee3ca]"
                          : active
                            ? "bg-[#e29d47]/28 text-[#ffe3a8]"
                            : "bg-[#d4a657]/18 text-[#f0c97a]"
                      }`}
                    >
                      {done ? "완료" : active ? "탐사 중" : "이동"}
                    </span>
                  </button>
                );
              })
            : rightTab === "polar"
              ? EARTH_POLAR_BASES.map((base) => {
                  const content = (
                    <>
                      <div className="flex items-center justify-between gap-1">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#f5efe3]">
                          <Snowflake className="h-3 w-3 text-[#7ee3ca]" />
                          <span>{base.name}</span>
                        </span>
                        <span className="rounded bg-[#48a894]/25 px-1.5 py-0.5 text-[9.5px] font-bold text-[#7ee3ca]">
                          {base.subject}
                        </span>
                      </div>
                      <div className="mt-1 text-[10px] text-[#f0c97a]">
                        {base.poleLabel} · 안내: {base.guides}
                      </div>
                      <p className="mt-1 text-[10.5px] leading-snug text-[#cbbba4]">
                        {base.summary}
                      </p>
                    </>
                  );
                  return base.external ? (
                    <a
                      key={base.id}
                      href={base.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block rounded-lg border border-[#48a894]/35 bg-[#122629]/60 p-2.5 text-left transition hover:border-[#7ee3ca]"
                    >
                      {content}
                    </a>
                  ) : (
                    <Link
                      key={base.id}
                      href={base.href}
                      className="block rounded-lg border border-[#48a894]/35 bg-[#122629]/60 p-2.5 text-left transition hover:border-[#7ee3ca]"
                    >
                      {content}
                    </Link>
                  );
                })
              : spots.map((spot) => {
                  const earned = progress.completedSpots.includes(spot.id);
                  return (
                    <div
                      key={`gear-${spot.id}`}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                        earned
                          ? "border-[#48a894]/45 bg-[#245b50]/25 text-[#f5efe3]"
                          : "border-[#d4a657]/18 bg-white/[0.02] text-[#b8a58b] opacity-65"
                      }`}
                    >
                      <span className="font-bold">{spot.rewardBadge}</span>
                      <span className="text-[10px] font-mono">
                        {earned ? "획득 ✓" : "미획득"}
                      </span>
                    </div>
                  );
                })}
        </div>
      </aside>

      {/* Zone 4: Bottom-Left Orion Cutout + Interactive Overland Practice Box */}
      <section
        className={`absolute left-0 right-0 bottom-[70px] z-20 flex justify-center px-3 sm:px-5 pointer-events-none transition duration-200 ${
          dialogueOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
        }`}
        aria-label="지구 탐사 미션 브리핑"
      >
        <div className="relative w-full max-w-[1040px] flex items-end pointer-events-none">
          <div
            className="relative z-20 hidden sm:flex w-[228px] lg:w-[260px] h-[306px] lg:h-[346px] -mr-10 -mb-3 shrink-0 items-end justify-center pointer-events-none"
            aria-hidden="true"
          >
            <img
              src="/images/guide-orion.png"
              alt="오리온 쉘터 수석 안내관"
              className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_24px_rgba(0,0,0,0.68)]"
              style={{
                WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
              }}
            />
          </div>

          <div
            ref={briefingRef}
            data-active-spot={activeSpot.id}
            className={`relative z-10 flex-1 min-w-0 max-h-[calc(100dvh-146px)] overflow-y-auto portal-slg-scroll rounded-xl border border-[#d4a657]/45 bg-gradient-to-r from-[#110c09]/95 via-[#18120d]/93 to-[#140f0b]/88 p-4 sm:py-4 sm:pr-5 sm:pl-14 shadow-[0_18px_44px_rgba(0,0,0,0.65)] backdrop-blur-md flex flex-col gap-2.5 ${
              dialogueOpen ? "pointer-events-auto" : "pointer-events-none"
            }`}
          >
            {/* Speaker & Location Header */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded px-2.5 py-0.5 border-l-3 border-[#f0c97a] bg-[#9a6b2f]/30 font-display text-sm sm:text-base font-bold text-[#f0c97a]">
                  오리온
                </span>
                <span className="text-[11.5px] text-[#b8a58b]">쉘터 수석 안내관</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded border border-[#d4a657]/25 bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#e6dac3]">
                  <MapPin className="h-3 w-3 text-[#7ee3ca]" />
                  <span>{activeSpot.name} · {activeSpot.terrainLabel}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setDialogueOpen(false)}
                  aria-label="브리핑 접기"
                  className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#d4a657]/30 bg-white/[0.04] text-xs text-[#b8a58b] hover:border-[#f0c97a] hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {resolved.noticeBanner && (
              <div className="rounded-lg border border-[#f0c97a]/45 bg-[#332312]/70 px-3 py-1.5 text-[11.5px] font-semibold text-[#ffe8b3]">
                공지: {resolved.noticeBanner}
              </div>
            )}

            <div>
              <h1 className="font-display text-base sm:text-lg font-bold text-[#fdf7ea]">
                {activeSpot.headline}
              </h1>
              <p className="mt-0.5 text-xs sm:text-[13.5px] leading-relaxed text-[#e6dac3]">
                {activeSpot.summary}
              </p>
            </div>

            {/* Interactive Micro-Practice Body by Spot */}
            {activeSpot.id === "plaza" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#d4a657]/25 bg-black/25 p-2.5 space-y-1.5">
                  <div className="text-[11.5px] font-bold text-[#f0c97a]">
                    Q1. 두 컴퓨터가 네트워크로 연결됐는지 확인하는 대표 명령은?
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "ping", label: "ping (패킷 응답 확인)", ok: true },
                      { id: "paint", label: "paint (그림판 열기)", ok: false },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPlazaQ1(opt.id);
                          if (opt.ok && plazaQ2 === "eda" && !isPlazaDone) {
                            markSpotCompleted("plaza");
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                          plazaQ1 === opt.id
                            ? opt.ok
                              ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                              : "border-[#d96b59] bg-[#5c1e16]/45 text-[#ffb4a8]"
                            : "border-[#d4a657]/28 bg-white/[0.04] text-[#e6dac3] hover:border-[#f0c97a]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-[#d4a657]/25 bg-black/25 p-2.5 space-y-1.5">
                  <div className="text-[11.5px] font-bold text-[#f0c97a]">
                    Q2. 데이터 분석에서 모델링 전 분포·결측치를 살피는 단계는?
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "eda", label: "EDA (탐색적 데이터 분석)", ok: true },
                      { id: "reboot", label: "강제 재부팅", ok: false },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setPlazaQ2(opt.id);
                          if (opt.ok && plazaQ1 === "ping" && !isPlazaDone) {
                            markSpotCompleted("plaza");
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                          plazaQ2 === opt.id
                            ? opt.ok
                              ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                              : "border-[#d96b59] bg-[#5c1e16]/45 text-[#ffb4a8]"
                            : "border-[#d4a657]/28 bg-white/[0.04] text-[#e6dac3] hover:border-[#f0c97a]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeSpot.id === "beacon-hill" && (
              <div className="rounded-lg border border-[#48a894]/40 bg-[#0b1315]/92 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-mono text-[#7ee3ca]">
                    <Terminal className="h-3.5 w-3.5" />
                    <span>미니 등대 터미널</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRunTerminal("ping 192.168.1.1")}
                      className={`rounded border px-2 py-0.5 font-mono text-[10.5px] cursor-pointer ${
                        ranPing
                          ? "border-[#7ee3ca] bg-[#245b50]/40 text-[#7ee3ca]"
                          : "border-[#d4a657]/40 bg-white/[0.05] text-[#f0c97a] hover:border-[#f0c97a]"
                      }`}
                    >
                      {ranPing ? "✓ " : ""}ping 192.168.1.1
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunTerminal("ls")}
                      className={`rounded border px-2 py-0.5 font-mono text-[10.5px] cursor-pointer ${
                        ranLs
                          ? "border-[#7ee3ca] bg-[#245b50]/40 text-[#7ee3ca]"
                          : "border-[#d4a657]/40 bg-white/[0.05] text-[#f0c97a] hover:border-[#f0c97a]"
                      }`}
                    >
                      {ranLs ? "✓ " : ""}ls
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunTerminal("cat note.txt")}
                      className="rounded border border-[#d4a657]/30 bg-white/[0.04] px-2 py-0.5 font-mono text-[10.5px] text-[#e6dac3] hover:border-[#f0c97a] cursor-pointer"
                    >
                      cat note.txt
                    </button>
                  </div>
                </div>

                <div className="portal-slg-scroll max-h-[82px] overflow-y-auto rounded bg-black/55 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-[#c9e8df]">
                  {termLog.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>

                <form
                  onSubmit={(ev) => {
                    ev.preventDefault();
                    handleRunTerminal(termInput);
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={termInput}
                    onChange={(ev) => setTermInput(ev.target.value)}
                    placeholder="직접 입력해 보세요: ping 192.168.1.1 또는 ls"
                    className="flex-1 rounded-lg border border-[#d4a657]/35 bg-black/45 px-2.5 py-1 font-mono text-xs text-[#f5efe3] focus:outline-none focus:border-[#7ee3ca]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg border border-[#7ee3ca]/60 bg-[#245b50]/65 px-3 py-1 text-xs font-bold text-[#fffaf0] hover:brightness-110 cursor-pointer"
                  >
                    실행
                  </button>
                </form>
              </div>
            )}

            {activeSpot.id === "workshop" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="rounded-lg border border-[#d4a657]/25 bg-black/25 p-2.5 space-y-1.5">
                  <div className="text-[11.5px] font-bold text-[#f0c97a]">
                    [SW 공학] “빠르게 만들어 주세요” 요청을 받으면 먼저 할 일은?
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: "srs", label: "응답시간 0.5초 등 수치 기준(SRS) 합의", ok: true },
                      { id: "code", label: "묻지 않고 바로 코딩 시작", ok: false },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSwPicked(opt.id);
                          if (opt.ok && dataPicked === "98" && !isWorkshopDone) {
                            markSpotCompleted("workshop");
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ${
                          swPicked === opt.id
                            ? opt.ok
                              ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                              : "border-[#d96b59] bg-[#5c1e16]/45 text-[#ffb4a8]"
                            : "border-[#d4a657]/28 bg-white/[0.04] text-[#e6dac3] hover:border-[#f0c97a]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-lg border border-[#d4a657]/25 bg-black/25 p-2.5 space-y-1.5">
                  <div className="text-[11.5px] font-bold text-[#f0c97a]">
                    [데이터 분석] 기온 기록 [12, 14, 13, 98, 15] 중 이상치는?
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {["12", "14", "98", "15"].map((val) => {
                      const ok = val === "98";
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => {
                            setDataPicked(val);
                            if (ok && swPicked === "srs" && !isWorkshopDone) {
                              markSpotCompleted("workshop");
                            }
                          }}
                          className={`rounded-lg border px-3 py-1 font-mono text-xs font-bold transition cursor-pointer ${
                            dataPicked === val
                              ? ok
                                ? "border-[#7ee3ca] bg-[#245b50]/45 text-[#7ee3ca]"
                                : "border-[#d96b59] bg-[#5c1e16]/45 text-[#ffb4a8]"
                              : "border-[#d4a657]/28 bg-white/[0.04] text-[#e6dac3] hover:border-[#f0c97a]"
                          }`}
                        >
                          {val}°C
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeSpot.id === "pythonia" && (
              <div className="space-y-2.5">
                <PythoniaWorkbench
                  missions={pythonMissions}
                  completedMissions={progress.completedPythonMissions ?? []}
                  onMissionPassed={markPythonMissionPassed}
                />
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#d4a657]/40 bg-[#1a130d]/90 px-3.5 py-2.5">
                  <div>
                    <div className="text-xs font-bold text-[#f0c97a]">
                      피토니아 공방 · 6거점 심화 전략 아카데미
                    </div>
                    <div className="text-[11px] text-[#cbbba4]">
                      인덴타 장인과 함께 Python 기초·컬렉션·함수·예외·OOP·실전 프로젝트 6종 도감까지 이어서 학습하세요.
                    </div>
                  </div>
                  <a
                    href="/python"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#7ee3ca]/55 bg-[#245b50]/75 px-3 py-1.5 text-xs font-bold text-[#e6fff9] transition hover:border-[#f0c97a] hover:bg-[#2d6f62]"
                  >
                    심화 피토니아 공방 (/python) 입장 →
                  </a>
                </div>
              </div>
            )}

            {activeSpot.id === "tabula" && (
              <TabulaWorkbench
                completedMissions={progress.completedSqlMissions ?? []}
                onMissionPassed={markSqlMissionPassed}
              />
            )}

            {activeSpot.id === "dawn-pier" && (
              <div className="space-y-2">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  {(
                    [
                      { key: "network", title: "네트워크 연결", desc: "라우터·패킷 실습" },
                      { key: "linux", title: "리눅스 터미널", desc: "쉘 명령·서버 운영" },
                      { key: "sweng", title: "SW 설계·전략", desc: "요구사항·UML·패턴" },
                      { key: "data", title: "데이터 분석", desc: "EDA·통계·대시보드" },
                    ] as const
                  ).map((item) => {
                    const picked = progress.recommendedTrack === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => markSpotCompleted("dawn-pier", item.key)}
                        className={`rounded-lg border p-2 text-left transition cursor-pointer ${
                          picked
                            ? "border-[#7ee3ca] bg-[#245b50]/45"
                            : "border-[#d4a657]/30 bg-white/[0.04] hover:border-[#f0c97a]"
                        }`}
                      >
                        <div className="text-xs font-bold text-[#f5efe3]">{item.title}</div>
                        <div className="text-[10.5px] text-[#b8a58b]">{item.desc}</div>
                      </button>
                    );
                  })}
                </div>
                {recommendation && (
                  <div className="rounded-lg border border-[#7ee3ca]/45 bg-[#153932]/50 px-3 py-2 text-xs text-[#dffaf3] flex flex-wrap items-center justify-between gap-2">
                    <span className="flex-1 min-w-[200px]">
                      <strong>추천 첫 대륙 · {recommendation.continentName}</strong> —{" "}
                      {recommendation.reason}
                    </span>
                    <a
                      href={recommendation.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#7ee3ca] bg-[#286d5f] px-3 py-1 font-bold text-white hover:brightness-110 shrink-0"
                    >
                      <span>{recommendation.actionLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                )}

                {/* Rekcah Warp Gate Launch + Earth 2 Polar Common-Basics Bases */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#f0c97a]/45 bg-gradient-to-r from-[#24190e]/90 to-[#11232b]/85 px-3 py-2">
                  <div className="min-w-[210px] flex-1">
                    <div className="text-xs font-bold text-[#f0c97a]">
                      리카호 출항 부두 · 핑구 & 풀리와 별바다 워프게이트로
                    </div>
                    <div className="text-[10.5px] text-[#d9ccb4]">
                      지구 공통 기초 2대 극지 거점:{" "}
                      <Link href="/git" className="underline text-[#7ee3ca] hover:text-[#fff4d4]">
                        북극 Git 보관소 (/git)
                      </Link>
                      {" · "}
                      <a
                        href="https://ping9.compazplay.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline text-[#7ee3ca] hover:text-[#fff4d4]"
                      >
                        남극 Ping9 기지
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openVoyageModal(false)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-3 py-1.5 text-xs font-bold text-[#fffaf0] shadow transition hover:brightness-110 cursor-pointer shrink-0"
                  >
                    <Ship className="h-3.5 w-3.5" />
                    <span>리카호 출항 · 별바다 항해</span>
                  </button>
                </div>
              </div>
            )}

            {/* Briefing Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#d4a657]/20">
              <div className="text-[11px] text-[#b8a58b]">
                {progress.completedSpots.includes(activeSpot.id) ? (
                  <span className="inline-flex items-center gap-1 text-[#7ee3ca] font-semibold">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>이 거점 답사를 마쳤습니다! [{activeSpot.rewardBadge}] 획득 완료</span>
                  </span>
                ) : (
                  <span>위 연습을 완료하면 [{activeSpot.rewardBadge}]을(를) 얻고 다음 거점으로 이어집니다.</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {allCleared && (
                  <button
                    type="button"
                    onClick={() => setCertModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a] bg-[#8b5e24]/50 px-3 py-1 text-xs font-bold text-[#fff1c6] hover:brightness-110 cursor-pointer"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>초보 탐험가 증명서</span>
                  </button>
                )}
                {spots.findIndex((s) => s.id === activeSpot.id) < totalSpotCount - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const currentIdx = spots.findIndex((s) => s.id === activeSpot.id);
                      const next = currentIdx >= 0 ? spots[currentIdx + 1] : undefined;
                      if (next) handleSelectSpot(next.id);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d] px-3.5 py-1 text-xs font-bold text-[#fffaf0] hover:brightness-110 cursor-pointer"
                  >
                    <span>다음 도보 거점으로 이동 →</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => openVoyageModal(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-3.5 py-1 text-xs font-bold text-[#fffaf0] hover:brightness-110 cursor-pointer"
                  >
                    <Ship className="h-3.5 w-3.5" />
                    <span>리카호 출항 · 별바다 항해</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Zone 5: Bottom Action Dock */}
      <nav
        className="absolute left-0 right-0 bottom-0 z-30 flex items-end justify-center px-3 pb-2.5 pointer-events-none"
        aria-label="지구 탐사 메뉴"
      >
        <div className="flex items-center gap-2 pointer-events-auto">
          <Link
            href="/"
            title="쉘터 (세계 지도)로 돌아가기"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#c99244] via-[#7c501d] to-[#3c240c] text-[#fff9eb] font-display text-xs sm:text-[13px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 shrink-0"
          >
            <Compass className="h-4 w-4 mb-0.5" />
            <span>쉘터</span>
          </Link>

          <div className="flex items-center gap-1 rounded-xl border border-[#d4a657]/40 bg-[#120d0a]/94 p-1.5 shadow-[0_10px_28px_rgba(0,0,0,0.65)] backdrop-blur-md">
            {spots.map((spot) => {
              const active = activeSpot.id === spot.id;
              const done = progress.completedSpots.includes(spot.id);
              return (
                <button
                  key={`dock-${spot.id}`}
                  type="button"
                  data-dock-spot-id={spot.id}
                  aria-pressed={active}
                  onClick={() => handleSelectSpot(spot.id)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 sm:px-3 py-2 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? "border-[#f0c97a] bg-[#d4a657]/24 text-[#fff4d4]"
                      : "border-[#d4a657]/20 bg-white/[0.05] text-[#e6dac3] hover:border-[#f0c97a]"
                  }`}
                >
                  <span>{spot.name.split(" ")[0]}</span>
                  {done && <span className="text-[#7ee3ca]">✓</span>}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => openVoyageModal(false)}
            title="리카호를 타고 워프게이트를 지나 길드 행성으로 출항"
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#b8843b] via-[#7c501d] to-[#3c240c] text-[#fff9eb] font-display text-[11px] sm:text-xs font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 cursor-pointer shrink-0"
          >
            <Ship className="h-4 w-4 mb-0.5" />
            <span>리카호</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (allCleared) setCertModalOpen(true);
              else handleSelectSpot(nextSpot.id);
            }}
            title={allCleared ? "초보 탐험가 증명서 보기" : `다음 미답사 거점: ${nextSpot.name}`}
            className="flex h-14 w-14 sm:h-[60px] sm:w-[60px] flex-col items-center justify-center rounded-full border-2 border-[#7ee3ca] bg-gradient-to-b from-[#429d8b] via-[#1e574c] to-[#10322b] text-[#fff9eb] font-display text-xs sm:text-[13px] font-bold shadow-[0_8px_24px_rgba(0,0,0,0.65)] transition hover:-translate-y-0.5 cursor-pointer shrink-0"
          >
            <Sparkles className="h-4 w-4 mb-0.5" />
            <span>{allCleared ? "증명" : "답사"}</span>
          </button>
        </div>
      </nav>

      {/* Zone 6: Toast Banner */}
      {toastMsg && (
        <div className="fixed top-[66px] left-1/2 -translate-x-1/2 z-50 rounded-full border border-[#7ee3ca]/70 bg-[#13352f]/95 px-4 py-1.5 text-xs font-bold text-[#e5fff8] shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Novice Explorer Certificate Modal */}
      {certModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0705]/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCertModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#d4a657] bg-[#1a130d] p-6 text-center text-[#f5efe3] shadow-2xl space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#f0c97a] bg-[#2a1d11]">
              <Award className="h-7 w-7 text-[#f0c97a]" />
            </div>
            <div>
              <div className="font-mono text-[11px] tracking-widest text-[#7ee3ca]">
                WORLD OF COMPAZ · EARTH EXPEDITION
              </div>
              <h2 className="font-display text-2xl font-bold text-[#f0c97a] mt-1">
                초보 탐험가 증명서
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#e6dac3]">
                <strong>{displayName}</strong> 탐험가는 지구 탐사(공통 기초) {totalSpotCount}개
                거점({NEARFIELD_SPOTS.map((s) => s.name).join(" · ")})을 모두
                완주하여 <strong>여행자</strong>로 승급되었으며, 핑구·풀리와 함께 리카호를 타고
                6대 길드 행성으로 출항할 자격을 증명합니다.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {NEARFIELD_SPOTS.map((s) => (
                <span
                  key={s.id}
                  className="rounded-full border border-[#48a894]/45 bg-[#153932]/65 px-2.5 py-0.5 text-[11px] font-semibold text-[#7ee3ca]"
                >
                  ✓ {s.rewardBadge}
                </span>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCertModalOpen(false);
                  openVoyageModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24] px-4 py-2 text-xs font-bold text-[#fffaf0] hover:brightness-110 cursor-pointer"
              >
                <Ship className="h-3.5 w-3.5" />
                <span>리카호 첫 출항 · 별바다 항해</span>
              </button>
              {recommendation && (
                <a
                  href={recommendation.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-[#7ee3ca] bg-[#245b50] px-4 py-2 text-xs font-bold text-white hover:brightness-110"
                >
                  <span>{recommendation.actionLabel}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <Link
                href="/"
                className="inline-flex items-center gap-1 rounded-xl border border-[#d4a657]/55 bg-[#2a1d11] px-4 py-2 text-xs font-bold text-[#f0c97a]"
              >
                컴파즈 세계 지도로 이동
              </Link>
              <button
                type="button"
                onClick={() => setCertModalOpen(false)}
                className="rounded-xl border border-[#d4a657]/30 px-3 py-2 text-xs text-[#b8a58b] cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Rekcah Star Sea Voyage Modal */}
      <RekcahVoyageModal
        open={voyageModalOpen}
        onClose={() => setVoyageModalOpen(false)}
        initialPlanetKey={recommendedPlanetKey}
        forceFullIntro={voyageForceFull}
      />
    </main>
  );
}

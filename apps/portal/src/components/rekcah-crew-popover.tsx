"use client";

import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Compass,
  Lock,
  Sailboat,
  X,
} from "lucide-react";
import { PLANET_MASCOTS, type PlanetMascot } from "@/lib/planets-config";
import type { RekcahCrewSummary } from "@/lib/voyage";

export interface RekcahCrewPopoverProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly crew: RekcahCrewSummary;
  readonly onLaunchVoyage?: () => void;
  readonly triggerRef?: RefObject<HTMLElement | null>;
}

const MASCOT_BY_ID: ReadonlyMap<string, PlanetMascot> = new Map(
  PLANET_MASCOTS.map((mascot) => [mascot.id, mascot]),
);

/**
 * 리카호 8파트너 승선 명부 팝오버 (SSOT: 12-voyage.md · SPEC-003)
 * - 지구 2파트너(핑구·풀리) + 6대 길드 행성 마스코트(쉘비·헥시·스타일리·스태키·쿼리·라마)
 * - ESC 키 / 외부 클릭으로 닫힘, role="dialog" 접근성 지원
 */
export function RekcahCrewPopover({
  open,
  onClose,
  crew,
  onLaunchVoyage,
  triggerRef,
}: RekcahCrewPopoverProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        triggerRef?.current?.focus();
      }
    }

    function handlePointerDown(event: MouseEvent | PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (dialogRef.current?.contains(target)) return;
      if (triggerRef?.current?.contains(target)) return;
      onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="false"
      aria-label="리카호 8파트너 승선 명부"
      className="absolute right-0 top-full z-40 mt-2 w-[min(92vw,580px)] overflow-hidden rounded-2xl border-2 border-[#c9a252]/75 bg-[#0d1b24] text-[#f4ebd9] shadow-[0_24px_56px_rgba(0,0,0,0.78)] ring-1 ring-[#f4ebd9]/15"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#c9a252]/40 bg-gradient-to-r from-[#142a38] via-[#0e1e28] to-[#1a140d] px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-[#f4ebd9]">
              <Sailboat className="h-4 w-4 text-[#7ee3ca]" />
              리카호 8파트너 승선 명부
            </span>
            <span className="inline-flex items-center rounded-full border border-[#c9a252]/65 bg-[#20180e] px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums text-[#f0c97a]">
              {crew.boardedCount} / {crew.totalCount} 승선
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#cbb99b]">
            지구 탐사 완주 시 핑구·풀리가 승선하며, 각 길드 장인(Artisan) 인증을
            달성하면 해당 행성의 파트너가 리카호 갑판에 합류합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onClose();
            triggerRef?.current?.focus();
          }}
          aria-label="선원 명부 닫기"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#c9a252]/45 bg-[#122633] text-[#ede2cc] transition hover:border-[#f0c97a] hover:text-[#f4ebd9] cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 8-Partner Roster Grid */}
      <div className="max-h-[62vh] overflow-y-auto p-3 sm:p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {crew.roster.map((member) => {
            const mascot = MASCOT_BY_ID.get(member.id);
            const unlockCondition =
              mascot?.unlockCondition ??
              (member.unlockSource === "earth"
                ? "지구 탐사 완주 (초보 탐험가 증명서)"
                : "해당 길드 장인(Artisan) 인증");
            const locationLabel = mascot?.location ?? member.planetName;
            const isEarthPartner = member.unlockSource === "earth";

            return (
              <div
                key={member.id}
                className={`flex flex-col justify-between gap-2 rounded-xl border p-2.5 transition ${
                  member.boarded
                    ? "border-[#c9a252]/70 bg-gradient-to-b from-[#162d36]/95 to-[#102029]/95"
                    : "border-[#c9a252]/28 bg-[#0f1f29]/85"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="relative shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={member.image}
                      alt={`${member.name} (${member.species})`}
                      className={`h-11 w-11 rounded-full border-2 bg-[#122029] object-contain p-0.5 ${
                        member.boarded
                          ? "border-[#f0c97a] shadow-[0_0_0_2px_rgba(240,201,122,0.2)]"
                          : "border-[#7d6c53]/60 grayscale opacity-65"
                      }`}
                    />
                    {member.boarded ? (
                      <span
                        title="승선 완료"
                        className="absolute -bottom-0.5 -right-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#7ee3ca] bg-[#164239] text-[#7ee3ca]"
                      >
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      </span>
                    ) : (
                      <span
                        title="승선 대기"
                        className="absolute -bottom-0.5 -right-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#8d795a] bg-[#1e1810] text-[#cbb99b]"
                      >
                        <Lock className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="truncate text-xs font-bold text-[#f4ebd9]">
                        {member.name}{" "}
                        <span className="font-normal text-[10.5px] text-[#cbb99b]">
                          · {member.species}
                        </span>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-bold ${
                          member.boarded
                            ? "border-[#48a894]/70 bg-[#143730] text-[#8ef0d8]"
                            : "border-[#c9a252]/40 bg-[#1c160f] text-[#d6c29f]"
                        }`}
                      >
                        {member.boarded ? "승선 완료" : "승선 대기"}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[10.5px] text-[#a9c4cc]">
                      {locationLabel}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[#e6cf9f]">
                      <Award className="h-2.5 w-2.5 shrink-0 text-[#c9a252]" />
                      <span className="truncate">{unlockCondition}</span>
                    </p>
                  </div>
                </div>

                {/* Boarding Line or Waiting Action Links */}
                {member.boarded ? (
                  <p className="rounded-lg border border-[#c9a252]/25 bg-[#0b171f]/80 px-2.5 py-1.5 text-[11px] italic leading-snug text-[#f2e7d1]">
                    &ldquo;{member.boardingLine}&rdquo;
                  </p>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#c9a252]/20 pt-1.5">
                    <span className="truncate text-[10px] text-[#b4a48a]">
                      {mascot?.greeting ?? "승선 조건 달성 시 합류합니다."}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {isEarthPartner ? (
                        <Link
                          href="/expedition/nearfield"
                          onClick={onClose}
                          className="inline-flex items-center gap-0.5 rounded-md border border-[#48a894]/60 bg-[#132f2a] px-2 py-0.5 text-[10px] font-bold text-[#95eed8] transition hover:border-[#7ee3ca]"
                        >
                          <Compass className="h-2.5 w-2.5" />
                          <span>지구 탐사</span>
                          <ArrowUpRight className="h-2.5 w-2.5" />
                        </Link>
                      ) : (
                        <>
                          <Link
                            href="/guilds"
                            onClick={onClose}
                            className="inline-flex items-center gap-0.5 rounded-md border border-[#c9a252]/55 bg-[#1d160e] px-2 py-0.5 text-[10px] font-bold text-[#f0c97a] transition hover:border-[#f0c97a]"
                          >
                            <span>길드 시험</span>
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          </Link>
                          <Link
                            href={`/planets/${member.planetKey}`}
                            onClick={onClose}
                            className="inline-flex items-center gap-0.5 rounded-md border border-[#48a894]/55 bg-[#122d28] px-2 py-0.5 text-[10px] font-bold text-[#9beed9] transition hover:border-[#7ee3ca]"
                          >
                            <span>행성</span>
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer CTA */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c9a252]/35 bg-[#11222d] px-4 py-2.5">
        <p className="text-[11px] text-[#d8cab1]">
          {crew.isFullCrew
            ? "전원 승선 완료! 8파트너 모두와 함께 별바다를 항해합니다."
            : `${crew.waitingCrew.length}명의 파트너가 지구와 길드 행성 항구에서 합류를 기다리고 있습니다.`}
        </p>
        {onLaunchVoyage && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onLaunchVoyage();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#c9a252] bg-gradient-to-b from-[#b8873c] to-[#875e24] px-3 py-1.5 text-[11px] font-bold text-[#f4ebd9] shadow transition hover:brightness-110 cursor-pointer"
          >
            <Sailboat className="h-3.5 w-3.5" />
            <span>리카호 출항하기</span>
          </button>
        )}
      </div>
    </div>
  );
}

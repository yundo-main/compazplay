"use client";

import { useEffect, useState } from "react";
import { Compass, ChevronRight, ChevronLeft, X, Sparkles } from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";

interface PortalIntroOverlayProps {
  open: boolean;
  userEmail: string;
  openRealmCount: number;
  mode?: "prelogin" | "portal";
  onComplete: () => void;
}

interface IntroSlide {
  act: string;
  title: string;
  speaker: string | null;
  role: string | null;
  body: string;
  highlight: string;
  showPortrait: boolean;
}

export function PortalIntroOverlay({
  open,
  userEmail,
  openRealmCount,
  mode = "portal",
  onComplete,
}: PortalIntroOverlayProps) {
  const [step, setStep] = useState(0);
  const isPrelogin = mode === "prelogin";

  const rawName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;
  const greetingName = rawName && rawName !== "탐험가" ? `${rawName} 탐험가님` : "탐험가님";

  const slides: IntroSlide[] = [
    {
      act: "PROLOGUE · I",
      title: "컴파즈 성해 (CompaZ Star Sea)에 오신 것을 환영합니다",
      speaker: null,
      role: null,
      body: "여기는 중세의 나침반과 현대의 네트워크·코드·데이터 기술이 지구와 6대 길드 행성으로 이어진 별바다, 컴파즈 성해 (CompaZ Star Sea)입니다. 지구 정중앙에는 모든 항로가 뻗어 나가는 아스트롤라베 환성이 있고, 이면 차원 '성좌의 틈'에는 잠시 숨을 고르고 힌트를 얻는 쉘터가 떠 있습니다.",
      highlight: "COMPAZ STAR SEA · 아스트롤라베 환성 ↔ 성좌의 틈 쉘터",
      showPortrait: false,
    },
    {
      act: "PROLOGUE · II",
      title: `컴파즈 성해에 어서 오세요, ${greetingName}`,
      speaker: "오리온",
      role: "쉘터 수석 안내관",
      body: "저는 성해 밖 이면 차원 '성좌의 틈'의 안식처 '쉘터'를 지키는 수석 안내관 오리온입니다. 여기서 나침반을 받아 아스트롤라베 환성으로 출항하거나, 공부가 어려울 때 언제든 쉘터로 소환돼 잠시 숨을 고르고 3단계 힌트를 얻어 가실 수 있습니다.",
      highlight: `컴파즈 성해 ${openRealmCount}개 대륙 탐험 대기`,
      showPortrait: true,
    },
    isPrelogin
      ? {
          act: "PROLOGUE · III",
          title: "아스트롤라베 관문을 통과해 세계 지도를 열어 보세요",
          speaker: "오리온",
          role: "쉘터 수석 안내관",
          body: "탐험가 로그인을 마치면 컴파즈 성해의 전체 지도와 3D 지구본, 그리고 당신만의 [탐험가의 서재]가 열립니다. 지금 로그인 관문으로 입장해 첫 항해를 준비해 보세요.",
          highlight: "로그인 완료 시 컴파즈 성해 지도 개방",
          showPortrait: true,
        }
      : {
          act: "PROLOGUE · III",
          title: "컴파즈 성해의 지도를 펼치고 출항하세요",
          speaker: "오리온",
          role: "쉘터 수석 안내관",
          body: "지도를 확대·축소하거나 좌측 3D 지구본으로 지구와 6대 길드 행성을 둘러보고 원하는 대륙을 클릭해 보세요. 당신이 개척한 모든 단계와 인증서는 언제든 이곳 쉘터의 [나의 서재]에 안전하게 기록됩니다.",
          highlight: "컴파즈 성해로의 첫 항해를 시작합니다",
          showPortrait: true,
        },
  ];

  useEffect(() => {
    if (!open) return;
    setStep(0);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === "Escape") {
        onComplete();
      } else if (ev.key === "Enter" || ev.key === " " || ev.key === "ArrowRight") {
        ev.preventDefault();
        setStep((prev) => {
          if (prev >= slides.length - 1) {
            onComplete();
            return prev;
          }
          return prev + 1;
        });
      } else if (ev.key === "ArrowLeft") {
        setStep((prev) => Math.max(0, prev - 1));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onComplete, slides.length]);

  if (!open) return null;

  const current = slides[step] ?? slides[0];
  const isLast = step >= slides.length - 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#110c08] text-[#f5efe3]"
      role="dialog"
      aria-modal="true"
      aria-label="compazplay 시작 인트로"
    >
      {/* Background atmosphere (compass in pre-login so world map stays hidden before auth) */}
      <img
        src={isPrelogin ? "/images/compaz-compass.jpg" : "/images/portal-world-map.jpg"}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-35 scale-105 transition-transform duration-1000"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at center, rgba(20,14,10,0.42) 0%, rgba(12,9,6,0.92) 78%)",
        }}
      />

      {/* Top skip button */}
      <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={onComplete}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/45 bg-[#1b140e]/85 px-4 py-1.5 text-xs font-semibold text-[#e6dac3] transition hover:border-[#f0c97a] hover:text-white cursor-pointer"
        >
          <span>건너뛰기</span>
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Center Story Stage */}
      <div className="relative z-10 mx-auto w-full max-w-4xl px-5">
        {!current.showPortrait ? (
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#d4a657]/55 bg-[#17110c]/92 p-8 sm:p-11 text-center shadow-2xl backdrop-blur-md">
            <div className="mx-auto mb-5 flex justify-center">
              <div className="rounded-full p-1.5 border border-[#f0c97a]/65 bg-[#221912] shadow-lg">
                <CompassLogo className="w-16 h-16" />
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d4a657]/40 bg-[#d4a657]/12 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] text-[#f0c97a]">
              <Compass className="h-3.5 w-3.5" />
              <span>{current.act}</span>
            </div>
            <h1 className="font-display mt-4 text-2xl sm:text-4xl font-bold tracking-tight text-[#fdf7ea] leading-snug">
              {current.title}
            </h1>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#dfd2bc]">
              {current.body}
            </p>
            <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[#48a894]/45 bg-[#245b50]/30 px-3.5 py-1 text-xs font-semibold text-[#7ee3ca]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{current.highlight}</span>
            </div>
          </div>
        ) : (
          <div className="relative flex flex-col sm:flex-row items-center sm:items-end justify-center">
            <div className="relative z-20 w-52 h-64 sm:w-72 sm:h-96 sm:-mr-10 sm:-mb-3 shrink-0 pointer-events-none flex items-end justify-center">
              <img
                src="/images/guide-orion.png"
                alt="오리온 쉘터 수석 안내관"
                className="w-full h-full object-contain object-bottom drop-shadow-[0_14px_26px_rgba(0,0,0,0.7)]"
                style={{
                  WebkitMaskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                  maskImage: "linear-gradient(to bottom, #000 82%, transparent 100%)",
                }}
              />
            </div>

            <div className="relative z-10 w-full flex-1 rounded-2xl border border-[#d4a657]/55 bg-[#17110c]/94 p-6 sm:p-8 sm:pl-14 shadow-2xl backdrop-blur-md">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2.5">
                  <span className="rounded px-3 py-0.5 border-l-3 border-[#f0c97a] bg-[#9a6b2f]/30 font-display text-base font-bold text-[#f0c97a]">
                    {current.speaker}
                  </span>
                  <span className="text-xs text-[#b8a58b]">{current.role}</span>
                </div>
                <span className="font-mono text-[11px] font-bold tracking-widest text-[#d4a657]">
                  {current.act}
                </span>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fdf7ea]">
                {current.title}
              </h2>
              <p className="mt-3 text-sm sm:text-[15px] leading-relaxed text-[#e6dac3]">
                {current.body}
              </p>
              <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#48a894]/45 bg-[#245b50]/30 px-3 py-1 text-xs font-semibold text-[#7ee3ca]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{current.highlight}</span>
              </div>
            </div>
          </div>
        )}

        {/* Footer navigation controls */}
        <div className="mt-6 flex items-center justify-between gap-4 max-w-2xl mx-auto">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#d4a657]/35 bg-[#1b140e]/85 px-3.5 py-2 text-xs font-semibold text-[#dfd2bc] transition hover:border-[#f0c97a] disabled:opacity-35 cursor-pointer disabled:cursor-default"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>이전</span>
          </button>

          <div className="flex items-center gap-2">
            {slides.map((s, idx) => (
              <button
                key={s.act}
                type="button"
                aria-label={`인트로 ${idx + 1}단계`}
                onClick={() => setStep(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === step
                    ? "w-7 bg-[#f0c97a]"
                    : "w-2 bg-[#d4a657]/35 hover:bg-[#d4a657]/65"
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (isLast) {
                onComplete();
              } else {
                setStep((s) => s + 1);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-5 py-2 text-xs sm:text-sm font-bold text-[#fffaf0] shadow-lg transition hover:brightness-110 cursor-pointer ${
              isLast
                ? "border-[#7ee3ca] bg-gradient-to-b from-[#327e6f] to-[#22584d]"
                : "border-[#f0c97a] bg-gradient-to-b from-[#b8843b] to-[#8b5e24]"
            }`}
          >
            <span>{isLast ? (isPrelogin ? "로그인 관문으로 입장" : "지도실 입장하기") : "다음"}</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

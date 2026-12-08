"use client";

import {
  getBannerColorPreset,
  getCrestPreset,
  type ExpeditionCrestId,
} from "@/lib/expeditions";

interface ExpeditionCrestSvgProps {
  crest: ExpeditionCrestId;
  className?: string;
}

export function ExpeditionCrestSvg({
  crest,
  className = "h-7 w-7",
}: ExpeditionCrestSvgProps) {
  switch (crest) {
    case "compass":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="1.6" opacity="0.85" />
          <circle cx="18" cy="18" r="10.5" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 2" opacity="0.55" />
          <path d="M18 5.5L21 15L30.5 18L21 21L18 30.5L15 21L5.5 18L15 15L18 5.5Z" fill="currentColor" opacity="0.92" />
          <circle cx="18" cy="18" r="2.2" fill="#1b140e" />
        </svg>
      );
    case "astrolabe":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="7.5" r="2.3" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="18" cy="19.5" r="11" stroke="currentColor" strokeWidth="1.6" />
          <ellipse cx="18" cy="19.5" rx="11" ry="4.5" stroke="currentColor" strokeWidth="1.1" opacity="0.8" />
          <ellipse cx="18" cy="19.5" rx="4.5" ry="11" stroke="currentColor" strokeWidth="1.1" opacity="0.8" />
          <line x1="9.5" y1="26" x2="26.5" y2="13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="18" cy="19.5" r="2" fill="currentColor" />
        </svg>
      );
    case "anchor":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="18" cy="9" r="3" stroke="currentColor" strokeWidth="1.7" />
          <line x1="18" y1="12" x2="18" y2="28.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <line x1="12.5" y1="16" x2="23.5" y2="16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M8.5 22.5C9.5 27.5 13.5 30 18 30C22.5 30 26.5 27.5 27.5 22.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M7.5 24.5L8.5 21.5L11.5 23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M28.5 24.5L27.5 21.5L24.5 23" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "shield":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 5.5L28.5 9.5V17.8C28.5 24.2 24.1 28.9 18 31C11.9 28.9 7.5 24.2 7.5 17.8V9.5L18 5.5Z"
            stroke="currentColor"
            strokeWidth="1.8"
            fill="currentColor"
            fillOpacity="0.16"
          />
          <line x1="18" y1="8.5" x2="18" y2="27.5" stroke="currentColor" strokeWidth="1.3" opacity="0.85" />
          <line x1="10.5" y1="16.5" x2="25.5" y2="16.5" stroke="currentColor" strokeWidth="1.3" opacity="0.85" />
          <circle cx="18" cy="16.5" r="2.5" fill="currentColor" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 4.5L20.8 14.2L30.5 18L20.8 21.8L18 31.5L15.2 21.8L5.5 18L15.2 14.2L18 4.5Z"
            fill="currentColor"
            opacity="0.92"
          />
          <path
            d="M11 11L15.5 15.5M25 11L20.5 15.5M11 25L15.5 20.5M25 25L20.5 20.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.7"
          />
          <circle cx="18" cy="18" r="2.2" fill="#1b140e" />
        </svg>
      );
    case "quill":
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M27.5 6.5C21.5 7.5 15.8 11.5 12.2 17.8C10.5 20.8 9.6 24.1 9 28.5C13.3 27.6 16.8 26.2 19.8 24C25.2 20 28.4 13.8 27.5 6.5Z"
            stroke="currentColor"
            strokeWidth="1.7"
            fill="currentColor"
            fillOpacity="0.18"
          />
          <path d="M8.5 29.5L24.5 11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M14 27.5H27" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
        </svg>
      );
  }
}

interface ExpeditionBannerVisualProps {
  name: string;
  motto?: string;
  bannerColor: string;
  bannerCrest: ExpeditionCrestId;
  compact?: boolean;
}

/**
 * 중세 항해 SLG 톤의 원정대 깃발(Pennant / Standard) 배너 시각화 컴포넌트.
 */
export function ExpeditionBannerVisual({
  name,
  motto,
  bannerColor,
  bannerCrest,
  compact = false,
}: ExpeditionBannerVisualProps) {
  const colorPreset = getBannerColorPreset(bannerColor);
  const crestPreset = getCrestPreset(bannerCrest);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border transition ${
        compact ? "px-3.5 py-3" : "px-4 py-4"
      }`}
      style={{
        borderColor: `${colorPreset.trimHex}66`,
        background: `linear-gradient(135deg, ${colorPreset.hex}ee 0%, ${colorPreset.hex}aa 52%, #1a130d 100%)`,
      }}
    >
      {/* 미세 고지도 격자 장식 */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "radial-gradient(circle at 18% 22%, rgba(255,244,214,0.45) 0, transparent 42%)",
        }}
      />
      <div className="relative flex items-center gap-3.5">
        <div
          className={`flex shrink-0 items-center justify-center rounded-xl border bg-[#16100b]/55 shadow-inner ${
            compact ? "h-11 w-11" : "h-14 w-14"
          }`}
          style={{
            borderColor: `${colorPreset.trimHex}88`,
            color: colorPreset.trimHex,
          }}
          title={`${crestPreset.label} 문장`}
        >
          <ExpeditionCrestSvg
            crest={bannerCrest}
            className={compact ? "h-6 w-6" : "h-8 w-8"}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide"
              style={{
                borderColor: `${colorPreset.trimHex}66`,
                backgroundColor: "rgba(22, 16, 11, 0.45)",
                color: colorPreset.trimHex,
              }}
            >
              {colorPreset.label} · {crestPreset.label} 문장
            </span>
          </div>
          <h3
            className={`mt-1 font-display font-bold text-[#fff6e3] truncate ${
              compact ? "text-sm" : "text-lg"
            }`}
          >
            {name || "이름 없는 원정대"}
          </h3>
          <p className="mt-0.5 text-xs text-[#f2e4cb]/85 line-clamp-2">
            {motto?.trim() || "“비나리아 대양을 함께 건너는 공식 학습 원정대”"}
          </p>
        </div>
      </div>
    </div>
  );
}

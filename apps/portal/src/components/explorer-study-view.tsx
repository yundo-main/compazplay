"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Flame,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  Stamp,
  Sun,
  X,
} from "lucide-react";
import {
  EXPLORER_REALMS,
  STUDY_LEVELS,
  type CertificationTier,
  type ExplorerStudySummary,
  type RealmKey,
  type StudyBookRecord,
  type StudyCapstoneItem,
  type StudyCertificationItem,
} from "@/lib/explorer-world";

interface ExplorerStudyViewProps {
  summary: ExplorerStudySummary;
  userEmail: string;
  isPreviewMode: boolean;
  onEnterRealm: (realmKey: RealmKey) => void;
  onBackToWorld: () => void;
}

const ROMAN_NUMERALS = ["I", "II", "III", "IV", "V"] as const;

function WaxSealSvg({
  size = 56,
  withRibbons = false,
  uid = "seal",
}: {
  size?: number;
  withRibbons?: boolean;
  uid?: string;
}) {
  const height = withRibbons ? Math.round(size * 1.22) : size;
  return (
    <svg
      width={size}
      height={height}
      viewBox={withRibbons ? "0 0 80 98" : "0 0 80 80"}
      role="img"
      aria-label="컴파즈플레이 오프라인 공인 밀랍 봉인"
      className="shrink-0 drop-shadow-sm"
    >
      <defs>
        <radialGradient id={`${uid}-wax`} cx="34%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#d46257" />
          <stop offset="52%" stopColor="#9d2b22" />
          <stop offset="100%" stopColor="#5c140f" />
        </radialGradient>
        <linearGradient id={`${uid}-brass`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5d28e" />
          <stop offset="52%" stopColor="#c9913f" />
          <stop offset="100%" stopColor="#7f5119" />
        </linearGradient>
      </defs>

      {withRibbons && (
        <g>
          <polygon
            points="24,62 15,96 26,88 35,96 37,64"
            fill="#7c2019"
            stroke="#4d110d"
            strokeWidth="1"
          />
          <polygon
            points="56,62 65,96 54,88 45,96 43,64"
            fill="#992a22"
            stroke="#4d110d"
            strokeWidth="1"
          />
          <line x1="27" y1="68" x2="22" y2="88" stroke="#e3b66b" strokeWidth="0.9" opacity="0.7" />
          <line x1="53" y1="68" x2="58" y2="88" stroke="#e3b66b" strokeWidth="0.9" opacity="0.7" />
        </g>
      )}

      <path
        d="M 40 4 C 46 3, 52 7, 57 9 C 63 11, 68 15, 71 21 C 74 26, 77 33, 76 40 C 77 47, 74 54, 70 59 C 67 65, 62 70, 56 72 C 50 75, 45 77, 40 76 C 34 77, 28 74, 23 71 C 17 68, 12 64, 9 58 C 6 52, 4 46, 5 40 C 4 33, 7 27, 10 21 C 13 15, 18 11, 24 8 C 29 6, 34 3, 40 4 Z"
        fill={`url(#${uid}-wax)`}
        stroke="#4a100c"
        strokeWidth="1.2"
      />
      <path
        d="M 16 26 A 28 28 0 0 1 54 14"
        fill="none"
        stroke="#f4b7ad"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.35"
      />
      <circle
        cx="40"
        cy="40"
        r="27"
        fill="none"
        stroke={`url(#${uid}-brass)`}
        strokeWidth="2.5"
      />
      <circle
        cx="40"
        cy="40"
        r="22.5"
        fill="none"
        stroke="#f2ce8a"
        strokeWidth="0.9"
        strokeDasharray="2.5 2"
        opacity="0.88"
      />
      <polygon points="40,20 43.2,36.8 40,40 36.8,36.8" fill="#fdf1d2" />
      <polygon points="40,60 43.2,43.2 40,40 36.8,43.2" fill="#d19f54" />
      <polygon points="20,40 36.8,36.8 40,40 36.8,43.2" fill="#e5b86e" />
      <polygon points="60,40 43.2,36.8 40,40 43.2,43.2" fill="#fdf1d2" />
      <polygon points="28,28 37.8,36.2 40,40 36.2,37.8" fill="#e5b86e" opacity="0.72" />
      <polygon points="52,28 43.8,37.8 40,40 42.2,36.2" fill="#fdf1d2" opacity="0.72" />
      <polygon points="28,52 36.2,42.2 40,40 37.8,43.8" fill="#d19f54" opacity="0.72" />
      <polygon points="52,52 42.2,43.8 40,40 43.8,42.2" fill="#e5b86e" opacity="0.72" />
      <circle cx="40" cy="40" r="3.6" fill="#5c140f" stroke="#f7e2b5" strokeWidth="1.2" />
    </svg>
  );
}

function RelicArtwork({
  realmKey,
  unlocked,
}: {
  realmKey: RealmKey;
  unlocked: boolean;
}) {
  const opacity = unlocked ? 1 : 0.52;
  switch (realmKey) {
    case "git":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <line x1="0" y1="0" x2="0" y2="-21" stroke="#e4b362" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="0" y1="-8" x2="7" y2="-8" stroke="#e4b362" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="0" y1="-14" x2="5" y2="-14" stroke="#e4b362" strokeWidth="2" strokeLinecap="round" />
          <circle cx="0" cy="-29" r="10" fill="#e8f1f3" stroke="#76a6b5" strokeWidth="1.8" />
          <circle cx="-3" cy="-26.5" r="1.8" fill="#9a6b2f" />
          <circle cx="-3" cy="-32" r="1.8" fill="#9a6b2f" />
          <circle cx="3.8" cy="-31" r="1.8" fill="#2d6a5e" />
          <line x1="-3" y1="-26.5" x2="-3" y2="-32" stroke="#9a6b2f" strokeWidth="1.2" />
          <path d="M -3,-29 Q 1,-29 3.8,-31" fill="none" stroke="#2d6a5e" strokeWidth="1.2" />
        </g>
      );
    case "network":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <polygon points="-7,0 -4.2,-27 4.2,-27 7,0" fill="#eef5f7" stroke="#76a6b5" strokeWidth="1.1" />
          <polygon points="-6,-9 -5.1,-14.5 5.1,-14.5 6,-9" fill="#b3382e" opacity="0.92" />
          <polygon points="-5,-19.5 -4.4,-24.5 4.4,-24.5 5,-19.5" fill="#b3382e" opacity="0.92" />
          <rect
            x="-4.5"
            y="-33.5"
            width="9"
            height="6.5"
            fill={unlocked ? "#f5ce7c" : "#9c9282"}
            stroke="#76a6b5"
            strokeWidth="0.9"
          />
          <polygon points="-6,-33.5 0,-40 6,-33.5" fill="#b3382e" />
        </g>
      );
    case "linux":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <rect
            x="-12"
            y="-28"
            width="24"
            height="24"
            rx="4"
            fill="#1f2d28"
            stroke="#c9913f"
            strokeWidth="1.6"
          />
          <polyline
            points="-7,-20 -3,-16 -7,-12"
            fill="none"
            stroke="#73c2ad"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="0"
            y1="-12"
            x2="7"
            y2="-12"
            stroke="#f2cb80"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      );
    case "serva":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <path
            d="M -11,0 L -11,-28 Q 0,-37 11,-28 L 11,0 Z"
            fill="#f5ecd9"
            stroke="#a6814c"
            strokeWidth="1.3"
          />
          <line x1="-6" y1="-21.5" x2="6" y2="-21.5" stroke="#2d6a5e" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="-7" y1="-14.5" x2="7" y2="-14.5" stroke="#9a7545" strokeWidth="1.1" strokeLinecap="round" />
          <line x1="-7" y1="-8.5" x2="4" y2="-8.5" stroke="#9a7545" strokeWidth="1.1" strokeLinecap="round" />
          <circle cx="5" cy="-27.5" r="2" fill="#d9a44f" />
        </g>
      );
    case "agent":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <line x1="0" y1="0" x2="0" y2="-10" stroke="#c9913f" strokeWidth="2.2" />
          <circle cx="0" cy="-23" r="13" fill="none" stroke="#e4b362" strokeWidth="1.9" />
          <ellipse cx="0" cy="-23" rx="13" ry="4.8" fill="none" stroke="#57a998" strokeWidth="1.3" />
          <ellipse cx="0" cy="-23" rx="5.2" ry="13" fill="none" stroke="#c9913f" strokeWidth="1" />
          <circle cx="0" cy="-23" r="3" fill="#f7d893" />
        </g>
      );
    case "crypto":
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <line x1="0" y1="0" x2="0" y2="-11" stroke="#b58644" strokeWidth="2" />
          <circle cx="0" cy="-21.5" r="10.5" fill="none" stroke="#e4b362" strokeWidth="2.8" strokeDasharray="4 2.5" />
          <circle cx="0" cy="-21.5" r="5.8" fill="#2d6a5e" stroke="#f5d28e" strokeWidth="1.3" />
          <circle cx="0" cy="-21.5" r="2" fill="#fbf8f1" />
        </g>
      );
    default:
      return (
        <g opacity={opacity}>
          <rect x="-13" y="0" width="26" height="4" rx="1.5" fill="#7c522b" />
          <path d="M -8.5,0 Q 0,-7.5 8.5,0" fill="none" stroke="#c9913f" strokeWidth="1.9" />
          <circle cx="0" cy="-19.5" r="11" fill="#e9dcc2" stroke="#9e7845" strokeWidth="1.3" />
          <path d="M -9,-19.5 Q 0,-26 9,-19.5" fill="none" stroke="#2d6a5e" strokeWidth="1.2" />
          <path d="M -9,-19.5 Q 0,-13 9,-19.5" fill="none" stroke="#2d6a5e" strokeWidth="1.2" />
          <line x1="0" y1="-30" x2="0" y2="-9" stroke="#9e7845" strokeWidth="0.9" />
        </g>
      );
  }
}

function RelicMedallion({
  realmKey,
  unlocked,
  isOfficial,
  size = "md",
}: {
  realmKey: RealmKey;
  unlocked: boolean;
  isOfficial: boolean;
  size?: "sm" | "md";
}) {
  const boxCls = size === "sm" ? "w-11 h-11 rounded-xl" : "w-16 h-16 rounded-2xl";
  const svgCls = size === "sm" ? "w-9 h-9" : "w-12 h-12";
  return (
    <div
      className={`${boxCls} border flex items-center justify-center shrink-0 relative overflow-hidden`}
      style={{
        borderColor: isOfficial
          ? "var(--wax)"
          : unlocked
            ? "var(--primary)"
            : "var(--border)",
        backgroundColor: isOfficial
          ? "var(--wax-soft)"
          : unlocked
            ? "var(--brass-soft)"
            : "var(--surface-subtle)",
      }}
    >
      <svg viewBox="-22 -46 44 54" className={svgCls} aria-hidden="true">
        <RelicArtwork realmKey={realmKey} unlocked={unlocked} />
      </svg>
    </div>
  );
}

type InspectorSelection =
  | { kind: "shelf" }
  | { kind: "book"; book: StudyBookRecord }
  | { kind: "capstone"; capstone: StudyCapstoneItem }
  | null;

export function ExplorerStudyView({
  summary,
  userEmail,
  isPreviewMode,
  onEnterRealm,
  onBackToWorld,
}: ExplorerStudyViewProps) {
  const [studyTheme, setStudyTheme] = useState<"light" | "dark">("light");
  const [previewLevel, setPreviewLevel] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [certFilter, setCertFilter] = useState<"all" | CertificationTier>("all");
  const [activeCharter, setActiveCharter] = useState<StudyCertificationItem | null>(null);
  const [inspector, setInspector] = useState<InspectorSelection>(null);
  const [copiedSerial, setCopiedSerial] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const actualLvl = summary.currentLevel.level;
  const displayLvl = previewLevel ?? actualLvl;
  const displayLevelInfo = STUDY_LEVELS[displayLvl - 1];

  const filteredCerts =
    certFilter === "all"
      ? summary.certifications
      : summary.certifications.filter((c) => c.tier === certFilter);

  const primaryOffline = summary.offlineCertifications[0] ?? null;
  const showOfficialInScene = displayLvl >= 5 && Boolean(primaryOffline || previewLevel === 5);

  const visibleBooks =
    previewLevel === 1
      ? []
      : previewLevel === 2
        ? summary.books.slice(0, Math.min(3, Math.max(1, summary.books.length)))
        : summary.books;

  const displayCapstones = summary.capstones.slice(0, 4);

  function handleCopySerial(serial: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(serial).catch(() => {});
      setCopiedSerial(true);
      setTimeout(() => setCopiedSerial(false), 1800);
    }
  }

  /** Renders the high-res editorial backdrop + charter + desk plaques into a 1920x1080 PNG. */
  function handleExportArchivePng() {
    if (typeof window === "undefined") return;
    const bgSrc =
      studyTheme === "dark"
        ? "/images/study-archive-night.jpg"
        : "/images/study-archive-day.jpg";

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = 1920;
      const h = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // 1. Editorial Study Photograph
      ctx.drawImage(img, 0, 0, w, h);

      // 2. Subtle Bottom Vignette for Desk Readability
      const grad = ctx.createLinearGradient(0, h * 0.72, 0, h);
      grad.addColorStop(0, "rgba(18, 11, 6, 0)");
      grad.addColorStop(1, "rgba(18, 11, 6, 0.86)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, h * 0.72, w, h * 0.28);

      // 3. Right Wall Official Charter Frame
      const fx = 1264;
      const fy = 268;
      const fw = 576;
      const fh = 396;
      ctx.save();
      ctx.shadowColor = "rgba(12, 7, 3, 0.55)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#3b2413";
      ctx.fillRect(fx, fy, fw, fh);
      ctx.restore();

      ctx.strokeStyle = "#d4a356";
      ctx.lineWidth = 3;
      ctx.strokeRect(fx + 1.5, fy + 1.5, fw - 3, fh - 3);

      ctx.fillStyle = "#f8f1e2";
      ctx.fillRect(fx + 14, fy + 14, fw - 28, fh - 28);
      ctx.strokeStyle = "rgba(166, 126, 66, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(fx + 26, fy + 26, fw - 52, fh - 52);

      ctx.fillStyle = "#8d6124";
      ctx.font = "600 18px monospace";
      ctx.textAlign = "center";
      ctx.fillText("COMPAZPLAY OFFICIAL CHARTER", fx + fw / 2, fy + 82);

      ctx.fillStyle = "#231911";
      ctx.font = "700 32px Georgia, serif";
      ctx.fillText(
        showOfficialInScene ? "컴파즈플레이 오프라인 공인인증" : "오프라인 공인인증 대기",
        fx + fw / 2,
        fy + 140
      );

      ctx.fillStyle = "#695744";
      ctx.font = "500 20px sans-serif";
      ctx.fillText(
        showOfficialInScene
          ? (primaryOffline?.title ?? "컴파즈플레이 오프라인 실전 공인인증")
          : "오프라인 현장 평가 통과 시 공식 밀랍 봉인 헌액",
        fx + fw / 2,
        fy + 190
      );

      if (showOfficialInScene) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#2d6a5e";
        ctx.font = "700 19px monospace";
        ctx.fillText(
          `SERIAL · ${primaryOffline?.serialCode ?? "CP-OFF-2026-0104"}`,
          fx + 48,
          fy + 292
        );
        ctx.fillStyle = "#695744";
        ctx.font = "500 18px sans-serif";
        ctx.fillText(
          `발급일 ${primaryOffline?.issuedAt ?? "2026-11-28"} · ${userEmail}`,
          fx + 48,
          fy + 328
        );

        // Wax Seal Circle
        const sx = fx + fw - 92;
        const sy = fy + fh - 96;
        ctx.beginPath();
        ctx.arc(sx, sy, 46, 0, Math.PI * 2);
        ctx.fillStyle = "#992a22";
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = "#e6b86a";
        ctx.stroke();
        ctx.fillStyle = "#fdf4de";
        ctx.textAlign = "center";
        ctx.font = "700 22px Georgia, serif";
        ctx.fillText("印", sx, sy + 8);
      }

      // 4. Bottom Stage Crest & Capstone Strip
      ctx.textAlign = "left";
      ctx.fillStyle = "#e5b86e";
      ctx.font = "600 17px monospace";
      ctx.fillText(
        `EXPLORER'S ARCHIVE · STAGE ${ROMAN_NUMERALS[displayLvl - 1]}`,
        72,
        h - 92
      );
      ctx.fillStyle = "#fbf8f1";
      ctx.font = "700 32px Georgia, serif";
      ctx.fillText(displayLevelInfo.title, 72, h - 48);

      ctx.textAlign = "right";
      ctx.fillStyle = "#d9cbb3";
      ctx.font = "600 20px sans-serif";
      ctx.fillText(
        `마일스톤 ${summary.totalCompletedSteps}/${summary.totalAssignedSteps || 0} · 오프라인 공인 ${summary.offlineCertCount}건`,
        w - 72,
        h - 52
      );

      const link = document.createElement("a");
      link.download = `compazplay-explorer-archive-lv${displayLvl}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      setExportNotice("탐험가의 아카이브 화보(1920×1080 PNG)를 저장했습니다.");
      setTimeout(() => setExportNotice(null), 2600);
    };
    img.onerror = () => {
      setExportNotice("이미지 저장 중 오류가 발생했습니다.");
      setTimeout(() => setExportNotice(null), 2600);
    };
    img.src = bgSrc;
  }

  // Subtle ambient atmosphere progression from Lv.1 (quiet dawn) to Lv.5 (radiant archive)
  const atmosphereFilter =
    displayLvl === 1
      ? "brightness-[0.88] saturate-[0.82]"
      : displayLvl === 2
        ? "brightness-[0.94] saturate-[0.9]"
        : displayLvl === 3
          ? "brightness-[0.98] saturate-[0.96]"
          : "brightness-100 saturate-100";

  return (
    <div className="space-y-6">
      {/* 1. LUXURY EDITORIAL EXPLORER'S ARCHIVE SHOWCASE */}
      <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-sm">
        {/* Refined Editorial Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-xl border border-[var(--border-strong)] flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
              style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
            >
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display font-bold text-base sm:text-lg tracking-tight">
                  탐험가의 아카이브
                </h2>
                <span className="hidden sm:inline font-mono text-[10px] tracking-[0.22em] text-[var(--fg-muted)] uppercase">
                  EXPLORER&apos;S ARCHIVE
                </span>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold border border-[var(--border-strong)]"
                  style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
                >
                  {displayLevelInfo.title}
                </span>
                {summary.offlineCertCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (primaryOffline) setActiveCharter(primaryOffline);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-[#fdfaf3] cursor-pointer hover:opacity-90 transition"
                    style={{ backgroundColor: "var(--wax)" }}
                  >
                    <Award className="w-3 h-3" />
                    오프라인 공인 {summary.offlineCertCount}건
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[var(--fg-muted)] truncate mt-0.5">
                {previewLevel !== null
                  ? `단계 미리보기 중 (${displayLevelInfo.unlockRequirement}) · 실제 등급: ${summary.currentLevel.title}`
                  : displayLevelInfo.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Lv.1 ~ Lv.5 Stage Preview Switcher */}
            <div
              className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] p-0.5 text-[11px]"
              role="group"
              aria-label="서재 성장 단계 미리보기"
            >
              <span className="inline-flex items-center gap-1 px-2 text-[var(--fg-muted)]">
                <Eye className="w-3 h-3" />
                <span className="hidden xl:inline">단계</span>
              </span>
              {([1, 2, 3, 4, 5] as const).map((n) => {
                const active = displayLvl === n;
                const isOwn = n === actualLvl;
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPreviewLevel(n === actualLvl ? null : n)}
                    className={`px-2 py-1 rounded-lg font-mono font-semibold transition cursor-pointer ${
                      active
                        ? "bg-[var(--primary)] text-[var(--primary-fg)]"
                        : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                    }`}
                    title={`Lv.${n} 미리보기${isOwn ? " (현재 내 등급)" : ""}`}
                  >
                    {ROMAN_NUMERALS[n - 1]}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStudyTheme((t) => (t === "light" ? "dark" : "light"))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition cursor-pointer"
            >
              {studyTheme === "light" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>햇살 서재</span>
                </>
              ) : (
                <>
                  <Flame className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>촛불 서재</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleExportArchivePng}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-medium transition cursor-pointer"
              title="서재 쇼케이스를 1080p PNG로 저장"
            >
              <Download className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span className="hidden sm:inline">화보 저장</span>
            </button>

            <button
              type="button"
              onClick={onBackToWorld}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5 text-[var(--primary)]" />
              <span>세계 지도</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="px-5 py-2 border-b border-[var(--border)] bg-[var(--patina-soft)] text-[var(--patina)] text-xs font-medium">
            {exportNotice}
          </div>
        )}

        {/* MUSEUM-GRADE ARCHITECTURAL BACKDROP + PRECISION EDITORIAL OVERLAY */}
        <div className="relative bg-[#150e08]">
          {/* 16:9 Architectural Canvas */}
          <div className="relative w-full aspect-[16/9] overflow-hidden select-none">
            {/* Crossfading Sunlit & Candlelit Editorial Photographs */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/study-archive-day.jpg"
              alt="햇살이 비치는 탐험가의 서재 아카이브"
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${atmosphereFilter} ${
                studyTheme === "light" ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]"
              }`}
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/study-archive-night.jpg"
              alt="촛불과 뱅커스 램프가 비추는 야간 탐험가의 서재 아카이브"
              className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${atmosphereFilter} ${
                studyTheme === "dark" ? "opacity-100 scale-100" : "opacity-0 scale-[1.01]"
              }`}
            />

            {/* Subtle Museum Vignette & Bottom Mahogany Scrim */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at 50% 42%, transparent 54%, rgba(16, 10, 5, 0.36) 100%)",
              }}
            />
            <div className="hidden md:block absolute inset-x-0 bottom-0 h-[36%] bg-gradient-to-t from-[#120b06]/92 via-[#120b06]/50 to-transparent pointer-events-none" />

            {/* OVERLAY 1: Left Walnut Bookcase Brass Plaque (Opens Book Shelf Strip) */}
            <button
              type="button"
              onClick={() =>
                setInspector((prev) => (prev?.kind === "shelf" ? null : { kind: "shelf" }))
              }
              className="absolute left-[4.8%] top-[4.5%] inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#d9a85a]/60 bg-[#1a110a]/84 hover:bg-[#26190f]/92 hover:border-[#f3cc84] text-[#f5ead4] shadow-lg transition cursor-pointer"
              title="서가에 기록된 완료 마일스톤 일지 열람"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#e5b86e]" />
              <span className="text-[11px] font-semibold tracking-wide">
                탐험 일지 서가 ·{" "}
                <span className="font-mono text-[#f2cb80]">{visibleBooks.length}권</span>
              </span>
            </button>

            {/* OVERLAY 2: Center Arched Window Sill Brass Plaque (Opens World Map — Zero Horizon Obstruction) */}
            <button
              type="button"
              onClick={onBackToWorld}
              className="hidden sm:inline-flex absolute left-1/2 -translate-x-1/2 top-[67%] items-center gap-1.5 px-3 py-1 rounded-md border border-[#d9a85a]/65 bg-[#1b120b]/84 hover:bg-[#2a1c11]/92 hover:border-[#f5d28e] text-[#f5ead4] text-[10px] font-mono tracking-[0.16em] uppercase shadow-md transition cursor-pointer"
              title="지평선의 창 — 세계 탐험 지도로 이동"
            >
              <Compass className="w-3 h-3 text-[#e5b86e]" />
              <span>
                MY HORIZON · {summary.totalCompletedSteps}/{summary.totalAssignedSteps || 0}
              </span>
            </button>

            {/* OVERLAY 3 (Desktop): Right Wall Museum-Framed Letterpress Official Compazplay Charter */}
            <div className="hidden md:flex absolute left-[65.4%] right-[4.2%] top-[24.5%] h-[39.5%] items-center justify-center">
              <button
                type="button"
                onClick={() => {
                  if (primaryOffline) setActiveCharter(primaryOffline);
                }}
                className={`group relative w-full h-full rounded-md border-[5px] border-[#3a2312] ring-1 ring-[#d8a759]/75 shadow-[0_18px_36px_rgba(10,6,2,0.58)] p-1.5 text-left transition duration-300 ${
                  primaryOffline ? "cursor-pointer hover:-translate-y-0.5" : "cursor-default"
                }`}
                style={{
                  backgroundColor: showOfficialInScene ? "#f7f0e0" : "#e8dec8",
                }}
                aria-label="컴파즈플레이 오프라인 공인인증 액자"
              >
                {/* Inner Letterpress Double Hairline Border */}
                <div className="relative w-full h-full border border-[#b48d52]/65 p-3 lg:p-4 flex flex-col justify-between overflow-hidden">
                  {/* Subtle Corner Brass Dots */}
                  <span className="absolute top-1.5 left-1.5 w-1 h-1 rounded-full bg-[#b48d52]" />
                  <span className="absolute top-1.5 right-1.5 w-1 h-1 rounded-full bg-[#b48d52]" />
                  <span className="absolute bottom-1.5 left-1.5 w-1 h-1 rounded-full bg-[#b48d52]" />
                  <span className="absolute bottom-1.5 right-1.5 w-1 h-1 rounded-full bg-[#b48d52]" />

                  <div className="text-center space-y-1">
                    <div className="font-mono text-[8px] lg:text-[9px] tracking-[0.22em] text-[#8f6124] font-semibold uppercase">
                      COMPAZPLAY OFFICIAL CHARTER
                    </div>
                    <div className="font-display text-xs lg:text-[15px] font-bold text-[#22170f] tracking-tight leading-snug">
                      {showOfficialInScene
                        ? "컴파즈플레이 오프라인 공인인증"
                        : "오프라인 공인인증 헌액 대기"}
                    </div>
                    <div className="mx-auto w-16 h-px bg-[#b48d52]/55" />
                    <div className="text-[10px] lg:text-[11px] text-[#66523d] truncate px-2">
                      {showOfficialInScene
                        ? (primaryOffline?.title ?? "컴파즈플레이 실전 공인인증")
                        : "현장 실기·구술 검증 통과 시 밀랍 봉인 헌액"}
                    </div>
                  </div>

                  {showOfficialInScene ? (
                    <div className="flex items-end justify-between gap-2 pt-1">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-mono text-[9px] lg:text-[10px] font-bold text-[#286357] truncate">
                          {primaryOffline?.serialCode ?? "CP-OFF-2026-0104"}
                        </div>
                        <div className="text-[9px] text-[#725d47] truncate">
                          발급 {primaryOffline?.issuedAt ?? "2026-11-28"} · 클릭 열람
                        </div>
                      </div>
                      <div className="shrink-0 -mb-1 -mr-0.5 transition-transform duration-300 group-hover:scale-105">
                        <WaxSealSvg size={44} withRibbons uid="wall-charter-seal" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[9px] text-[#857059]">
                      <span className="font-mono tracking-wider">PROCTORED SEAL</span>
                      <span className="w-7 h-7 rounded-full border border-dashed border-[#b48d52] flex items-center justify-center font-mono text-[8px]">
                        SEAL
                      </span>
                    </div>
                  )}
                </div>
              </button>
            </div>

            {/* OVERLAY 4 (Desktop): Foreground Mahogany Desk Stage Crest + 4 Museum Capstone Pedestals */}
            <div className="hidden md:flex absolute inset-x-0 bottom-0 px-5 lg:px-7 pb-4 lg:pb-5 items-end justify-between gap-5">
              {/* Left Desk Stage Crest */}
              <div className="shrink-0 max-w-[230px] space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[10px] font-mono tracking-[0.2em] text-[#e8bf78] uppercase">
                  <span>STAGE {ROMAN_NUMERALS[displayLvl - 1]}</span>
                  <span className="opacity-50">·</span>
                  <span>
                    {summary.totalCompletedSteps}/{summary.totalAssignedSteps || 0} STEPS
                  </span>
                </div>
                <div className="font-display text-base lg:text-lg font-bold text-[#fbf6ea] tracking-tight leading-tight">
                  {displayLevelInfo.title.replace(/^Lv\.\d\s*/, "")}
                </div>
                <div className="flex items-center gap-1 pt-0.5">
                  {([1, 2, 3, 4, 5] as const).map((stepN) => (
                    <span
                      key={stepN}
                      className="h-1 rounded-full transition-all"
                      style={{
                        width: stepN === displayLvl ? "20px" : "8px",
                        backgroundColor:
                          stepN <= displayLvl
                            ? stepN === 5
                              ? "#c9493d"
                              : "#e5b86e"
                            : "rgba(245, 234, 212, 0.25)",
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Right Desk: 4 Curated Museum Capstone Pedestals */}
              <div className="flex-1 max-w-[660px] grid grid-cols-4 gap-2.5">
                {displayCapstones.map((cap) => {
                  const isOfficial = cap.status === "offline_certified" && displayLvl >= 5;
                  const unlocked =
                    displayLvl >= 4 &&
                    (cap.status === "completed" || cap.status === "offline_certified");
                  const isSelected =
                    inspector?.kind === "capstone" &&
                    inspector.capstone.realmKey === cap.realmKey;

                  return (
                    <button
                      key={cap.realmKey}
                      type="button"
                      onClick={() =>
                        setInspector((prev) =>
                          prev?.kind === "capstone" && prev.capstone.realmKey === cap.realmKey
                            ? null
                            : { kind: "capstone", capstone: cap }
                        )
                      }
                      className="group rounded-xl border px-2.5 py-2 text-left transition duration-200 cursor-pointer flex items-center gap-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.42)] hover:-translate-y-0.5"
                      style={{
                        backgroundColor: isOfficial
                          ? "rgba(92, 22, 16, 0.9)"
                          : "rgba(24, 16, 10, 0.86)",
                        borderColor: isSelected
                          ? "#f7dfb0"
                          : isOfficial
                            ? "rgba(232, 184, 106, 0.82)"
                            : unlocked
                              ? "rgba(217, 168, 90, 0.65)"
                              : "rgba(196, 168, 126, 0.34)",
                      }}
                    >
                      <div
                        className="w-9 h-9 rounded-lg border flex items-center justify-center shrink-0"
                        style={{
                          borderColor: unlocked
                            ? "rgba(232, 184, 106, 0.55)"
                            : "rgba(255, 255, 255, 0.14)",
                          backgroundColor: unlocked
                            ? "rgba(232, 184, 106, 0.14)"
                            : "rgba(255, 255, 255, 0.05)",
                        }}
                      >
                        <svg viewBox="-22 -46 44 54" className="w-7 h-7" aria-hidden="true">
                          <RelicArtwork realmKey={cap.realmKey} unlocked={unlocked} />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#fbf6ea] leading-tight truncate">
                          {cap.relicTitle}
                        </div>
                        <div
                          className="text-[10px] font-medium mt-0.5 truncate"
                          style={{
                            color: isOfficial
                              ? "#f7d894"
                              : unlocked
                                ? "#7fd4c2"
                                : "#cbb696",
                          }}
                        >
                          {isOfficial
                            ? "OFFICIAL 공인"
                            : unlocked
                              ? "캡스톤 완료"
                              : `탐사 ${cap.progressPercent}%`}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Mobile Graceful Showcase Dock (< md) */}
          <div className="md:hidden p-4 bg-[#19110a] border-t border-[#4b3521] space-y-3">
            {showOfficialInScene && primaryOffline && (
              <button
                type="button"
                onClick={() => setActiveCharter(primaryOffline)}
                className="w-full rounded-xl border-2 border-[#d4a356]/70 bg-[#f7f0e0] p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="font-mono text-[9px] tracking-[0.18em] text-[#8f6124] uppercase">
                    COMPAZPLAY OFFICIAL CHARTER
                  </div>
                  <div className="font-display text-sm font-bold text-[#22170f] truncate mt-0.5">
                    {primaryOffline.title}
                  </div>
                  <div className="font-mono text-[10px] text-[#286357] mt-0.5">
                    {primaryOffline.serialCode}
                  </div>
                </div>
                <WaxSealSvg size={42} withRibbons uid="mobile-charter-seal" />
              </button>
            )}

            <div className="grid grid-cols-2 gap-2">
              {displayCapstones.map((cap) => {
                const isOfficial = cap.status === "offline_certified" && displayLvl >= 5;
                const unlocked =
                  displayLvl >= 4 &&
                  (cap.status === "completed" || cap.status === "offline_certified");
                return (
                  <button
                    key={cap.realmKey}
                    type="button"
                    onClick={() => setInspector({ kind: "capstone", capstone: cap })}
                    className="rounded-xl border border-[#d9a85a]/40 bg-[#231810] p-2.5 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <svg viewBox="-22 -46 44 54" className="w-7 h-7 shrink-0" aria-hidden="true">
                      <RelicArtwork realmKey={cap.realmKey} unlocked={unlocked} />
                    </svg>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#fbf6ea] truncate">
                        {cap.relicTitle}
                      </div>
                      <div className="text-[10px] text-[#d9b87c]">
                        {isOfficial ? "OFFICIAL 공인" : unlocked ? "캡스톤 완료" : `${cap.progressPercent}%`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Interactive Archival Inspector & Curated Leather-Bound Shelf Drawer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]/55">
          {inspector?.kind === "shelf" ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[var(--primary)]">
                  탐험 일지 서가 — 기록된 마일스톤 ({visibleBooks.length}권)
                </span>
                <button
                  type="button"
                  onClick={() => setInspector(null)}
                  className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  닫기
                </button>
              </div>
              {visibleBooks.length === 0 ? (
                <p className="text-xs text-[var(--fg-muted)]">
                  첫 학습 마일스톤을 완료하면 이곳 서가에 가죽 탐험 일지가 꽂힙니다.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {visibleBooks.map((book) => (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => setInspector({ kind: "book", book })}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] text-xs transition cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-3.5 rounded-xs shrink-0"
                        style={{ backgroundColor: book.spineColor }}
                      />
                      <span className="font-medium truncate max-w-[220px]">{book.stepTitle}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : inspector?.kind === "book" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-3.5 rounded-xs shrink-0"
                  style={{ backgroundColor: inspector.book.spineColor }}
                />
                <span className="font-semibold text-[var(--primary)]">
                  {inspector.book.realmName}
                </span>
                <span className="font-display font-bold truncate">{inspector.book.stepTitle}</span>
                {inspector.book.ping9Auto && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{ backgroundColor: "var(--patina-soft)", color: "var(--patina)" }}
                  >
                    Ping9 실습 자동 기록
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => setInspector({ kind: "shelf" })}
                  className="text-[11px] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  전체 서가 목록
                </button>
                <button
                  type="button"
                  onClick={() => onEnterRealm(inspector.book.realmKey)}
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  대륙 열기 →
                </button>
              </div>
            </div>
          ) : inspector?.kind === "capstone" ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold"
                  style={
                    inspector.capstone.status === "offline_certified"
                      ? { backgroundColor: "var(--wax)", color: "#fdfaf3" }
                      : { backgroundColor: "var(--brass-soft)", color: "var(--primary)" }
                  }
                >
                  {inspector.capstone.relicTitle}
                </span>
                <span className="font-display font-bold truncate">
                  {inspector.capstone.capstoneName}
                </span>
                <span className="text-[11px] text-[var(--fg-muted)] hidden md:inline truncate">
                  · {inspector.capstone.relicSummary}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onEnterRealm(inspector.capstone.realmKey)}
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  {inspector.capstone.realmName} 지도 →
                </button>
                {inspector.capstone.offlineCert && (
                  <button
                    type="button"
                    onClick={() => {
                      const found = summary.offlineCertifications.find(
                        (c) => c.id === inspector.capstone.offlineCert?.id
                      );
                      if (found) setActiveCharter(found);
                    }}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#fdfaf3] cursor-pointer"
                    style={{ backgroundColor: "var(--wax)" }}
                  >
                    공인 인증서
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
              <span>
                좌측 <strong>탐험 일지 서가</strong>, 중앙 <strong>MY HORIZON</strong>, 우측{" "}
                <strong>오프라인 공인 액자</strong>, 하단 <strong>캡스톤 유물</strong>을 클릭해
                상세 기록을 탐색해 보세요.
              </span>
              <button
                type="button"
                onClick={() => setInspector({ kind: "shelf" })}
                className="font-semibold text-[var(--primary)] hover:underline cursor-pointer"
              >
                서가 일지 펼치기 ({visibleBooks.length}권) →
              </button>
            </div>
          )}
        </div>

        {/* Connected 5-Stage Roman Numeral Brass Evolution Timeline */}
        <div className="p-5 sm:p-6 border-t border-[var(--border)] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-mono tracking-[0.2em] text-[var(--fg-muted)] uppercase">
                ARCHIVE EVOLUTION · 5 STAGES
              </div>
              <h3 className="font-display text-base sm:text-lg font-bold mt-0.5">
                서재 단계별 성장 마일스톤
              </h3>
              <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                {summary.nextLevel
                  ? `다음 승급 [${summary.nextLevel.title}] 조건: ${summary.nextLevel.unlockRequirement}`
                  : "최고 단계인 공인 탐험가의 서재에 도달했습니다."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg)]">
                완료 마일스톤 <strong>{summary.totalCompletedSteps}</strong>건
              </span>
              <span className="px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg)]">
                단계별 자격 <strong>{summary.stageCertCount}</strong>건
              </span>
              <span
                className="px-3 py-1 rounded-full font-semibold text-[#fdfaf3]"
                style={{ backgroundColor: "var(--wax)" }}
              >
                오프라인 공인 <strong>{summary.offlineCertCount}</strong>건
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="hidden md:block absolute top-5 left-10 right-10 h-px bg-[var(--border-strong)]" />
            <div
              className="hidden md:block absolute top-5 left-10 h-0.5 transition-all duration-500"
              style={{
                width: `calc((100% - 5rem) * ${(actualLvl - 1) / 4})`,
                backgroundColor: actualLvl === 5 ? "var(--wax)" : "var(--primary)",
              }}
            />

            <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
              {STUDY_LEVELS.map((step, idx) => {
                const reached = step.level <= actualLvl;
                const isCurrent = step.level === actualLvl;
                const isPreviewing = previewLevel === step.level;
                const isFinalOfficial = step.level === 5 && reached;

                return (
                  <button
                    key={step.level}
                    type="button"
                    onClick={() =>
                      setPreviewLevel(step.level === actualLvl ? null : step.level)
                    }
                    className={`rounded-2xl border p-3.5 flex flex-row md:flex-col items-start md:items-center md:text-center gap-3 md:gap-2 transition text-left cursor-pointer ${
                      isPreviewing || isCurrent
                        ? "border-[var(--primary)] bg-[var(--bg)] shadow-xs"
                        : reached
                          ? "border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)]"
                          : "border-[var(--border)] bg-[var(--surface-subtle)]/40 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-full border-2 flex items-center justify-center font-display font-bold text-sm shrink-0 relative z-10"
                      style={{
                        borderColor: isFinalOfficial
                          ? "var(--wax)"
                          : isCurrent
                            ? "var(--primary)"
                            : reached
                              ? "var(--patina)"
                              : "var(--border-strong)",
                        backgroundColor: isFinalOfficial
                          ? "var(--wax)"
                          : isCurrent
                            ? "var(--primary)"
                            : reached
                              ? "var(--patina)"
                              : "var(--surface)",
                        color: reached ? "#fdfaf3" : "var(--fg-muted)",
                      }}
                    >
                      {ROMAN_NUMERALS[idx]}
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center md:justify-center gap-1">
                        <span className="font-display text-xs font-bold leading-snug">
                          {step.title}
                        </span>
                        {reached && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--patina)] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--fg-muted)] leading-snug">
                        {step.unlockRequirement}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Museum-Tag Capstone Relic Showcase Grid */}
      <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-2 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="text-[10px] font-mono tracking-[0.2em] text-[var(--fg-muted)] uppercase">
              CAPSTONE ARCHIVE · RELICS
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
              대륙별 캡스톤 유물 진열대
            </h2>
          </div>
          <span className="text-xs text-[var(--fg-muted)]">
            대륙 최종 실전 과제를 완수하면 유물이 아카이브에 전시되고 오프라인 공인 평가 자격이 열립니다.
          </span>
        </div>

        {summary.capstones.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-8 text-center text-xs text-[var(--fg-muted)]">
            배정된 탐험 대륙이 생기면 이곳에 대륙별 캡스톤 유물 카드가 전시됩니다.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.capstones.map((cap) => {
              const realm = EXPLORER_REALMS[cap.realmKey];
              const isOfficial = cap.status === "offline_certified";
              const isDone = cap.status === "completed" || isOfficial;
              return (
                <article
                  key={cap.realmKey}
                  className="rounded-2xl border bg-[var(--bg)] p-4 sm:p-5 flex flex-col justify-between gap-4 transition hover:border-[var(--primary)] hover:shadow-sm"
                  style={{
                    borderColor: isOfficial ? "var(--wax)" : "var(--border)",
                  }}
                >
                  <div className="flex items-start gap-3.5">
                    <RelicMedallion
                      realmKey={cap.realmKey}
                      unlocked={isDone}
                      isOfficial={isOfficial}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-mono tracking-wide text-[var(--primary)] font-semibold">
                          {realm.ringLabel}
                        </span>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={
                            isOfficial
                              ? { backgroundColor: "var(--wax)", color: "#fdfaf3" }
                              : isDone
                                ? { backgroundColor: "var(--patina-soft)", color: "var(--patina)" }
                                : { backgroundColor: "var(--brass-soft)", color: "var(--primary)" }
                          }
                        >
                          {isOfficial
                            ? "오프라인 공인 완료"
                            : isDone
                              ? "캡스톤 통과"
                              : `탐사 ${cap.progressPercent}%`}
                        </span>
                      </div>

                      <h3 className="font-display text-base font-bold leading-snug">
                        {cap.relicTitle}
                      </h3>
                      <div className="text-xs font-medium text-[var(--fg)]">{cap.capstoneName}</div>
                      <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                        {cap.relicSummary}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${cap.progressPercent}%`,
                          backgroundColor: isOfficial
                            ? "var(--wax)"
                            : isDone
                              ? "var(--patina)"
                              : "var(--primary)",
                        }}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onEnterRealm(cap.realmKey)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>{cap.realmName} 지도 열기</span>
                      </button>

                      <div className="flex items-center gap-2">
                        {cap.capstoneUrl && (
                          <a
                            href={cap.capstoneUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] hover:border-[var(--primary)] text-[11px] font-medium transition"
                          >
                            <span>산출물</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {isOfficial && cap.offlineCert && (
                          <button
                            type="button"
                            onClick={() => {
                              const found = summary.offlineCertifications.find(
                                (c) => c.id === cap.offlineCert?.id
                              );
                              if (found) setActiveCharter(found);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#fdfaf3] cursor-pointer hover:opacity-90 transition"
                            style={{ backgroundColor: "var(--wax)" }}
                          >
                            <Award className="w-3 h-3" />
                            <span>공식 인증서</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Archival 3-Tier Certification Registry */}
      <section className="rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
          <div>
            <div className="text-[10px] font-mono tracking-[0.2em] text-[var(--fg-muted)] uppercase">
              EXPLORER CERTIFICATION REGISTRY
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold mt-0.5">
              단계별 인증 & 컴파즈플레이 오프라인 공인인증 기록부
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: "all", label: `전체 (${summary.certifications.length})` },
              {
                id: "offline_official",
                label: `오프라인 공인 (${summary.offlineCertCount})`,
              },
              {
                id: "stage_verified",
                label: `단계별 자격 (${summary.stageCertCount})`,
              },
              {
                id: "milestone_stamp",
                label: `탐사 소인 (${summary.books.length})`,
              },
            ].map((tab) => {
              const active = certFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCertFilter(tab.id as "all" | CertificationTier)}
                  className={`px-3 py-1.5 rounded-full font-semibold border transition cursor-pointer ${
                    active
                      ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3-Tier Material Hierarchy Guide */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-2xl border border-dashed border-[var(--patina)]/45 bg-[var(--bg)] p-3.5 flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-full border border-dashed border-[var(--patina)] flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--patina-soft)", color: "var(--patina)" }}
            >
              <Stamp className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold">1단계 · 온라인 탐사 소인</div>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-snug">
                거점 완료 시 탐험 일지에 날인되는 청록 잉크 스탬프
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--primary)]/45 bg-[var(--bg)] p-3.5 flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-xl border border-[var(--primary)]/50 flex items-center justify-center shrink-0"
              style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
            >
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold">2단계 · 단계별 자격 인증</div>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-snug">
                핵심 단계 완수·자격 통과 시 부여되는 황동 판각
              </p>
            </div>
          </div>

          <div
            className="rounded-2xl border p-3.5 flex items-start gap-3"
            style={{ borderColor: "var(--wax)", backgroundColor: "var(--wax-soft)" }}
          >
            <WaxSealSvg size={36} uid="legend-wax" />
            <div>
              <div className="font-semibold" style={{ color: "var(--wax)" }}>
                3단계 · 컴파즈플레이 오프라인 공인
              </div>
              <p className="text-[11px] text-[var(--fg-muted)] mt-0.5 leading-snug">
                현장 실기·구술 검증 통과 시 수여되는 진홍 밀랍 봉인 & 고유번호
              </p>
            </div>
          </div>
        </div>

        {/* Certification Entries */}
        {filteredCerts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-8 text-center text-xs text-[var(--fg-muted)]">
            해당 구분의 인증 기록이 아직 없습니다. 탐험 단계를 완수하거나 오프라인 공인 평가에
            참여해 아카이브를 채워 보세요.
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredCerts.map((cert) => {
              const isOffline = cert.tier === "offline_official";
              const isStage = cert.tier === "stage_verified";
              return (
                <article
                  key={cert.id}
                  className="rounded-2xl border bg-[var(--bg)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 transition hover:shadow-xs"
                  style={{
                    borderColor: isOffline ? "var(--wax)" : "var(--border)",
                  }}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {isOffline ? (
                      <WaxSealSvg size={44} withRibbons uid={`row-${cert.id}`} />
                    ) : isStage ? (
                      <div
                        className="w-11 h-11 rounded-xl border-2 border-[var(--primary)]/50 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: "var(--brass-soft)", color: "var(--primary)" }}
                      >
                        <ShieldCheck className="w-5 h-5" />
                      </div>
                    ) : (
                      <div
                        className="w-11 h-11 rounded-full border-2 border-dashed border-[var(--patina)]/55 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: "var(--patina-soft)", color: "var(--patina)" }}
                      >
                        <Stamp className="w-5 h-5" />
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span
                          className="px-2 py-0.5 rounded-full font-semibold"
                          style={
                            isOffline
                              ? { backgroundColor: "var(--wax)", color: "#fdfaf3" }
                              : isStage
                                ? { backgroundColor: "var(--brass-soft)", color: "var(--primary)" }
                                : { backgroundColor: "var(--patina-soft)", color: "var(--patina)" }
                          }
                        >
                          {isOffline
                            ? "컴파즈플레이 오프라인 공인"
                            : isStage
                              ? "단계별 자격 인증"
                              : "온라인 탐사 소인"}
                        </span>
                        <span className="font-medium text-[var(--fg-muted)]">{cert.realmName}</span>
                        {cert.serialCode && (
                          <span className="px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] border border-[var(--border)] font-mono text-[10px] text-[var(--fg)]">
                            {cert.serialCode}
                          </span>
                        )}
                      </div>

                      <h3 className="font-display text-sm sm:text-base font-bold leading-snug">
                        {cert.title}
                      </h3>
                      <p className="text-xs text-[var(--fg-muted)]">
                        {cert.subtitle} · 발급 {cert.issuedAt}
                        {cert.evaluationVenue ? ` · ${cert.evaluationVenue}` : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isOffline ? (
                      <button
                        type="button"
                        onClick={() => setActiveCharter(cert)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-[#fdfaf3] cursor-pointer transition hover:opacity-90 shadow-xs"
                        style={{ backgroundColor: "var(--wax)" }}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>공식 인증서 열람</span>
                      </button>
                    ) : cert.capstoneUrl ? (
                      <a
                        href={cert.capstoneUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[var(--border)] hover:border-[var(--primary)] text-xs font-medium transition"
                      >
                        <span>기록 보기</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. Official Compazplay Letterpress Charter Modal */}
      {activeCharter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#120c08]/78 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="컴파즈플레이 오프라인 공인인증서"
          onClick={() => setActiveCharter(null)}
        >
          <div
            className="relative w-full max-w-xl rounded-3xl border-2 border-[var(--primary)] bg-[var(--surface)] p-3 sm:p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative rounded-2xl border border-dashed border-[var(--border-strong)] p-5 sm:p-7 space-y-5 cartographic-grid">
              <button
                type="button"
                onClick={() => setActiveCharter(null)}
                className="absolute top-3.5 right-3.5 p-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--primary)] cursor-pointer transition"
                aria-label="인증서 닫기"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center space-y-1.5 pt-1">
                <div className="text-[11px] font-mono tracking-[0.24em] text-[var(--primary)] uppercase font-semibold">
                  COMPAZPLAY OFFICIAL OFFLINE CHARTER
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight">
                  컴파즈플레이 오프라인 공인인증서
                </h2>
                {isPreviewMode && (
                  <div className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--brass-soft)] text-[var(--primary)]">
                    미리보기 예시 인증서
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg)] p-5 space-y-3.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <div className="text-[var(--fg-muted)]">인증 취득자</div>
                    <div className="font-semibold text-sm mt-0.5 break-all">{userEmail}</div>
                  </div>
                  <div>
                    <div className="text-[var(--fg-muted)]">고유 인증 번호</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="font-mono font-bold text-sm text-[var(--patina)]">
                        {activeCharter.serialCode ?? "CP-OFF-VERIFIED"}
                      </span>
                      {activeCharter.serialCode && (
                        <button
                          type="button"
                          onClick={() => handleCopySerial(activeCharter.serialCode!)}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--primary)] text-[10px] font-medium cursor-pointer transition"
                          title="인증번호 복사"
                        >
                          {copiedSerial ? (
                            <>
                              <Check className="w-3 h-3 text-[var(--patina)]" />
                              <span>복사됨</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>복사</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--fg-muted)]">인증 영역 · 과정</div>
                    <div className="font-semibold mt-0.5">
                      {activeCharter.realmName} · {activeCharter.title}
                    </div>
                  </div>
                  <div>
                    <div className="text-[var(--fg-muted)]">오프라인 평가 일자</div>
                    <div className="font-mono font-semibold mt-0.5">{activeCharter.issuedAt}</div>
                  </div>
                  {activeCharter.evaluationVenue && (
                    <div>
                      <div className="text-[var(--fg-muted)]">오프라인 평가 장소</div>
                      <div className="font-semibold mt-0.5">{activeCharter.evaluationVenue}</div>
                    </div>
                  )}
                  {activeCharter.evaluatorName && (
                    <div>
                      <div className="text-[var(--fg-muted)]">공인 평가관</div>
                      <div className="font-semibold mt-0.5">{activeCharter.evaluatorName}</div>
                    </div>
                  )}
                </div>

                {activeCharter.capstoneTitle && (
                  <div className="pt-3 border-t border-[var(--border)]">
                    <div className="text-[var(--fg-muted)]">검증 통과 캡스톤 프로젝트</div>
                    <div className="font-display font-bold text-sm mt-0.5">
                      {activeCharter.capstoneTitle}
                    </div>
                  </div>
                )}

                {activeCharter.mentorComment && (
                  <div className="pt-3 border-t border-[var(--border)]">
                    <div className="text-[var(--fg-muted)]">평가관 소견</div>
                    <p className="text-[var(--fg)] leading-relaxed mt-0.5">
                      {activeCharter.mentorComment}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-4 pt-1">
                <div className="space-y-1 text-[11px] text-[var(--fg-muted)] leading-relaxed">
                  <div>
                    위 탐험가는 compazplay 오프라인 실전 평가를 정상 통과하였음을 공식 밀랍 봉인으로
                    증명합니다.
                  </div>
                  <div className="font-mono text-[10px] text-[var(--primary)]">
                    COMPAZPLAY · EXPLORER&apos;S ARCHIVE OFFICIAL REGISTRY
                  </div>
                </div>
                <WaxSealSvg size={68} withRibbons uid="modal-charter" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

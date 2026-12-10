"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Compass,
  KeyRound,
  Lock,
  Play,
  ShieldCheck,
} from "lucide-react";
import { PortalIntroOverlay } from "@/components/portal-intro-overlay";
import { clearHostOnlySupabaseCookies, createClient } from "@/lib/supabase/client";
import type { SupportedOAuthProvider } from "@/lib/validators";

const INTRO_SEEN_KEY = "compazplay-portal-intro-seen-v2";

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath: string;
  oauthProviders: SupportedOAuthProvider[];
  supabaseConfigured: boolean;
  initialError?: string;
}

export function AuthForm({
  mode,
  nextPath,
  oauthProviders,
  supabaseConfigured,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const isLogin = mode === "login";
  const githubOAuthEnabled = process.env.NEXT_PUBLIC_ENABLE_GITHUB_OAUTH === "true";

  const visibleOAuthProviders = useMemo(
    () =>
      oauthProviders.filter((provider) =>
        provider === "github" ? githubOAuthEnabled : true
      ),
    [oauthProviders, githubOAuthEnabled]
  );

  const [introOpen, setIntroOpen] = useState(false);
  const [introChecked, setIntroChecked] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [message, setMessage] = useState<string | null>(null);

  const switchModeHref = useMemo(() => {
    const base = isLogin ? "/signup" : "/login";
    if (!nextPath || nextPath === "/") return base;
    return `${base}?next=${encodeURIComponent(nextPath)}`;
  }, [isLogin, nextPath]);

  // 첫 방문 시 로그인 화면보다 먼저 컴파즈(CompaZ) 인트로 프롤로그 표시
  useEffect(() => {
    try {
      const seen = window.localStorage.getItem(INTRO_SEEN_KEY);
      if (!seen && isLogin && !initialError) {
        setIntroOpen(true);
      }
    } catch {
      // ignore storage restrictions
    } finally {
      setIntroChecked(true);
    }
  }, [isLogin, initialError]);

  function handleIntroComplete() {
    setIntroOpen(false);
    try {
      window.localStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {
      // ignore storage restrictions
    }
  }

  async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseConfigured) {
      setMessage("현재 Supabase 미연결 초안 모드입니다. 대시보드 미리보기로 이동합니다.");
      router.push("/");
      return;
    }

    setLoading(true);
    try {
      clearHostOnlySupabaseCookies();
      const supabase = createClient();

      if (isLogin) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) {
          setError(signInError.message);
          return;
        }

        if (nextPath.startsWith("https://")) {
          window.location.assign(nextPath);
        } else {
          let targetPath = nextPath;
          if (!targetPath || targetPath === "/") {
            const [{ data: isAdmin }, { data: isTeacher }] = await Promise.all([
              supabase.rpc("is_admin"),
              supabase.rpc("is_teacher"),
            ]);
            if (isAdmin || isTeacher) {
              targetPath = "/admin";
            }
          }
          router.push(targetPath);
          router.refresh();
        }
      } else {
        const siteUrl = window.location.origin;
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        setMessage("가입 확인 메일을 발송했습니다. 이메일 인증 후 로그인해 주세요.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleOAuth(provider: SupportedOAuthProvider) {
    setError(null);
    if (!supabaseConfigured) {
      setError("Supabase 환경변수(.env.local) 설정 후 소셜 로그인을 사용할 수 있습니다.");
      return;
    }
    if (provider === "github" && !githubOAuthEnabled) {
      setError("현재 GitHub 소셜 로그인은 준비 중입니다. Google 또는 이메일로 로그인해 주세요.");
      return;
    }

    setLoading(true);
    try {
      clearHostOnlySupabaseCookies();
      const supabase = createClient();
      const siteUrl = window.location.origin;
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (oauthError) {
        const lowerMsg = oauthError.message.toLowerCase();
        if (lowerMsg.includes("unsupported provider") || lowerMsg.includes("provider is not enabled")) {
          setError("선택한 소셜 로그인 제공자가 현재 비활성 상태입니다. Google 또는 이메일로 로그인해 주세요.");
        } else {
          setError(oauthError.message);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "소셜 로그인 요청 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
      );
    } finally {
      setLoading(false);
    }
  }

  const hasOutcomeStrip = Boolean(error || message || !supabaseConfigured);

  return (
    <div className="slg-gate-root relative min-h-[100dvh] w-full overflow-x-hidden flex flex-col justify-between">
      {/* Pre-Login Opening Intro Prologue (shown before login on first visit) */}
      <PortalIntroOverlay
        open={introOpen}
        userEmail=""
        openRealmCount={6}
        mode="prelogin"
        onComplete={handleIntroComplete}
      />

      {/* Pure Atmospheric Antique Compass Backdrop (NO map, NO game HUD, NO in-game features) */}
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <Image
          src="/images/compaz-compass.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center opacity-35 scale-[1.03]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 50% 42%, rgba(28, 20, 13, 0.5) 0%, rgba(15, 11, 8, 0.88) 68%, rgba(10, 7, 5, 0.97) 100%)",
          }}
        />
        <div className="absolute inset-0 slg-tactical-grid opacity-55" />
      </div>

      {/* Minimal Top Bar — Intro Replay Only (Top-left removed; Signup moved into login card) */}
      <header className="relative z-20 w-full px-4 sm:px-7 py-4 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIntroOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d4a657]/35 bg-[#1a130d]/85 hover:border-[#f0c97a]/75 text-xs font-medium text-[#e6dac3] hover:text-[#fffaf0] transition cursor-pointer"
        >
          <Play className="w-3 h-3 text-[#f0c97a]" />
          <span>프롤로그 다시보기</span>
        </button>
      </header>

      {/* Centered Clean Brass Compass Login Console */}
      <main
        className={`relative z-20 flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 transition-opacity duration-300 ${
          introChecked && !introOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Focused Antique Brass Compass + Login Card */}
        <section className="w-full max-w-[840px] rounded-2xl border border-[#d4a657]/45 bg-[#120d09]/92 backdrop-blur-md shadow-[0_28px_70px_rgba(0,0,0,0.72)] relative overflow-hidden">
          {/* Subtle Antique Brass Top Hairline */}
          <div
            className="absolute inset-x-0 top-0 h-[2px] pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(240,201,122,0.78) 38%, rgba(72,168,148,0.65) 75%, transparent 100%)",
            }}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Antique Brass Astrolabe Compass Centerpiece */}
            <div className="lg:col-span-5 relative flex flex-col items-center justify-center p-6 sm:p-8 border-b lg:border-b-0 lg:border-r border-[#d4a657]/22 bg-gradient-to-b from-[#1a130c]/95 via-[#150f0a]/95 to-[#100b07]/95 overflow-hidden">
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(circle at 50% 45%, rgba(212, 166, 87, 0.14) 0%, transparent 65%)",
                }}
              />

              {/* Sculptural Brass Astrolabe Compass Dial */}
              <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center">
                <svg
                  viewBox="0 0 240 240"
                  className="w-full h-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.65)]"
                  aria-label="컴파즈 앤티크 황동 나침반"
                >
                  <defs>
                    <linearGradient id="gateBrassRing" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#f3cd7c" />
                      <stop offset="48%" stopColor="#b58134" />
                      <stop offset="100%" stopColor="#7a511c" />
                    </linearGradient>
                    <radialGradient id="gateDialFace" cx="50%" cy="42%" r="60%">
                      <stop offset="0%" stopColor="#281d13" />
                      <stop offset="72%" stopColor="#17100a" />
                      <stop offset="100%" stopColor="#0f0a06" />
                    </radialGradient>
                    <linearGradient id="gateNeedleNorth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#f6d78e" />
                      <stop offset="100%" stopColor="#b88234" />
                    </linearGradient>
                    <linearGradient id="gateNeedleSouth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5cc5b0" />
                      <stop offset="100%" stopColor="#245c51" />
                    </linearGradient>
                  </defs>

                  {/* Outer Astrolabe Brass Bezel */}
                  <circle
                    cx="120"
                    cy="120"
                    r="112"
                    fill="url(#gateDialFace)"
                    stroke="url(#gateBrassRing)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r="102"
                    fill="none"
                    stroke="rgba(240,201,122,0.34)"
                    strokeWidth="1"
                    strokeDasharray="2 4"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r="84"
                    fill="none"
                    stroke="rgba(212,166,87,0.48)"
                    strokeWidth="1.2"
                  />
                  <circle
                    cx="120"
                    cy="120"
                    r="56"
                    fill="none"
                    stroke="rgba(72,168,148,0.34)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />

                  {/* 36 Degree Tick Marks */}
                  {Array.from({ length: 36 }).map((_, idx) => {
                    const deg = idx * 10;
                    const isMajor = idx % 9 === 0;
                    const isMid = idx % 3 === 0;
                    const y1 = isMajor ? 15 : isMid ? 17 : 20;
                    const y2 = 26;
                    return (
                      <line
                        key={deg}
                        x1="120"
                        y1={y1}
                        x2="120"
                        y2={y2}
                        stroke={isMajor ? "#f0c97a" : "rgba(212,166,87,0.45)"}
                        strokeWidth={isMajor ? 2 : 1}
                        transform={`rotate(${deg} 120 120)`}
                      />
                    );
                  })}

                  {/* Cardinal Letters */}
                  <text
                    x="120"
                    y="42"
                    textAnchor="middle"
                    fontSize="13"
                    fontWeight="700"
                    fill="#f3cd7c"
                    className="font-display"
                  >
                    N
                  </text>
                  <text
                    x="120"
                    y="207"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#8fb8ae"
                    className="font-display"
                  >
                    S
                  </text>
                  <text
                    x="200"
                    y="124"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#c8b392"
                    className="font-display"
                  >
                    E
                  </text>
                  <text
                    x="40"
                    y="124"
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight="600"
                    fill="#c8b392"
                    className="font-display"
                  >
                    W
                  </text>

                  {/* 8-Point Engraved Compass Star */}
                  <g opacity="0.38">
                    <polygon points="120,48 128,112 120,120 112,112" fill="#d4a657" />
                    <polygon points="120,192 128,128 120,120 112,128" fill="#48a894" />
                    <polygon points="192,120 128,128 120,120 128,112" fill="#d4a657" />
                    <polygon points="48,120 112,128 120,120 112,112" fill="#d4a657" />
                  </g>
                  <g opacity="0.24" transform="rotate(45 120 120)">
                    <polygon points="120,62 125,115 120,120 115,115" fill="#f0c97a" />
                    <polygon points="120,178 125,125 120,120 115,125" fill="#f0c97a" />
                    <polygon points="178,120 125,125 120,120 125,115" fill="#f0c97a" />
                    <polygon points="62,120 115,125 120,120 115,115" fill="#f0c97a" />
                  </g>

                  {/* Precision Compass Needle */}
                  <g transform="rotate(24 120 120)">
                    <polygon
                      points="120,44 130,120 120,112 110,120"
                      fill="url(#gateNeedleNorth)"
                    />
                    <polygon
                      points="120,196 130,120 120,128 110,120"
                      fill="url(#gateNeedleSouth)"
                    />
                  </g>

                  {/* Center Brass Hub Pin */}
                  <circle
                    cx="120"
                    cy="120"
                    r="11"
                    fill="#1b130c"
                    stroke="#f0c97a"
                    strokeWidth="2.4"
                  />
                  <circle cx="120" cy="120" r="4.2" fill="#f3cd7c" />
                </svg>
              </div>

              <div className="relative z-10 mt-5 text-center space-y-1.5">
                <div className="font-mono text-[10px] tracking-[0.22em] uppercase text-[#d4a657]">
                  COMPAZ COMPASS
                </div>
                <p className="font-display text-sm font-bold text-[#fdf7ea]">
                  하나의 나침반으로 여는 컴파즈
                </p>
                <p className="text-[11px] leading-relaxed text-[#b8a58b] max-w-[230px]">
                  계정 인증을 마치면 세계 지도와 탐험가의 서재가 열립니다.
                </p>
              </div>
            </div>

            {/* Right: Focused Login / Signup Form */}
            <div className="lg:col-span-7 p-5 sm:p-7 space-y-5 flex flex-col justify-center">
              {/* Header Mode Tabs (Login / Signup inside Login Card) & Gate Lock Indicator */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#d4a657]/22">
                <div
                  role="tablist"
                  aria-label="로그인 / 탐험가 등록 전환"
                  className="inline-flex items-center rounded-lg border border-[#d4a657]/30 bg-[#1a130d] p-0.5 text-xs"
                >
                  {isLogin ? (
                    <span
                      role="tab"
                      aria-selected="true"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gradient-to-r from-[#8f6127] to-[#c99546] text-[#171009] font-display font-extrabold tracking-wide shadow-sm"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      탐험가 로그인
                    </span>
                  ) : (
                    <Link
                      href={switchModeHref}
                      role="tab"
                      aria-selected="false"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-display font-semibold text-[#b8a58b] hover:text-[#fdf7ea] transition"
                    >
                      탐험가 로그인
                    </Link>
                  )}

                  {!isLogin ? (
                    <span
                      role="tab"
                      aria-selected="true"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-gradient-to-r from-[#8f6127] to-[#c99546] text-[#171009] font-display font-extrabold tracking-wide shadow-sm"
                    >
                      <Compass className="w-3.5 h-3.5" />
                      신규 탐험가 등록
                    </span>
                  ) : (
                    <Link
                      href={switchModeHref}
                      role="tab"
                      aria-selected="false"
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md font-display font-semibold text-[#b8a58b] hover:text-[#fdf7ea] transition"
                    >
                      신규 탐험가 등록
                    </Link>
                  )}
                </div>

                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#162724]/85 border border-[#48a894]/38 text-[11px] font-medium text-[#8fe8d5]">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>로그인 후 세계 지도 개방</span>
                </span>
              </div>

              {/* Status / Error Strip */}
              <div
                hidden={!hasOutcomeStrip}
                className={`slg-outcome-strip rounded-xl px-3.5 py-2.5 text-xs flex items-start gap-2 border ${
                  error
                    ? "border-[#d85c52]/50 bg-[#3a1613]/80 text-[#ffc4be]"
                    : message
                      ? "border-[#48a894]/50 bg-[#142c27]/85 text-[#9bf0de]"
                      : "border-[#d4a657]/40 bg-[#261c12]/85 text-[#e6d3b2]"
                }`}
              >
                {error ? (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#f07e74]" />
                ) : message ? (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-[#7ee0cb]" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#f0c97a]" />
                )}
                <span>
                  {error ??
                    message ??
                    "초안 미리보기 모드입니다. .env.local에 Supabase 키를 설정하면 실제 인증이 활성화됩니다."}
                </span>
              </div>

              {/* Social Quick Entry Buttons */}
              {visibleOAuthProviders.length > 0 && (
                <>
                  <div
                    className={`grid grid-cols-1 ${visibleOAuthProviders.length > 1 ? "sm:grid-cols-2" : ""} gap-2.5`}
                  >
                    {visibleOAuthProviders.map((provider) => (
                      <button
                        key={provider}
                        type="button"
                        disabled={loading}
                        onClick={() => handleOAuth(provider)}
                        className="group flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-[#d4a657]/38 bg-[#1b140e]/92 hover:bg-[#271d14] hover:border-[#f0c97a] text-xs font-bold text-[#fdf7ea] transition cursor-pointer disabled:opacity-50"
                      >
                        {provider === "github" ? (
                          <svg
                            className="w-4 h-4 text-[#f5efe3] shrink-0"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            aria-hidden="true"
                          >
                            <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                              fill="#4285F4"
                              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                            />
                            <path
                              fill="#34A853"
                              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                            />
                            <path
                              fill="#FBBC05"
                              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.99-3.14Z"
                            />
                            <path
                              fill="#EA4335"
                              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                            />
                          </svg>
                        )}
                        <span>{provider === "google" ? "Google로 계속하기" : "GitHub로 계속하기"}</span>
                      </button>
                    ))}
                  </div>

                  <div className="relative flex items-center">
                    <div className="flex-grow border-t border-[#d4a657]/20" />
                    <span className="px-3 text-[11px] text-[#a9967b]">또는 이메일로 계속</span>
                    <div className="flex-grow border-t border-[#d4a657]/20" />
                  </div>
                </>
              )}

              {/* Email / Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="email"
                      className="block text-[11px] font-semibold text-[#dfd0b8] mb-1.5"
                    >
                      이메일
                    </label>
                    <input
                      id="email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="explorer@compazplay.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4a657]/32 bg-[#1a130e] text-[#fdf7ea] placeholder:text-[#84725b] text-sm focus:outline-none focus:border-[#f0c97a] transition"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="password"
                      className="block text-[11px] font-semibold text-[#dfd0b8] mb-1.5"
                    >
                      비밀번호
                    </label>
                    <input
                      id="password"
                      type="password"
                      required
                      minLength={6}
                      autoComplete={isLogin ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="6자 이상 입력"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#d4a657]/32 bg-[#1a130e] text-[#fdf7ea] placeholder:text-[#84725b] text-sm focus:outline-none focus:border-[#f0c97a] transition"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#b58134] via-[#d4a657] to-[#c49141] hover:brightness-110 text-[#191109] text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-black/40 transition cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {loading
                      ? "인장 확인 중..."
                      : isLogin
                        ? "로그인하고 세계 지도 열기"
                        : "탐험가 계정 등록하기"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <p className="text-center text-xs text-[#b6a388]">
                {isLogin ? (
                  <>
                    아직 탐험가 계정이 없으신가요?{" "}
                    <Link
                      href={switchModeHref}
                      className="text-[#f0c97a] font-semibold hover:underline"
                    >
                      신규 탐험가 등록
                    </Link>
                  </>
                ) : (
                  <>
                    이미 탐험가 계정이 있으신가요?{" "}
                    <Link
                      href={switchModeHref}
                      className="text-[#f0c97a] font-semibold hover:underline"
                    >
                      기존 계정 로그인
                    </Link>
                  </>
                )}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Subtle Footer Crest */}
      <footer className="relative z-20 px-4 py-3 text-center text-[11px] font-mono tracking-wider text-[#9b8970]">
        COMPAZ · WORLD OF EXPLORATION
      </footer>
    </div>
  );
}

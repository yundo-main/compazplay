"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowRight, AlertCircle } from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { clearHostOnlySupabaseCookies, createClient } from "@/lib/supabase/client";
import type { SupportedOAuthProvider } from "@/lib/validators";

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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [message, setMessage] = useState<string | null>(null);

  const isLogin = mode === "login";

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
          router.push(nextPath);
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
        setError(oauthError.message);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)] overflow-hidden shadow-lg">
        {/* Left Atmospheric Compass Panel */}
        <section className="lg:col-span-6 relative min-h-[340px] lg:min-h-[580px] flex flex-col justify-between p-7 sm:p-10 text-[#f5ede0] overflow-hidden border-b lg:border-b-0 lg:border-r border-[var(--border-strong)]">
          <Image
            src="/images/compaz-compass.jpg"
            alt="compaz 빈티지 황동 나침반"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 520px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#17100a]/85 via-[#1c130c]/60 to-[#140e09]/92" />

          <div className="relative z-10 space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full border border-[#d19f54]/60 bg-[#1e150e]/80 text-[#e0b26d] flex items-center justify-center font-display font-bold text-sm">
                C
              </div>
              <span className="font-display text-lg font-bold tracking-wider">compazplay</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-snug text-[#fdf8ee]">
              하나의 나침반으로
              <br />
              모든 교육 여정을 연결합니다
            </h1>
            <p className="text-xs sm:text-sm text-[#e6dac6]/85 leading-relaxed max-w-sm">
              기존 통합 회원 계정 하나로 compazplay에 연결된 과정 사이트와 실습 환경에 안전하게
              접속하세요.
            </p>
          </div>

          <div className="relative z-10 space-y-2.5 pt-8">
            <div className="text-[11px] font-mono tracking-widest uppercase text-[#d8c4a4]/85">
              CONNECTED DESTINATION
            </div>
            <div className="rounded-2xl border border-[#d19f54]/35 bg-[#1b130d]/80 backdrop-blur-md p-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-display text-sm font-bold text-[#fdf8ee]">
                  Ping9 Edu · 남극 기지
                </div>
                <div className="text-xs text-[#d6c6ae]/85 mt-0.5">
                  ping9.compazplay.com · 통합 인증 연동
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#2d6a5e]/35 text-[#88d8c7] border border-[#57a998]/40 shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                운영 중
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-center cartographic-grid">
          <div className="w-full max-w-sm mx-auto space-y-6">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                title="compazplay 메인 페이지로 돌아가기"
                aria-label="compazplay 메인 페이지로 돌아가기"
                className="shrink-0 rounded-full transition hover:opacity-85"
              >
                <CompassLogo className="w-10 h-10" />
              </Link>
              <div>
                <h2 className="font-display text-xl font-bold tracking-tight">
                  {isLogin ? "통합 계정 로그인" : "통합 계정 회원가입"}
                </h2>
                <p className="text-xs text-[var(--fg-muted)] mt-0.5">
                  {isLogin
                    ? "compazplay 통합 회원 계정으로 로그인하세요."
                    : "하나의 계정으로 모든 교육 사이트를 이용할 수 있습니다."}
                </p>
              </div>
            </div>

            {!supabaseConfigured && (
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] p-3 text-xs text-[var(--fg-muted)] flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--primary)]" />
                <span>
                  초안 미리보기 모드입니다. <code>.env.local</code>에 Supabase 키를 설정하면 실제
                  인증이 활성화됩니다.
                </span>
              </div>
            )}

            {oauthProviders.length > 0 && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  {oauthProviders.map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      disabled={loading}
                      onClick={() => handleOAuth(provider)}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--primary)] text-xs font-semibold transition cursor-pointer disabled:opacity-50"
                    >
                      {provider === "github" ? (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                          <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                          <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.99-3.14Z" />
                          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                        </svg>
                      )}
                      <span>{provider === "google" ? "Google" : "GitHub"}</span>
                    </button>
                  ))}
                </div>

                <div className="relative flex items-center">
                  <div className="flex-grow border-t border-[var(--border)]" />
                  <span className="px-3 text-xs text-[var(--fg-muted)]">또는 이메일로 계속</span>
                  <div className="flex-grow border-t border-[var(--border)]" />
                </div>
              </>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold mb-1.5">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold mb-1.5">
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-red-700/30 bg-red-700/10 px-3 py-2.5 text-xs text-[var(--danger)]">
                  {error}
                </div>
              )}

              {message && (
                <div
                  className="rounded-xl border border-[var(--patina)]/35 px-3 py-2.5 text-xs text-[var(--patina)]"
                  style={{ backgroundColor: "var(--patina-soft)" }}
                >
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-[var(--primary-fg)] text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                <span>
                  {loading
                    ? "처리 중..."
                    : isLogin
                      ? "로그인하고 포털 열기"
                      : "통합 계정 만들기"}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <p className="text-center text-xs text-[var(--fg-muted)]">
              {isLogin ? (
                <>
                  아직 계정이 없으신가요?{" "}
                  <Link
                    href="/signup"
                    className="text-[var(--primary)] font-semibold hover:underline"
                  >
                    회원가입
                  </Link>
                </>
              ) : (
                <>
                  이미 계정이 있으신가요?{" "}
                  <Link
                    href="/login"
                    className="text-[var(--primary)] font-semibold hover:underline"
                  >
                    로그인
                  </Link>
                </>
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

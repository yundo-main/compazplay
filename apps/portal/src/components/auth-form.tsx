"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  GitBranch,
  HelpCircle,
  KeyRound,
  Layers,
  Lock,
  Map as MapIcon,
  MessageSquareText,
  Radio,
  ShieldCheck,
  Terminal,
  UserCheck,
  X,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import {
  formatNextDestinationLabel,
  resolveNextPathRealm,
  SLG_GATE_MENTOR,
  SLG_GATE_REALMS,
  SLG_GATE_ROUTES,
  SLG_WORLD_GUIDES,
  type SlgGateRealm,
} from "@/lib/slg-auth-data";
import { clearHostOnlySupabaseCookies, createClient } from "@/lib/supabase/client";
import type { SupportedOAuthProvider } from "@/lib/validators";

interface AuthFormProps {
  mode: "login" | "signup";
  nextPath: string;
  oauthProviders: SupportedOAuthProvider[];
  supabaseConfigured: boolean;
  initialError?: string;
}

type TacticalTab = "realms" | "neighbors";
type DockModalType = null | "advisor" | "realms" | "security" | "help";

function RealmNodeIcon({ id, className }: { id: SlgGateRealm["id"]; className?: string }) {
  switch (id) {
    case "git":
      return <GitBranch className={className} />;
    case "sw":
      return <Compass className={className} />;
    case "ping9":
      return <Radio className={className} />;
    case "data":
      return <BarChart3 className={className} />;
    case "linux":
      return <Terminal className={className} />;
    default:
      return <ShieldCheck className={className} />;
  }
}

export function AuthForm({
  mode,
  nextPath,
  oauthProviders,
  supabaseConfigured,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const initialRealm = useMemo(() => resolveNextPathRealm(nextPath), [nextPath]);

  const [selectedRealmId, setSelectedRealmId] = useState<SlgGateRealm["id"]>(initialRealm.id);
  const [targetNextPath, setTargetNextPath] = useState<string>(nextPath);
  const [tacticalTab, setTacticalTab] = useState<TacticalTab>("realms");
  const destinationLabel = useMemo(
    () => formatNextDestinationLabel(targetNextPath),
    [targetNextPath],
  );
  const [mapExpanded, setMapExpanded] = useState(false);
  const [activeModal, setActiveModal] = useState<DockModalType>(null);
  const [toastText, setToastText] = useState<string | null>(null);
  const [readinessDelta, setReadinessDelta] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [message, setMessage] = useState<string | null>(null);

  const isLogin = mode === "login";
  const selectedRealm = useMemo(
    () => SLG_GATE_REALMS.find((r) => r.id === selectedRealmId) ?? SLG_GATE_REALMS[0],
    [selectedRealmId],
  );

  const realmById = useMemo(() => {
    const map = new Map<SlgGateRealm["id"], SlgGateRealm>();
    for (const r of SLG_GATE_REALMS) map.set(r.id, r);
    return map;
  }, []);

  const switchModeHref = useMemo(() => {
    const base = isLogin ? "/signup" : "/login";
    if (!targetNextPath || targetNextPath === "/") return base;
    return `${base}?next=${encodeURIComponent(targetNextPath)}`;
  }, [isLogin, targetNextPath]);

  // Dynamic 4-metric HUD values reacting to auth readiness
  const emailValid = email.trim().includes("@") && email.trim().length >= 5;
  const passwordValid = password.length >= 6;
  const readinessScore = 40 + (emailValid ? 30 : 0) + (passwordValid ? 30 : 0);
  const prevReadinessRef = useRef(readinessScore);

  useEffect(() => {
    if (readinessScore !== prevReadinessRef.current) {
      const diff = readinessScore - prevReadinessRef.current;
      prevReadinessRef.current = readinessScore;
      setReadinessDelta(diff > 0 ? `+${diff}` : `${diff}`);
      const timer = window.setTimeout(() => setReadinessDelta(null), 1400);
      return () => window.clearTimeout(timer);
    }
  }, [readinessScore]);

  useEffect(() => {
    if (!toastText) return;
    const timer = window.setTimeout(() => setToastText(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastText]);

  function showToast(text: string) {
    setToastText(text);
  }

  function handleSelectRealm(realm: SlgGateRealm) {
    setSelectedRealmId(realm.id);
    showToast(`${realm.name} (${realm.regionLabel}) · 로그인 후 출정 가능`);
  }

  function handleSelectPostLoginDestination(realm: SlgGateRealm) {
    setSelectedRealmId(realm.id);
    setTargetNextPath(realm.url);
    showToast(`로그인 후 '${realm.name}'(으)로 자동 출정되도록 설정했습니다.`);
  }

  async function handleEmailSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseConfigured) {
      const draftMsg = "현재 Supabase 미연결 초안 모드입니다. 대시보드 미리보기로 이동합니다.";
      setMessage(draftMsg);
      showToast("초안 모드로 포털 미리보기를 엽니다.");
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
        showToast("통합 인장이 확인되었습니다. 목적지로 출정합니다.");
        if (targetNextPath.startsWith("https://")) {
          window.location.assign(targetNextPath);
        } else {
          router.push(targetNextPath);
          router.refresh();
        }
      } else {
        const siteUrl = window.location.origin;
        const { error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(targetNextPath)}`,
          },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        setMessage("가입 확인 메일을 발송했습니다. 이메일 인증 후 로그인해 주세요.");
        showToast("가입 확인 서신을 발송했습니다.");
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
          redirectTo: `${siteUrl}/auth/callback?next=${encodeURIComponent(targetNextPath)}`,
        },
      });
      if (oauthError) {
        setError(oauthError.message);
      }
    } finally {
      setLoading(false);
    }
  }

  function handleQuickDeployClick() {
    if (mapExpanded) {
      setMapExpanded(false);
      window.setTimeout(() => emailInputRef.current?.focus(), 80);
      return;
    }
    if (emailValid && passwordValid && formRef.current) {
      formRef.current.requestSubmit();
      return;
    }
    emailInputRef.current?.focus();
    showToast("이메일·비밀번호를 입력하거나 소셜 출정 패스를 선택해 주세요.");
  }

  // Keyboard shortcuts (safe: never intercepts when typing inside form inputs)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (activeModal) {
          setActiveModal(null);
        } else if (mapExpanded) {
          setMapExpanded(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }

      if (activeModal) return;

      if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        setMapExpanded((prev) => !prev);
      } else if (e.key === "1" && oauthProviders[0] && !loading) {
        e.preventDefault();
        void handleOAuth(oauthProviders[0]);
      } else if (e.key === "2" && oauthProviders[1] && !loading) {
        e.preventDefault();
        void handleOAuth(oauthProviders[1]);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeModal, mapExpanded, oauthProviders, loading, supabaseConfigured, targetNextPath]);

  const metrics = [
    {
      label: "세계 연결",
      value: supabaseConfigured ? 100 : 45,
      color: "from-[#2d6a5e] to-[#57c2ac]",
      delta: null as string | null,
    },
    {
      label: "개방 대륙",
      value: 100,
      color: "from-[#9a6b2f] to-[#f0c97a]",
      delta: null as string | null,
    },
    {
      label: "활동 보호",
      value: 96,
      color: "from-[#2d6a5e] to-[#7ee0cb]",
      delta: null as string | null,
    },
    {
      label: "출정 준비",
      value: readinessScore,
      color: "from-[#a67633] to-[#f3cd7c]",
      delta: readinessDelta,
    },
  ];

  const hasOutcomeStrip = Boolean(error || message || !supabaseConfigured);

  return (
    <div className="slg-gate-root relative min-h-[100dvh] lg:h-[100dvh] w-full overflow-x-hidden lg:overflow-hidden flex flex-col justify-between select-none">
      {/* ====================================================================
          ZONE 1: 배경 전술 영지 지도 (.map-viewport)
         ==================================================================== */}
      <div className="fixed inset-0 z-0 overflow-hidden" aria-label="compazplay 중앙 관문 전술 지도">
        <Image
          src="/images/slg-portal-tactical-map.jpg"
          alt="compazplay 중앙 항구 및 연결 교육 영지 전술 지도"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center scale-[1.01]"
        />
        {/* Subtle Tactical Diamond Grid */}
        <div className="absolute inset-0 slg-tactical-grid pointer-events-none" />
        {/* Warm Atmospheric Edge Vignette & Lower Readability Scrim */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(ellipse at 50% 34%, rgba(20,15,11,0.06) 0%, rgba(16,12,9,0.52) 72%, rgba(12,9,6,0.88) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-[56%] pointer-events-none"
          style={{
            background:
              "linear-gradient(to top, rgba(13,9,6,0.92) 0%, rgba(15,11,8,0.56) 46%, transparent 100%)",
          }}
        />

        {/* SVG Connecting Routes (vector-effect: non-scaling-stroke mandatory) */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="hidden md:block absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          {SLG_GATE_ROUTES.map(([fromId, toId]) => {
            const from = realmById.get(fromId);
            const to = realmById.get(toId);
            if (!from || !to) return null;
            const isActiveRoute = fromId === selectedRealmId || toId === selectedRealmId;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                className={isActiveRoute ? "slg-route-line-active" : "slg-route-line"}
              />
            );
          })}
        </svg>

        {/* 6 Strategic Territory Nodes positioned on painterly landmarks */}
        <div className="hidden md:block absolute inset-0">
          {SLG_GATE_REALMS.map((realm) => {
            const isSelected = realm.id === selectedRealmId;
            const isHub = realm.status === "hub";
            return (
              <button
                key={realm.id}
                type="button"
                onClick={() => handleSelectRealm(realm)}
                style={{ left: `${realm.x}%`, top: `${realm.y}%` }}
                className="group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center cursor-pointer focus:outline-none z-10"
                aria-label={`${realm.name} (${realm.regionLabel}) 선택`}
              >
                {/* Diamond Tile Aura */}
                <div className="relative flex items-center justify-center">
                  <span
                    className={`absolute w-11 h-11 rounded-[6px] border transition-all duration-300 ${
                      isSelected
                        ? "slg-diamond-aura border-[#f0c97a] bg-[#d4a657]/24"
                        : isHub
                          ? "rotate-45 border-[#d4a657]/65 bg-[#d4a657]/16 group-hover:scale-110"
                          : realm.status === "connected"
                            ? "rotate-45 border-[#48a894]/70 bg-[#2d6a5e]/22 group-hover:scale-110"
                            : "rotate-45 border-[#c8b89f]/45 bg-[#140f0b]/35 group-hover:scale-110"
                    }`}
                  />
                  {/* Circular Medallion */}
                  <span
                    className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center border-2 shadow-lg transition-transform duration-200 group-hover:scale-105 ${
                      isSelected
                        ? "border-[#f0c97a] bg-[#1a130d] text-[#f0c97a] shadow-[#d4a657]/35"
                        : isHub
                          ? "border-[#d4a657] bg-[#1a130d]/95 text-[#f0c97a]"
                          : realm.status === "connected"
                            ? "border-[#57c2ac] bg-[#132522]/95 text-[#7ee0cb]"
                            : "border-[#9c8462] bg-[#1c150f]/95 text-[#e6d5b8]"
                    }`}
                  >
                    {isHub ? (
                      <CompassLogo className="w-7 h-7 border-0" />
                    ) : (
                      <RealmNodeIcon id={realm.id} className="w-4 h-4" />
                    )}
                  </span>
                </div>

                {/* Compact Nameplate */}
                <span
                  className={`mt-2 px-2.5 py-0.5 rounded-full text-[11px] font-display font-bold tracking-tight whitespace-nowrap border backdrop-blur-md shadow-md transition-colors ${
                    isSelected
                      ? "bg-[#1a130d]/95 border-[#f0c97a]/85 text-[#fdf7ea]"
                      : "bg-[#120d09]/85 border-[#d4a657]/35 text-[#efe4d0] group-hover:border-[#f0c97a]/70"
                  }`}
                >
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full mr-1.5 align-middle ${
                      isHub
                        ? "bg-[#f0c97a]"
                        : realm.status === "connected"
                          ? "bg-[#57c2ac]"
                          : "bg-[#c8b89f]"
                    }`}
                  />
                  {realm.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ====================================================================
          ZONE 2: 상단 지휘관 · 4대 지표 HUD 바 (.hud-top)
         ==================================================================== */}
      <header className="relative z-30 w-full px-3 sm:px-5 py-2.5 bg-[#120d09]/88 backdrop-blur-md border-b border-[#d4a657]/30 flex items-center justify-between gap-3">
        {/* Left: Unified compazplay Gate Emblem + Commander Rank (Auth-Gated: no unauthenticated bounce to /) */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => handleSelectPostLoginDestination(SLG_GATE_REALMS[0])}
            className="flex items-center gap-2.5 group shrink-0 text-left cursor-pointer"
            title="출정 목적지를 compazplay 통합 포털(세계 지도)로 초기화"
          >
            <CompassLogo className="w-9 h-9 border-[#d4a657]/75 group-hover:scale-105 transition" />
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm sm:text-base font-bold tracking-wider text-[#fdf7ea]">
                  CompaZ
                </span>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#d4a657]/18 text-[#f0c97a] border border-[#d4a657]/35">
                  아스트롤라베 관문
                </span>
              </div>
              <div className="text-[11px] text-[#c8b89f] truncate max-w-[180px] sm:max-w-[260px]">
                출정 예정 · <span className="text-[#7ee0cb] font-medium">{destinationLabel}</span>
              </div>
            </div>
          </button>
        </div>

        {/* Center: 4-Metric Tactical HUD Gauges */}
        <div className="hidden xl:flex items-center gap-3.5 px-4 py-1.5 rounded-xl bg-[#1b140e]/85 border border-[#d4a657]/25">
          {metrics.map((metric) => (
            <div key={metric.label} className="relative w-28">
              <div className="flex items-center justify-between text-[10px] mb-1">
                <span className="text-[#c8b89f] font-medium">{metric.label}</span>
                <span className="font-mono font-semibold tabular-nums text-[#f5efe3]">
                  {metric.value}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[#2e2319] overflow-hidden">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${metric.color} transition-all duration-500`}
                  style={{ width: `${metric.value}%` }}
                />
              </div>
              {metric.delta && (
                <span className="slg-metric-delta absolute -top-3 right-0 text-[10px] font-mono font-bold text-[#7ee0cb] pointer-events-none">
                  {metric.delta}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Right: Map Toggle + Mode Switch */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMapExpanded((prev) => !prev)}
            className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#d4a657]/35 bg-[#1b140e]/90 hover:border-[#f0c97a]/70 text-xs font-medium text-[#f5efe3] transition cursor-pointer"
          >
            {mapExpanded ? (
              <>
                <MessageSquareText className="w-3.5 h-3.5 text-[#f0c97a]" />
                <span>관문 창 열기</span>
              </>
            ) : (
              <>
                <MapIcon className="w-3.5 h-3.5 text-[#f0c97a]" />
                <span>지도 크게 보기</span>
              </>
            )}
          </button>

          <Link
            href={switchModeHref}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#48a894]/45 bg-[#162925]/85 hover:bg-[#1d3832] text-xs font-semibold text-[#8fe8d5] transition"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>{isLogin ? "신규 탐험가 등록" : "기존 계정 로그인"}</span>
          </Link>
        </div>
      </header>

      {/* ====================================================================
          ZONE 6: 상태 / 영지 포커스 토스트 배너 (.capture-toast)
         ==================================================================== */}
      {toastText && (
        <div
          role="status"
          className="fixed top-[66px] left-1/2 -translate-x-1/2 z-40 px-4 py-2 rounded-full bg-[#16100b]/94 border border-[#f0c97a]/55 text-xs font-medium text-[#fdf7ea] shadow-xl backdrop-blur-md flex items-center gap-2 max-w-[92vw]"
        >
          <Compass className="w-3.5 h-3.5 text-[#f0c97a] shrink-0" />
          <span className="truncate">{toastText}</span>
        </div>
      )}

      {/* ====================================================================
          ZONE 3: 우측 전술 패널 (.tactical-panel)
         ==================================================================== */}
      <aside className="hidden lg:flex flex-col fixed top-[72px] right-4 z-20 w-[274px] max-h-[328px] rounded-2xl border border-[#d4a657]/35 bg-[#120d09]/88 backdrop-blur-md shadow-2xl overflow-hidden">
        {/* Panel Tabs */}
        <div className="grid grid-cols-2 border-b border-[#d4a657]/25 bg-[#1a130d]/85 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTacticalTab("realms")}
            className={`py-2.5 px-3 transition cursor-pointer ${
              tacticalTab === "realms"
                ? "text-[#f0c97a] border-b-2 border-[#f0c97a] bg-[#241a12]/70"
                : "text-[#b6a388] hover:text-[#f5efe3]"
            }`}
          >
            컴파즈 대륙 (6)
          </button>
          <button
            type="button"
            onClick={() => setTacticalTab("neighbors")}
            className={`py-2.5 px-3 transition cursor-pointer ${
              tacticalTab === "neighbors"
                ? "text-[#7ee0cb] border-b-2 border-[#48a894] bg-[#162724]/55"
                : "text-[#b6a388] hover:text-[#f5efe3]"
            }`}
          >
            출정 목적지
          </button>
        </div>

        {/* Panel Body */}
        <div className="slg-tactical-body flex-1 overflow-y-auto p-2.5 space-y-1.5">
          {tacticalTab === "realms" ? (
            SLG_GATE_REALMS.map((realm) => {
              const isSelected = realm.id === selectedRealmId;
              return (
                <button
                  key={realm.id}
                  type="button"
                  onClick={() => handleSelectRealm(realm)}
                  className={`w-full text-left px-3 py-2 rounded-xl border transition cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? "bg-[#261c13]/92 border-[#f0c97a]/70 text-[#fdf7ea]"
                      : "bg-[#19120c]/70 border-[#d4a657]/18 text-[#e2d4be] hover:border-[#d4a657]/45"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-display text-xs font-bold truncate">{realm.name}</div>
                    <div className="text-[10px] font-mono text-[#a9967b] truncate mt-0.5">
                      {realm.coords} · {realm.subject}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${
                      realm.status === "hub"
                        ? "bg-[#d4a657]/20 text-[#f0c97a] border-[#d4a657]/45"
                        : realm.status === "connected"
                          ? "bg-[#2d6a5e]/30 text-[#7ee0cb] border-[#48a894]/45"
                          : "bg-[#2a2017] text-[#c8b89f] border-[#d4a657]/25"
                    }`}
                  >
                    {realm.statusLabel}
                  </span>
                </button>
              );
            })
          ) : (
            <div className="space-y-2 p-0.5">
              <p className="text-[11px] leading-relaxed text-[#c8b89f] px-1">
                로그인 통과 후 바로 이동할 <span className="text-[#7ee0cb] font-semibold">출정 목적지</span>를
                미리 선택해 둘 수 있습니다.
              </p>
              {SLG_GATE_REALMS.filter((r) => r.id !== "git").map((realm) => {
                const isTarget = targetNextPath === realm.url;
                return (
                  <button
                    key={realm.id}
                    type="button"
                    onClick={() => handleSelectPostLoginDestination(realm)}
                    className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition cursor-pointer ${
                      isTarget
                        ? "border-[#7ee0cb]/75 bg-[#152d28]/90 text-[#fdf7ea]"
                        : "border-[#48a894]/28 bg-[#142320]/65 hover:border-[#7ee0cb]/55 text-[#e6d9c4]"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold truncate">
                        {realm.id === "portal" ? "메인 세계 지도 (기본)" : realm.name}
                      </div>
                      <div className="text-[10px] text-[#8cc8bb] truncate">
                        {realm.subject}
                      </div>
                    </div>
                    {isTarget ? (
                      <CheckCircle2 className="w-4 h-4 text-[#7ee0cb] shrink-0" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#a9967b] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* ====================================================================
          ZONE 4: 좌하단 투명 누끼 멘토 + 다크 대화/통합 로그인 창 (.dialogue-layer)
         ==================================================================== */}
      <main className="relative z-20 flex-1 flex flex-col justify-end px-3 sm:px-5 pt-4 pb-20 lg:pb-[74px] pointer-events-none">
        {!mapExpanded ? (
          <div className="w-full max-w-[1160px] mx-auto relative flex items-end pointer-events-auto">
            {/* Left Transparent Cutout Mentor Standing Organically Above Dialogue Box */}
            <div
              className="hidden lg:block absolute -left-2 xl:left-0 bottom-0 w-[236px] xl:w-[266px] h-[318px] xl:h-[354px] pointer-events-none z-20"
              aria-hidden="true"
            >
              <Image
                src={SLG_GATE_MENTOR.portrait}
                alt={`${SLG_GATE_MENTOR.name} ${SLG_GATE_MENTOR.title}`}
                width={540}
                height={720}
                priority
                className="slg-mentor-portrait w-full h-full"
              />
            </div>

            {/* Dark Espresso Dialogue & Unified Auth Console */}
            <section className="w-full lg:pl-[224px] xl:pl-[256px] rounded-2xl border border-[#d4a657]/45 bg-[#100c09]/92 backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.68)] relative overflow-hidden">
              {/* Subtle Brass Top Hairline Glow */}
              <div
                className="absolute inset-x-0 top-0 h-[2px] pointer-events-none"
                style={{
                  background:
                    "linear-gradient(90deg, transparent 0%, rgba(240,201,122,0.75) 35%, rgba(72,168,148,0.65) 75%, transparent 100%)",
                }}
              />

              <div className="p-4 sm:p-5 lg:py-4 lg:px-6 space-y-3.5 select-text">
                {/* Speaker Nameplate & Selected Realm Context Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#d4a657]/22">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-gradient-to-r from-[#8f6127] to-[#c99546] text-[#171009] font-display text-xs font-extrabold tracking-wide shadow-sm">
                      <Compass className="w-3.5 h-3.5" />
                      {SLG_GATE_MENTOR.name} · {SLG_GATE_MENTOR.title}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#1d1610] border border-[#d4a657]/28 text-[11px] text-[#e8dac2]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#57c2ac]" />
                      <span>{selectedRealm.name}</span>
                      <span className="text-[#8e7a60]">|</span>
                      <span className="text-[#f0c97a] font-semibold">
                        {isLogin ? "탐험가 로그인" : "신규 탐험가 등록"}
                      </span>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#162724]/85 border border-[#48a894]/38 text-[11px] font-medium text-[#8fe8d5]">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>인증 통과 후 세계 지도 해금</span>
                  </span>
                </div>

                {/* Concise SLG Dialogue Line */}
                <p className="text-xs sm:text-[13px] leading-relaxed text-[#efe5d4]">
                  {isLogin ? (
                    <>
                      “탐험가님,{" "}
                      <span className="slg-hl">{selectedRealm.name}</span>({selectedRealm.highlight})
                      방면 출정 관문이 열려 있습니다. {selectedRealm.briefing}”
                    </>
                  ) : (
                    <>
                      “처음 오셨군요.{" "}
                      <span className="slg-hl">단 하나의 통합 계정</span>을 등록하시면{" "}
                      {selectedRealm.name}을 포함한 모든 compazplay 영지와 서재 아카이브를 즉시
                      이용하실 수 있습니다.”
                    </>
                  )}
                </p>

                {/* Outcome / Status Strip (mandatory HTML hidden safety rule) */}
                <div
                  hidden={!hasOutcomeStrip}
                  className={`slg-outcome-strip rounded-xl px-3.5 py-2 text-xs flex items-start gap-2 border ${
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

                {/* Integrated Auth Decision & Credential Grid */}
                <div
                  className={`grid grid-cols-1 gap-4 items-stretch ${
                    oauthProviders.length > 0 ? "md:grid-cols-12" : ""
                  }`}
                >
                  {/* Left: OAuth Tactical Decision Passes */}
                  {oauthProviders.length > 0 && (
                    <div className="md:col-span-5 flex flex-col justify-between gap-2.5 md:pr-4 md:border-r md:border-[#d4a657]/20">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#b6a388]">
                          <span>소셜 빠른 출정</span>
                          <span className="text-[#7ee0cb]">원클릭 입장</span>
                        </div>
                        <div className="space-y-2">
                          {oauthProviders.map((provider, idx) => (
                            <button
                              key={provider}
                              type="button"
                              disabled={loading}
                              onClick={() => handleOAuth(provider)}
                              className="group w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border border-[#d4a657]/35 bg-[#1b140e]/90 hover:bg-[#261c14] hover:border-[#f0c97a] text-left transition cursor-pointer disabled:opacity-50"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="hidden sm:inline-flex w-5 h-5 rounded bg-[#2b2016] border border-[#d4a657]/40 text-[10px] font-mono font-bold text-[#f0c97a] items-center justify-center shrink-0">
                                  {idx + 1}
                                </span>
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
                                  <svg
                                    className="w-4 h-4 shrink-0"
                                    viewBox="0 0 24 24"
                                    aria-hidden="true"
                                  >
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
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-[#fdf7ea] truncate">
                                    {provider === "google" ? "Google 통합 출정" : "GitHub 탐험가 출정"}
                                  </div>
                                  <div className="text-[10px] text-[#a9967b] truncate">
                                    {provider === "google"
                                      ? "Google 계정으로 컴파즈 세계 입장"
                                      : "GitHub 계정으로 컴파즈 세계 입장"}
                                  </div>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-[#d4a657] group-hover:translate-x-0.5 transition shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="text-[11px] text-[#b6a388] pt-1">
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
                      </div>
                    </div>
                  )}

                  {/* Right: Email Credential Form */}
                  <form
                    ref={formRef}
                    onSubmit={handleEmailSubmit}
                    className={`${
                      oauthProviders.length > 0 ? "md:col-span-7" : "w-full"
                    } flex flex-col justify-between gap-3`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[#b6a388]">
                      <span>이메일 서신 인증</span>
                      <span className="text-[#f0c97a]">
                        {isLogin ? "CREDENTIAL GATE" : "NEW REGISTRY"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label
                          htmlFor="email"
                          className="block text-[11px] font-semibold text-[#dfd0b8] mb-1"
                        >
                          이메일
                        </label>
                        <input
                          ref={emailInputRef}
                          id="email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="explorer@compazplay.com"
                          className="w-full px-3 py-2 rounded-xl border border-[#d4a657]/32 bg-[#1a130e] text-[#fdf7ea] placeholder:text-[#84725b] text-xs sm:text-sm focus:outline-none focus:border-[#f0c97a] transition"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="password"
                          className="block text-[11px] font-semibold text-[#dfd0b8] mb-1"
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
                          className="w-full px-3 py-2 rounded-xl border border-[#d4a657]/32 bg-[#1a130e] text-[#fdf7ea] placeholder:text-[#84725b] text-xs sm:text-sm focus:outline-none focus:border-[#f0c97a] transition"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 min-w-[200px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#b58134] via-[#d4a657] to-[#c49141] hover:brightness-110 text-[#191109] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-md shadow-black/40 transition cursor-pointer disabled:opacity-50"
                      >
                        <KeyRound className="w-4 h-4" />
                        <span>
                          {loading
                            ? "인장 확인 중..."
                            : isLogin
                              ? "로그인하고 포털 출정하기"
                              : "통합 계정 등록하기"}
                        </span>
                        <ArrowRight className="w-4 h-4" />
                      </button>

                      {oauthProviders.length === 0 && (
                        <Link
                          href={switchModeHref}
                          className="text-xs text-[#f0c97a] font-semibold hover:underline"
                        >
                          {isLogin ? "회원가입" : "로그인"}
                        </Link>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            </section>
          </div>
        ) : (
          /* Compact Restore Pill when viewing the full tactical map */
          <div className="w-full flex justify-center pointer-events-auto">
            <button
              type="button"
              onClick={() => setMapExpanded(false)}
              className="px-5 py-2.5 rounded-full border border-[#f0c97a]/65 bg-[#140f0b]/92 hover:bg-[#221912] text-xs sm:text-sm font-display font-bold text-[#fdf7ea] shadow-2xl backdrop-blur-md inline-flex items-center gap-2 cursor-pointer transition"
            >
              <MessageSquareText className="w-4 h-4 text-[#f0c97a]" />
              <span>통합 로그인 관문 창 다시 열기</span>
            </button>
          </div>
        )}
      </main>

      {/* ====================================================================
          ZONE 5: 하단 전략 액션 독 (.hud-dock)
         ==================================================================== */}
      <nav
        aria-label="전략 관문 액션 독"
        className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 sm:gap-3 px-2 max-w-[96vw]"
      >
        {/* Left Circular Brass Button: 관문 */}
        <button
          type="button"
          onClick={() => {
            setActiveModal(null);
            setMapExpanded(false);
            window.setTimeout(() => emailInputRef.current?.focus(), 60);
          }}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#f0c97a] bg-gradient-to-b from-[#332415] to-[#1a120b] hover:brightness-115 text-[#f0c97a] shadow-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition shrink-0"
          title="로그인 관문 열기"
        >
          <KeyRound className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-none">관문</span>
        </button>

        {/* Center Tactical Bar */}
        <div className="flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 rounded-2xl border border-[#d4a657]/38 bg-[#120d09]/92 backdrop-blur-md shadow-2xl">
          <button
            type="button"
            onClick={() => setActiveModal("advisor")}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl hover:bg-[#241b13] text-[#efe4d0] text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#f0c97a]" />
            <span>조언자</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("realms")}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl hover:bg-[#241b13] text-[#efe4d0] text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <Layers className="w-3.5 h-3.5 text-[#f0c97a]" />
            <span>대륙 도감</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("security")}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl hover:bg-[#241b13] text-[#efe4d0] text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#7ee0cb]" />
            <span>세계 안내</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveModal("help")}
            className="px-2.5 sm:px-3.5 py-1.5 rounded-xl hover:bg-[#241b13] text-[#efe4d0] text-[11px] sm:text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#c8b89f]" />
            <span>안내</span>
          </button>
        </div>

        {/* Right Circular Patina Button: 출정 */}
        <button
          type="button"
          onClick={handleQuickDeployClick}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-[#7ee0cb] bg-gradient-to-b from-[#23544b] to-[#122b26] hover:brightness-115 text-[#aef6e6] shadow-xl flex flex-col items-center justify-center gap-0.5 cursor-pointer transition shrink-0"
          title="출정(로그인 진행)"
        >
          <Compass className="w-4 h-4" />
          <span className="text-[9px] font-bold leading-none">출정</span>
        </button>
      </nav>

      {/* ====================================================================
          SLG DOCK MODALS (조언자 / 연결 영지 / 보안·SSO / 안내)
         ==================================================================== */}
      {activeModal && (
        <div
          className="fixed inset-0 z-50 bg-black/72 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-2xl border border-[#d4a657]/45 bg-[#140f0b]/96 text-[#f5efe3] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#d4a657]/25 bg-[#1b140e] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#f0c97a]" />
                <h2 className="font-display text-base font-bold">
                  {activeModal === "advisor" && "관문 조언자 · 수석 항로관 세린"}
                  {activeModal === "realms" && "컴파즈 (CompaZ) 세계 대륙 (6)"}
                  {activeModal === "security" && "컴파즈 계정 · 활동 저장 안내"}
                  {activeModal === "help" && "관문 이용 안내 및 단축키"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1.5 rounded-lg hover:bg-[#2a2017] text-[#c8b89f] hover:text-[#fdf7ea] cursor-pointer"
                aria-label="모달 닫기"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="slg-modal-body flex-1 overflow-y-auto p-5 space-y-4 select-text">
              {activeModal === "advisor" && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                  <div className="sm:col-span-5 flex justify-center">
                    <div className="w-48 h-64 rounded-2xl bg-gradient-to-b from-[#251b12] to-[#130e0a] border border-[#d4a657]/30 overflow-hidden flex items-end justify-center pt-2">
                      <Image
                        src={SLG_GATE_MENTOR.portrait}
                        alt={SLG_GATE_MENTOR.name}
                        width={540}
                        height={720}
                        className="slg-mentor-portrait w-full h-full"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-3">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded text-[11px] font-mono bg-[#d4a657]/18 text-[#f0c97a] border border-[#d4a657]/35">
                        {SLG_GATE_MENTOR.affiliation}
                      </span>
                      <h3 className="font-display text-xl font-bold mt-2 text-[#fdf7ea]">
                        {SLG_GATE_MENTOR.name} · {SLG_GATE_MENTOR.title}
                      </h3>
                      <p className="text-xs text-[#7ee0cb] mt-0.5">{SLG_GATE_MENTOR.specialty}</p>
                    </div>
                    <blockquote className="pl-3 border-l-2 border-[#f0c97a] text-sm italic text-[#f0e4d0]">
                      “{SLG_GATE_MENTOR.quote}”
                    </blockquote>
                    <p className="text-xs leading-relaxed text-[#cbbba2]">{SLG_GATE_MENTOR.bio}</p>
                  </div>
                </div>
              )}

              {activeModal === "realms" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {SLG_GATE_REALMS.map((realm) => (
                    <div
                      key={realm.id}
                      className="p-3.5 rounded-xl border border-[#d4a657]/28 bg-[#1b140e]/90 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#fdf7ea]">
                          {realm.name}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#2d6a5e]/30 text-[#7ee0cb] border border-[#48a894]/40">
                          {realm.statusLabel}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-[#a9967b]">
                        {realm.regionLabel} · {realm.coords}
                      </div>
                      <p className="text-xs text-[#d6c8b2] leading-relaxed">{realm.briefing}</p>
                      <div className="pt-1 flex items-center justify-between text-[11px]">
                        <span className="text-[#f0c97a]">핵심 유물: {realm.deliverable}</span>
                        <button
                          type="button"
                          onClick={() => {
                            handleSelectRealm(realm);
                            setActiveModal(null);
                          }}
                          className="text-[#7ee0cb] font-semibold hover:underline cursor-pointer"
                        >
                          지도에서 보기 →
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {activeModal === "security" && (
                <div className="space-y-3">
                  {SLG_WORLD_GUIDES.map((pillar) => (
                    <div
                      key={pillar.code}
                      className="p-3.5 rounded-xl border border-[#48a894]/28 bg-[#15221f]/65 space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#2d6a5e]/45 text-[#8fe8d5]">
                          {pillar.code}
                        </span>
                        <h3 className="font-display text-sm font-bold text-[#fdf7ea]">
                          {pillar.title}
                        </h3>
                      </div>
                      <p className="text-xs font-medium text-[#e6d7be]">{pillar.summary}</p>
                      <p className="text-xs text-[#b8a78e] leading-relaxed">{pillar.detail}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeModal === "help" && (
                <div className="space-y-4 text-xs text-[#d9cbb5] leading-relaxed">
                  <div className="p-3.5 rounded-xl border border-[#d4a657]/25 bg-[#1b140e] space-y-2">
                    <h3 className="font-display text-sm font-bold text-[#f0c97a]">
                      빠른 로그인 및 출정 방법
                    </h3>
                    <ul className="list-disc pl-4 space-y-1">
                      <li>
                        좌측 <strong>소셜 빠른 출정(Google / GitHub)</strong>을 누르면 별도 비밀번호
                        없이 컴파즈(CompaZ) 세계에 바로 입장할 수 있습니다.
                      </li>
                      <li>
                        이메일과 비밀번호를 입력하면 상단 <strong>출정 준비</strong> 지표가
                        실시간으로 채워지며 바로 세계 지도로 이동할 수 있습니다.
                      </li>
                      <li>
                        배경 전술 지도의 6개 대륙 노드를 클릭하면 각 대륙의 학습 주제를
                        미리 확인할 수 있습니다.
                      </li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded-xl border border-[#d4a657]/25 bg-[#1b140e]">
                      <div className="font-mono text-xs font-bold text-[#f0c97a]">1 / 2</div>
                      <div className="mt-1 text-[11px] text-[#cbbba2]">
                        소셜 출정 패스 즉시 실행 (입력창 포커스 외)
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border border-[#d4a657]/25 bg-[#1b140e]">
                      <div className="font-mono text-xs font-bold text-[#f0c97a]">M</div>
                      <div className="mt-1 text-[11px] text-[#cbbba2]">
                        지도 크게 보기 / 관문 창 토글
                      </div>
                    </div>
                    <div className="p-3 rounded-xl border border-[#d4a657]/25 bg-[#1b140e]">
                      <div className="font-mono text-xs font-bold text-[#f0c97a]">Esc</div>
                      <div className="mt-1 text-[11px] text-[#cbbba2]">
                        열린 안내 모달 또는 지도 확대 닫기
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

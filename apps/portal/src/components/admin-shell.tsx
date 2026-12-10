"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Award,
  BookOpenCheck,
  Compass,
  Eye,
  Flag,
  Globe,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Network,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { CompassLogo } from "@/components/compass-logo";
import { enableUserTestMode } from "@/lib/view-mode";

interface AdminShellProps {
  isAdmin: boolean;
  isTeacher: boolean;
  userEmail: string;
  children: React.ReactNode;
}

interface NavItem {
  qaKey: string;
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
  exact?: boolean;
}

interface NavGroup {
  id: string;
  label: string;
  items: readonly NavItem[];
}

const ADMIN_NAV_GROUPS: readonly NavGroup[] = [
  {
    id: "ops",
    label: "관제 · 소통",
    items: [
      { qaKey: "dashboard", href: "/admin", label: "통합 관제 홈", icon: LayoutDashboard, exact: true },
      { qaKey: "community", href: "/admin/community", label: "공지사항 · Q&A", icon: MessageSquare },
    ],
  },
  {
    id: "members",
    label: "원정대 · 회원",
    items: [
      { qaKey: "classes", href: "/admin/classes", label: "원정대 · 정찰대", icon: Flag },
      { qaKey: "users", href: "/admin/users", label: "회원 · 권한", icon: Users },
      { qaKey: "trainees", href: "/admin/trainees", label: "교육생 관제", icon: Activity },
    ],
  },
  {
    id: "cms",
    label: "행성 · 대륙 CMS",
    items: [
      { qaKey: "realms", href: "/admin/realms", label: "행성 · 대륙 통제", icon: SlidersHorizontal, adminOnly: true },
      { qaKey: "content", href: "/admin/content", label: "콘텐츠 CMS", icon: BookOpenCheck, adminOnly: true },
      { qaKey: "ping9", href: "/admin/ping9", label: "Ping9 과제 · 레슨", icon: Network },
      { qaKey: "sites", href: "/admin/sites", label: "사이트 · 접속 로그", icon: Globe, adminOnly: true },
    ],
  },
  {
    id: "guild",
    label: "길드 · 인증 · 랭킹",
    items: [
      { qaKey: "roadmaps", href: "/admin/roadmaps", label: "로드맵 · 길드 인증", icon: Award },
      { qaKey: "ranking", href: "/admin/ranking", label: "개인 · 길드 랭킹", icon: Trophy },
    ],
  },
  {
    id: "system",
    label: "시스템 · 운영",
    items: [
      { qaKey: "audit", href: "/admin/audit", label: "감사 · 권한", icon: ShieldCheck, adminOnly: true },
    ],
  },
];

export function AdminShell({
  isAdmin,
  isTeacher,
  userEmail,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleGroups = ADMIN_NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.adminOnly || isAdmin),
  })).filter((group) => group.items.length > 0);
  const roleLabel = isAdmin ? "총괄 관리자" : isTeacher ? "원정대장 (강사)" : "스태프";

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const handleEnterUserTestMode = () => {
    enableUserTestMode();
    window.location.assign("/");
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <CompassLogo className="w-7 h-7" />
          <div className="leading-tight">
            <div className="font-display text-sm font-bold">컴파즈 통합 관리자</div>
            <div className="text-[11px] text-[var(--fg-muted)]">{roleLabel}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-qa="ui-admin-01-student-preview"
            onClick={handleEnterUserTestMode}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-500/45 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-500 hover:bg-amber-500/20 cursor-pointer"
            title="일반 학생 시점으로 포털·실습 앱 테스트"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>사용자 모드 테스트</span>
          </button>
          <Link
            href="/"
            data-qa="ui-admin-02-portal-keep"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--primary)]"
          >
            <Compass className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>성해 지도</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-strong)] p-1.5"
            aria-label="관리자 메뉴 열기"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside
        data-qa="zone-admin-01-sidebar"
        className={`${
          mobileOpen ? "block" : "hidden"
        } lg:block w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface)] flex flex-col`}
      >
        <div className="hidden lg:flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-4">
          <CompassLogo className="w-8 h-8 shrink-0" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold truncate">컴파즈 통합 관리자</div>
            <div className="text-[11px] text-[var(--fg-muted)] truncate">{userEmail}</div>
          </div>
        </div>

        <div className="px-3 pt-3 pb-1 hidden lg:flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            {roleLabel}
          </span>
          <Link
            href="/"
            data-qa="ui-admin-02-portal-keep"
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:text-[var(--primary)]"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>성해 지도 →</span>
          </Link>
        </div>

        <div className="px-3 pt-2 hidden lg:block">
          <button
            type="button"
            data-qa="ui-admin-01-student-preview"
            onClick={handleEnterUserTestMode}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-500/45 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-500 transition hover:bg-amber-500/20 cursor-pointer"
            title="일반 학생 시점으로 포털·실습 앱 테스트"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>사용자 모드 테스트</span>
          </button>
        </div>

        <nav className="p-2.5 space-y-3 flex-1 overflow-y-auto" aria-label="통합 관리자 메뉴">
          {visibleGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              <div className="px-3 pt-1 pb-0.5 text-[10.5px] font-bold tracking-wider text-[var(--fg-muted)]">
                {group.label}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    data-qa={`ui-admin-nav-${item.qaKey}`}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? "border border-[var(--primary)] bg-[var(--primary)]/12 text-[var(--primary)]"
                        : "border border-transparent text-[var(--fg-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--fg)]"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}

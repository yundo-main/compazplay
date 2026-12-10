import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Compass,
  Flag,
  Globe,
  Lock,
  MessageSquare,
  Network,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
  Users,
} from "lucide-react";
import {
  getAdminAuditActionLabel,
  loadAdminAuditLogs,
  type AdminAuditOverviewResult,
} from "@/lib/admin/audit";
import { getAdminSessionContext } from "@/lib/admin/session";
import { loadAdminCmsOverview } from "@/lib/cms/server";
import { computeCmsOverviewStats, type CmsOverviewResult } from "@/lib/cms/types";
import { REALM_ORDER } from "@/lib/explorer-world";
import { mergePortalSites, type PortalSite } from "@/lib/portal-types";
import { buildEffectiveRealmRows, type RealmConfigRow } from "@/lib/realm-control";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface QuickActionItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  metric: string;
  desc: string;
  adminOnly?: boolean;
}

interface ActionGroup {
  id: string;
  title: string;
  subtitle: string;
  items: QuickActionItem[];
}

function readSettledCount(
  result: PromiseSettledResult<{ count: number | null; error: unknown }>,
): number {
  if (result.status !== "fulfilled" || result.value.error) return 0;
  return result.value.count ?? 0;
}

function readSettledLength(
  result: PromiseSettledResult<{ data: unknown; error?: unknown }>,
): number {
  if (result.status !== "fulfilled" || result.value.error) return 0;
  return Array.isArray(result.value.data) ? result.value.data.length : 0;
}

export default async function UnifiedAdminOverviewPage() {
  const { isAdmin, supabaseConfigured } = await getAdminSessionContext();

  let userCount = 0;
  let classCount = 0;
  let scoutPartyCount = 0;
  let guildMembershipCount = 0;
  let artisanCount = 0;
  let dbRealmRows: RealmConfigRow[] = [];
  let dbSites: PortalSite[] = [];
  let pendingStudents = 0;
  let pendingTeachers = 0;
  let noticeCount = 0;
  let qnaCount = 0;
  let cmsOverview: CmsOverviewResult = {
    items: [],
    migrationReady: false,
    stats: computeCmsOverviewStats([]),
  };
  let auditOverview: AdminAuditOverviewResult = {
    logs: [],
    migrationReady: false,
  };

  if (supabaseConfigured) {
    try {
      const supabase = await createClient();

      const [
        usersRes,
        classesRes,
        scoutPartiesRes,
        guildMembersRes,
        artisansRes,
        realmsRes,
        studentReqRes,
        teacherReqRes,
        noticesRes,
        qnaRes,
        sitesRes,
        cmsRes,
        auditRes,
      ] = await Promise.allSettled([
        isAdmin ? supabase.rpc("admin_users") : Promise.resolve({ data: [], error: null }),
        supabase.from("classes").select("id", { count: "exact", head: true }),
        supabase.from("portal_scout_parties").select("id", { count: "exact", head: true }),
        supabase.from("portal_guild_memberships").select("id", { count: "exact", head: true }),
        supabase
          .from("portal_guild_memberships")
          .select("id", { count: "exact", head: true })
          .eq("rank", "artisan"),
        supabase
          .from("portal_realm_configs")
          .select(
            "realm_key, status, access_policy, display_name, subtitle, notice_banner, direct_site_url, open_at, close_at, sort_order",
          ),
        supabase.rpc("pending_student_requests"),
        isAdmin
          ? supabase.rpc("pending_teacher_requests")
          : Promise.resolve({ data: [], error: null }),
        supabase.from("notices").select("id", { count: "exact", head: true }),
        supabase.from("qna_posts").select("id", { count: "exact", head: true }),
        supabase
          .from("portal_sites")
          .select(
            "id, slug, title, description, url, category, badge, visibility, auth_mode, sort_order, is_active",
          ),
        loadAdminCmsOverview(supabase),
        isAdmin
          ? loadAdminAuditLogs(supabase, { limit: 5 })
          : Promise.resolve({ logs: [], migrationReady: false }),
      ]);

      userCount = readSettledLength(usersRes);
      classCount = readSettledCount(classesRes);
      scoutPartyCount = readSettledCount(scoutPartiesRes);
      guildMembershipCount = readSettledCount(guildMembersRes);
      artisanCount = readSettledCount(artisansRes);
      if (realmsRes.status === "fulfilled" && !realmsRes.value.error && Array.isArray(realmsRes.value.data)) {
        dbRealmRows = realmsRes.value.data as RealmConfigRow[];
      }
      pendingStudents = readSettledLength(studentReqRes);
      pendingTeachers = readSettledLength(teacherReqRes);
      noticeCount = readSettledCount(noticesRes);
      qnaCount = readSettledCount(qnaRes);
      if (sitesRes.status === "fulfilled" && !sitesRes.value.error && Array.isArray(sitesRes.value.data)) {
        dbSites = sitesRes.value.data as PortalSite[];
      }
      if (cmsRes.status === "fulfilled") {
        cmsOverview = cmsRes.value;
      }
      if (auditRes.status === "fulfilled") {
        auditOverview = auditRes.value;
      }
    } catch {
      // Fallback-First: keep safe builtin/zero defaults if Supabase is temporarily unavailable
    }
  }

  // Fallback-First: merge builtin catalog + DB overrides so Admin KPIs match the learner portal
  const effectiveRealms = buildEffectiveRealmRows({
    is_admin: false,
    realms: dbRealmRows,
    units: [],
  });
  const continentKeySet = new Set<string>(REALM_ORDER);
  const totalContinentCount = REALM_ORDER.length;
  const openContinentCount = effectiveRealms.filter(
    (r) => continentKeySet.has(r.realm_key) && (r.status === "open" || r.status === "beta"),
  ).length;
  const openRealmCount = effectiveRealms.filter(
    (r) => r.status === "open" || r.status === "beta",
  ).length;
  const restrictedRealmCount = effectiveRealms.filter(
    (r) => r.status === "locked" || r.status === "hidden" || r.status === "coming_soon",
  ).length;
  const activeSiteCount = mergePortalSites(dbSites).filter((s) => s.is_active).length;

  const kpiCards: Array<{
    label: string;
    value: string;
    sub: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
    qaId?: string;
  }> = [
    {
      label: isAdmin ? "통합 회원" : "승인 대기",
      value: isAdmin ? `${userCount}명` : `${pendingStudents}건`,
      sub:
        pendingStudents + pendingTeachers > 0
          ? `미승인 요청 ${pendingStudents + pendingTeachers}건`
          : "가입 자동 승인 정상 운영",
      icon: Users,
      accent: "text-[var(--primary)]",
    },
    {
      label: "원정대 · 정찰대",
      value: `${classCount}반 · ${scoutPartyCount}팀`,
      sub: `운영 반 ${classCount}개 · 정찰대 ${scoutPartyCount}개`,
      icon: Flag,
      accent: "text-[var(--primary)]",
    },
    {
      label: "길드 등록 · 장인 인증",
      value: `${guildMembershipCount}명 · ${artisanCount}명`,
      sub: `길드 소속 ${guildMembershipCount}명 · 장인 ${artisanCount}명`,
      icon: Award,
      accent: "text-[var(--patina)]",
    },
    {
      label: "개방 대륙 · 운영 권역",
      value: `${openContinentCount}/${totalContinentCount} 대륙`,
      sub: `운영 권역 ${openRealmCount}개 · 활성 사이트 ${activeSiteCount}개`,
      icon: Compass,
      accent: "text-[var(--patina)]",
    },
    ...(isAdmin
      ? [
          {
            label: "CMS 발행 현황",
            value: `배포 ${cmsOverview.stats.published} · 초안 ${cmsOverview.stats.draft}`,
            sub: cmsOverview.migrationReady
              ? `총 등록 콘텐츠 ${cmsOverview.stats.total}건`
              : "019 CMS 마이그레이션 대기 중",
            icon: BookOpenCheck,
            accent: "text-[var(--primary)]",
            qaId: "ui-admin-04-cms-kpi",
          },
        ]
      : []),
  ];

  const actionGroups: ActionGroup[] = [
    {
      id: "ops",
      title: "관제 · 소통",
      subtitle: "전체/반별 공지 발행 및 학습자 Q&A 응답을 관리합니다.",
      items: [
        {
          href: "/admin/community",
          icon: MessageSquare,
          title: "공지사항 · Q&A",
          metric: `공지 ${noticeCount} · Q&A ${qnaCount}`,
          desc: "전체·반별·교사용 공지 작성 및 학습자 질문 답변 처리",
        },
      ],
    },
    {
      id: "members",
      title: "원정대 · 회원",
      subtitle: "반·정찰대 운영, 회원 권한, 실시간 교육생 진도를 관제합니다.",
      items: [
        {
          href: "/admin/classes",
          icon: Flag,
          title: "원정대 · 정찰대",
          metric: `${classCount}반 · ${scoutPartyCount}정찰대`,
          desc: "반 생성·초대코드, 정찰대 편성, Ping9 진도표와 막힘 통계 분석",
        },
        {
          href: "/admin/users",
          icon: Users,
          title: "회원 · 권한",
          metric: isAdmin ? `${userCount}명` : `대기 ${pendingStudents}건`,
          desc: "통합 회원 역할(관리자/교사/학생) 변경, 표시 이름 및 탈퇴 관리",
        },
        {
          href: "/admin/trainees",
          icon: Activity,
          title: "교육생 관제",
          metric: "실시간 현황",
          desc: "지연·막힘·미활동 탐험가 모니터링 및 행성·대륙별 진도 확인",
        },
      ],
    },
    {
      id: "cms",
      title: "행성 · 대륙 CMS",
      subtitle: "컴파즈 성해 7행성 권역 공개 정책, 콘텐츠 CMS 및 외부 교육 사이트를 제어합니다.",
      items: [
        {
          href: "/admin/realms",
          icon: SlidersHorizontal,
          title: "행성 · 대륙 통제",
          metric: `개방 ${openContinentCount}/${totalContinentCount} · ${openRealmCount}권역`,
          desc: "7행성·16대 대륙 공개 상태, 반별 접근 제한, 세부 챕터/미션 제어",
          adminOnly: true,
        },
        {
          href: "/admin/content",
          icon: BookOpenCheck,
          title: "콘텐츠 CMS 스튜디오",
          metric: `배포 ${cmsOverview.stats.published} · 초안 ${cmsOverview.stats.draft}`,
          desc: "SLG 스테이지·심화 도감·실습 퀘스트·권역 브리핑 초안 편집 및 버전 배포/롤백",
          adminOnly: true,
        },
        {
          href: "/admin/ping9",
          icon: Network,
          title: "Ping9 과제 · 레슨",
          metric: "77개 레슨",
          desc: "반별 과제 발행(마감일 설정) 및 트랙·단원별 반 노출 제어",
        },
        {
          href: "/admin/sites",
          icon: Globe,
          title: "사이트 · 접속 로그",
          metric: `${activeSiteCount}개 활성`,
          desc: "포털 연결 교육 사이트 등록·비활성화 및 최근 접속 로그 조회",
          adminOnly: true,
        },
      ],
    },
    {
      id: "guild",
      title: "길드 · 인증 · 랭킹",
      subtitle: "생츄어리 로드맵 배정, 장인 인증 발급, 개인·길드 랭킹을 운영합니다.",
      items: [
        {
          href: "/admin/roadmaps",
          icon: Award,
          title: "로드맵 · 길드 인증",
          metric: `길드 ${guildMembershipCount} · 장인 ${artisanCount}`,
          desc: "대륙 학습 로드맵 배정, 단계 피드백 및 장인·마스터 인증 발급",
        },
        {
          href: "/admin/ranking",
          icon: Trophy,
          title: "개인 · 길드 랭킹",
          metric: "성해 랭킹",
          desc: "탐험가 XP·연속 학습·길드 기여도 현황 및 시즌 집계 확인",
        },
      ],
    },
  ];

  const visibleGroups = actionGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.adminOnly || isAdmin),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <main
      data-qa="scr-admin-01-dashboard"
      className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>UNIFIED ADMIN CONSOLE</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold break-keep">
            컴파즈 통합 관리자 관제실
          </h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            컴파즈 성해 7행성·권역 통제, 콘텐츠 CMS, 원정대·정찰대, 길드 인증, Ping9 과제·공지·Q&amp;A를 한곳에서 통합 관제합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdmin && (
            <Link
              href="/admin/content"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[var(--primary-hover)]"
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              <span>콘텐츠 CMS 스튜디오</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
          {(pendingStudents > 0 || pendingTeachers > 0) && (
            <Link
              href="/admin/users"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--primary)] bg-[var(--primary)]/12 px-3.5 py-2 text-xs font-bold text-[var(--primary)] hover:bg-[var(--primary)]/20"
            >
              <span>
                미승인 요청 {pendingStudents + pendingTeachers}건 처리하기
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </header>

      {/* Operational Alert Strip */}
      {isAdmin && (
        <section
          aria-label="운영 경보 스트립"
          data-qa="ui-admin-03-alert-strip"
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-display font-bold text-[var(--fg)]">운영 경보</span>

            <Link
              href="/admin/content"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                cmsOverview.stats.draft > 0
                  ? "border-amber-500/45 bg-amber-500/10 text-amber-700 dark:text-amber-400 hover:bg-amber-500/20"
                  : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)] hover:border-[var(--primary)]"
              }`}
            >
              <BookOpenCheck className="h-3.5 w-3.5" />
              <span className="tabular-nums">CMS 초안 대기 {cmsOverview.stats.draft}건</span>
            </Link>

            <Link
              href="/admin/realms"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--fg-muted)] hover:border-[var(--primary)]"
            >
              <Lock className="h-3.5 w-3.5 text-[var(--primary)]" />
              <span className="tabular-nums">비공개 · 잠금 권역 {restrictedRealmCount}개</span>
            </Link>

            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                cmsOverview.migrationReady
                  ? "border-[var(--patina)]/45 bg-[var(--patina)]/10 text-[var(--patina)]"
                  : "border-amber-500/45 bg-amber-500/10 text-amber-700 dark:text-amber-400"
              }`}
            >
              {cmsOverview.migrationReady ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>019 CMS DB 정상 연동</span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>019 CMS 마이그레이션 미적용 (Fallback)</span>
                </>
              )}
            </span>
          </div>

          <Link
            href="/admin/content"
            className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
          >
            <span>CMS 관리 바로가기</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      )}

      {/* KPI Summary Strip */}
      <section
        aria-label="컴파즈 성해 핵심 지표"
        className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 ${
          kpiCards.length >= 5 ? "xl:grid-cols-5" : "xl:grid-cols-4"
        }`}
      >
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              data-qa={kpi.qaId}
              className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[var(--fg-muted)]">
                  {kpi.label}
                </span>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] ${kpi.accent}`}
                >
                  <Icon className="w-4 h-4" />
                </span>
              </div>
              <div className="font-display text-lg font-bold tabular-nums text-[var(--fg)]">
                {kpi.value}
              </div>
              <div className="text-[11px] text-[var(--fg-muted)]">{kpi.sub}</div>
            </div>
          );
        })}
      </section>

      {/* 4대 업무 그룹별 퀵 액션 카드 */}
      <section aria-label="업무 그룹별 빠른 이동" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {visibleGroups.map((group) => (
          <div
            key={group.id}
            className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-3.5"
          >
            <div className="border-b border-[var(--border)] pb-2.5">
              <h2 className="font-display text-base font-bold text-[var(--fg)]">
                {group.title}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
                {group.subtitle}
              </p>
            </div>

            <div className="space-y-2.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 p-3.5 transition hover:border-[var(--primary)] hover:bg-[var(--surface-subtle)]/70"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--primary)]">
                        <Icon className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-bold text-[var(--fg)] group-hover:text-[var(--primary)]">
                            {item.title}
                          </span>
                          <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[10.5px] font-bold tabular-nums text-[var(--fg)]">
                            {item.metric}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="w-4 h-4 shrink-0 mt-1 text-[var(--fg-muted)] transition group-hover:text-[var(--primary)]" />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </section>
      {/* 최근 운영 감사 로그 피드 */}
      {isAdmin && (
        <section
          aria-label="최근 운영 감사 로그"
          className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
            <div className="flex items-center gap-2">
              <ScrollText className="h-4 w-4 text-[var(--primary)]" />
              <div>
                <h2 className="font-display text-base font-bold text-[var(--fg)]">
                  최근 운영 감사 로그
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  CMS 배포, 권역 설정 변경, 관리자 권한 부여 이력을 최신순으로 확인합니다.
                </p>
              </div>
            </div>
            <Link
              href="/admin/audit"
              className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)] hover:underline"
            >
              <span>전체 보기 →</span>
            </Link>
          </div>

          {!auditOverview.migrationReady ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/60 px-4 py-3 text-xs text-[var(--fg-muted)]">
              020 감사 로그 마이그레이션 대기 중입니다. 적용 완료 후 운영 변경 이력이 자동으로 표시됩니다.
            </div>
          ) : auditOverview.logs.length === 0 ? (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/60 px-4 py-4 text-xs text-[var(--fg-muted)]">
              아직 기록된 운영 감사 로그가 없습니다. CMS 저장·배포나 권역 설정 변경 시 자동 기록됩니다.
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg)]/60">
              {auditOverview.logs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--primary)]">
                      {getAdminAuditActionLabel(log.action)}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--fg-muted)]">
                      {log.target_key}
                    </span>
                    {log.summary && (
                      <span className="text-[var(--fg)] truncate max-w-md">
                        {log.summary}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 text-[11px] text-[var(--fg-muted)] whitespace-nowrap">
                    <span>{log.actor_email || "관리자"}</span>
                    <span className="font-mono tabular-nums">
                      {new Intl.DateTimeFormat("ko-KR", {
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                      }).format(new Date(log.created_at))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}

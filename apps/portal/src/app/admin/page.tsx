import Link from "next/link";
import {
  Activity,
  ArrowUpRight,
  Award,
  BookOpen,
  Globe,
  MessageSquare,
  Network,
  ShieldCheck,
  Users,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function UnifiedAdminOverviewPage() {
  const configured = isSupabaseConfigured();

  let userCount = 0;
  let classCount = 0;
  let pendingStudents = 0;
  let pendingTeachers = 0;
  let noticeCount = 0;
  let qnaCount = 0;
  let activeSiteCount = 0;
  let isAdmin = true;

  if (configured) {
    const supabase = await createClient();
    const { data: adminFlag } = await supabase.rpc("is_admin");
    isAdmin = Boolean(adminFlag);

    const [
      usersRes,
      classesRes,
      studentReqRes,
      teacherReqRes,
      noticesRes,
      qnaRes,
      sitesRes,
    ] = await Promise.all([
      isAdmin ? supabase.rpc("admin_users") : Promise.resolve({ data: [] }),
      supabase.from("classes").select("id", { count: "exact", head: true }),
      supabase.rpc("pending_student_requests"),
      isAdmin ? supabase.rpc("pending_teacher_requests") : Promise.resolve({ data: [] }),
      supabase.from("notices").select("id", { count: "exact", head: true }),
      supabase.from("qna_posts").select("id", { count: "exact", head: true }),
      supabase.from("portal_sites").select("id", { count: "exact", head: true }).eq("is_active", true),
    ]);

    userCount = Array.isArray(usersRes.data) ? usersRes.data.length : 0;
    classCount = classesRes.count ?? 0;
    pendingStudents = Array.isArray(studentReqRes.data) ? studentReqRes.data.length : 0;
    pendingTeachers = Array.isArray(teacherReqRes.data) ? teacherReqRes.data.length : 0;
    noticeCount = noticesRes.count ?? 0;
    qnaCount = qnaRes.count ?? 0;
    activeSiteCount = sitesRes.count ?? 0;
  }

  const cards = [
    {
      href: "/admin/users",
      icon: Users,
      title: "사용자 · 권한 · 승인",
      metric: isAdmin ? `${userCount}명` : `대기 ${pendingStudents}건`,
      desc: "Ping9·포털 통합 회원, 역할(관리자/교사/학생) 변경, 가입 승인 및 유예 탈퇴 관리",
    },
    {
      href: "/admin/classes",
      icon: BookOpen,
      title: "반 · 진도 매트릭스",
      metric: `${classCount}개 반`,
      desc: "반 생성·초대코드, 교사/학생 배정, Ping9 레슨별 진도표와 막힘 통계 분석",
    },
    {
      href: "/admin/ping9",
      icon: Network,
      title: "Ping9 과제 · 레슨 노출",
      metric: "77개 레슨",
      desc: "반별 과제 발행(마감일 설정) 및 트랙·단원별 반 노출 제어",
    },
    {
      href: "/admin/trainees",
      icon: Activity,
      title: "전 대륙 교육생 관제",
      metric: "실시간 현황",
      desc: "지연·막힘·미활동 탐험가 모니터링 및 섹터별 진도 확인",
    },
    {
      href: "/admin/roadmaps",
      icon: Award,
      title: "로드맵 · 길드 인증",
      metric: "생츄어리",
      desc: "대륙 학습 로드맵 배정, 단계 피드백 및 장인·마스터 인증 발급",
    },
    {
      href: "/admin/community",
      icon: MessageSquare,
      title: "공지사항 · Q&A",
      metric: `공지 ${noticeCount} · Q&A ${qnaCount}`,
      desc: "전체/반별/교사용 공지 발행 및 학습자 Q&A 답변 관리",
    },
    ...(isAdmin
      ? [
          {
            href: "/admin/sites",
            icon: Globe,
            title: "연결 사이트 · 접속 로그",
            metric: `${activeSiteCount}개 활성`,
            desc: "포털 연결 교육 사이트 등록/비활성화 및 최근 접속 로그 조회",
          },
        ]
      : []),
  ];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--primary)]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>UNIFIED ADMIN CONSOLE</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold">
            컴파즈 통합 관리자 관제실
          </h1>
          <p className="mt-1 text-xs text-[var(--fg-muted)]">
            포털 사이트·로드맵과 Ping9 사용자·반·진도표·과제·레슨 노출·공지·Q&amp;A를 한곳에서 통합 관리합니다.
          </p>
        </div>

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
      </header>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.href}
              href={card.href}
              className="group rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-5 flex flex-col justify-between gap-3 transition hover:border-[var(--primary)] hover:shadow-md"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--primary)]">
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[var(--fg)]">
                    {card.metric}
                  </span>
                </div>
                <h2 className="font-display text-base font-bold group-hover:text-[var(--primary)]">
                  {card.title}
                </h2>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                  {card.desc}
                </p>
              </div>
              <div className="inline-flex items-center gap-1 text-xs font-bold text-[var(--primary)]">
                <span>열기</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </div>
            </Link>
          );
        })}
      </section>
    </main>
  );
}

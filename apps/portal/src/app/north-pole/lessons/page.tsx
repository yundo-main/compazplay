import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GitLessonsClient } from "@/components/git-lessons-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "북극 Git 보관소 · Tier C 17레슨 실습 | 컴파즈",
  description:
    "북극 Git 보관소 5대 단원 · 17문항(퀴즈 · 의사결정 · 디버그 · 원정 빌드) Tier C 자동 채점 인터랙티브 레슨입니다.",
};

export default async function NorthPoleGitLessonsPage() {
  if (!isSupabaseConfigured()) {
    return <GitLessonsClient userEmail="explorer@compazplay.com" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fnorth-pole%2Flessons");
  }

  await enforcePortalApproval(supabase);

  return (
    <GitLessonsClient userEmail={user.email ?? "explorer@compazplay.com"} />
  );
}

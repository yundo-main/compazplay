import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArcticGitWorkbenchClient } from "@/components/slg-quiz-workbench";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "북극 Git 보관소 · 응답식 Git 워크벤치 | 컴파즈",
  description:
    "실시간 Git 4영역 상태 흐름, 커밋 DAG 목표 노드, 블록 조립/터미널 하이브리드 입력, 오답 안전 시뮬레이션과 1클릭 Undo를 지원하는 북극 Git 보관소 응답식 퀴즈 워크벤치입니다.",
};

export default async function NorthPoleWorkbenchPage() {
  if (!isSupabaseConfigured()) {
    return <ArcticGitWorkbenchClient userEmail="explorer@compazplay.com" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fnorth-pole%2Fworkbench");
  }

  await enforcePortalApproval(supabase);

  return (
    <ArcticGitWorkbenchClient
      userEmail={user.email ?? "explorer@compazplay.com"}
    />
  );
}

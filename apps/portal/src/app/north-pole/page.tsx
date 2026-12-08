import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NorthPoleTestClient } from "@/components/north-pole-test-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "북극 Git 보관소 · 테스트 UI | 컴파즈",
  description:
    "아스키아 해 최북단 북극 Git 보관소(빙하 서고)의 인터랙티브 Git 커밋·브랜치 항로 시뮬레이터 테스트 UI입니다.",
};

export default async function NorthPoleTestPage() {
  if (!isSupabaseConfigured()) {
    return <NorthPoleTestClient userEmail="explorer@compazplay.com" />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fnorth-pole");
  }

  await enforcePortalApproval(supabase);

  return (
    <NorthPoleTestClient
      userEmail={user.email ?? "explorer@compazplay.com"}
    />
  );
}

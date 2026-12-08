import type { Metadata } from "next";
import { MusterHallClient } from "@/components/muster-hall-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "아스트롤라베 집결소 · 원정대 (Muster Hall) | compazplay",
  description:
    "아스트롤라베 환성 안의 집결소. 집결 코드로 공식 학습 원정대(반)에 합류하고, 원정대 깃발·공동 목표 문장·원정 일지를 확인합니다.",
};

export default async function MusterHallPage() {
  if (!isSupabaseConfigured()) {
    return (
      <MusterHallClient
        displayName="탐험가 (미리보기)"
        userEmail="explorer@compazplay.com"
        isAdmin={false}
        isTeacher={false}
        isAuthenticated={false}
        supabaseConfigured={false}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <MusterHallClient
        displayName="방문 탐험가"
        userEmail="guest@compazplay.com"
        isAdmin={false}
        isTeacher={false}
        isAuthenticated={false}
        supabaseConfigured={true}
      />
    );
  }

  await enforcePortalApproval(supabase);

  const [adminRes, teacherRes, profileRes] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("is_teacher"),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const isAdmin = !adminRes.error && Boolean(adminRes.data);
  const isTeacher = !teacherRes.error && Boolean(teacherRes.data);

  const rawDisplayName =
    (!profileRes.error && profileRes.data?.display_name) ||
    (typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : null) ||
    (typeof user.user_metadata?.name === "string"
      ? user.user_metadata.name
      : null) ||
    (user.email ? user.email.split("@")[0] : null) ||
    "탐험가";

  return (
    <MusterHallClient
      displayName={rawDisplayName}
      userEmail={user.email ?? "explorer@compazplay.com"}
      isAdmin={isAdmin}
      isTeacher={isTeacher}
      isAuthenticated={true}
      supabaseConfigured={true}
    />
  );
}

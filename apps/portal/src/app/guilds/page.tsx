import type { Metadata } from "next";
import { GuildHallClient } from "@/components/guild-hall-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "아스트롤라베 길드 전당 · 장인 시험장 | compazplay",
  description:
    "아스트롤라베 환성의 6대 길드 등록, 실무 의뢰 게시판, 장인 온라인 인증 시험장과 개인 5단계 탐험 등급을 관리합니다.",
};

export default async function GuildHallPage() {
  if (!isSupabaseConfigured()) {
    return (
      <GuildHallClient
        displayName="탐험가 (미리보기)"
        userEmail="explorer@compazplay.com"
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
      <GuildHallClient
        displayName="방문 탐험가"
        userEmail="guest@compazplay.com"
        isAuthenticated={false}
        supabaseConfigured={true}
      />
    );
  }

  await enforcePortalApproval(supabase);

  const profileRes = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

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
    <GuildHallClient
      displayName={rawDisplayName}
      userEmail={user.email ?? "explorer@compazplay.com"}
      isAuthenticated={true}
      supabaseConfigured={true}
    />
  );
}

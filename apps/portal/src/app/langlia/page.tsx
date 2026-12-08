import type { Metadata } from "next";
import { LangliaPlanetClient } from "@/components/langlia-planet-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "랑글리아 행성 · AI 길드 (워프게이트) | compazplay",
  description:
    "아스트롤라베 환성 지하 고대 천문 유적의 석조 워프게이트를 통해 도달하는 별도 행성 랑글리아. AI 길드가 관리하는 그라디엔트 고원(머신러닝)과 오라클 그래프 성채(LangChain · LangGraph)를 탐색합니다.",
};

export default async function LangliaPage() {
  if (!isSupabaseConfigured()) {
    return (
      <LangliaPlanetClient
        displayName="탐험가 (미리보기)"
        isAdmin={false}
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
      <LangliaPlanetClient
        displayName="방문 탐험가"
        isAdmin={false}
        isAuthenticated={false}
        supabaseConfigured={true}
      />
    );
  }

  await enforcePortalApproval(supabase);

  const [adminRes, profileRes] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  const isAdmin = !adminRes.error && Boolean(adminRes.data);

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
    <LangliaPlanetClient
      displayName={rawDisplayName}
      isAdmin={isAdmin}
      isAuthenticated={true}
      supabaseConfigured={true}
    />
  );
}

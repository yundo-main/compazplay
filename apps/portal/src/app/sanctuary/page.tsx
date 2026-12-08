import type { Metadata } from "next";
import {
  SanctuaryInteriorClient,
  type SanctuaryCertSummaryItem,
  type SanctuaryTierKey,
} from "@/components/sanctuary-interior-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "생츄어리 · 아스트롤라베 환성 최상위 인증 기관 | compazplay",
  description:
    "아스트롤라베 환성 안의 최상위 인증 기관 생츄어리 내부 지도. 마스터 인증실, 별의 회랑, 그랜드마스터 전당을 탐색하고 길드 장인에서 그랜드마스터까지의 인증 체계를 확인합니다.",
};

function resolveGrantedSanctuaryTier(
  offlineCertCount: number
): SanctuaryTierKey | null {
  if (offlineCertCount >= 3) return "master-3";
  if (offlineCertCount === 2) return "master-2";
  if (offlineCertCount === 1) return "master-1";
  return null;
}

export default async function SanctuaryPage() {
  if (!isSupabaseConfigured()) {
    return (
      <SanctuaryInteriorClient
        displayName="탐험가 (미리보기)"
        userEmail="explorer@compazplay.com"
        isAdmin={false}
        isAuthenticated={false}
        supabaseConfigured={false}
        hasArtisanCert={false}
        grantedSanctuaryTier={null}
        certifications={[]}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <SanctuaryInteriorClient
        displayName="방문 탐험가"
        userEmail="guest@compazplay.com"
        isAdmin={false}
        isAuthenticated={false}
        supabaseConfigured={true}
        hasArtisanCert={false}
        grantedSanctuaryTier={null}
        certifications={[]}
      />
    );
  }

  await enforcePortalApproval(supabase);

  const [adminRes, profileRes, certsRes] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("portal_certifications")
      .select("id, realm_key, cert_tier, title, serial_code, evaluation_venue, issued_at")
      .eq("user_id", user.id)
      .order("issued_at", { ascending: false }),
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

  const certifications: SanctuaryCertSummaryItem[] = certsRes.error
    ? []
    : ((certsRes.data ?? []) as SanctuaryCertSummaryItem[]);

  const stageVerifiedCount = certifications.filter(
    (c) => c.cert_tier === "stage_verified"
  ).length;
  const offlineOfficialCount = certifications.filter(
    (c) => c.cert_tier === "offline_official"
  ).length;

  const hasArtisanCert = stageVerifiedCount > 0 || offlineOfficialCount > 0;
  const grantedSanctuaryTier = resolveGrantedSanctuaryTier(offlineOfficialCount);

  return (
    <SanctuaryInteriorClient
      displayName={rawDisplayName}
      userEmail={user.email ?? "explorer@compazplay.com"}
      isAdmin={isAdmin}
      isAuthenticated={true}
      supabaseConfigured={true}
      hasArtisanCert={hasArtisanCert}
      grantedSanctuaryTier={grantedSanctuaryTier}
      certifications={certifications}
    />
  );
}

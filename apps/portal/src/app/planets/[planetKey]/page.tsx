import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlanetGlobeClient } from "@/components/planet-globe-client";
import type { StarSeaPlanetKey } from "@/components/star-sea-map";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const PLANET_META_BY_KEY: Record<
  StarSeaPlanetKey,
  { title: string; description: string }
> = {
  secura: {
    title: "시큐라 행성 · 보안 길드 | compazplay",
    description:
      "보안 길드(길드장 사이퍼)가 관리하는 시큐라 행성 지구본. 쉘리아 대륙(리눅스)과 크립토스 요새섬(암호화·웹 보안)을 탐색합니다.",
  },
  hexaris: {
    title: "헥사리스 행성 · 인프라 길드 | compazplay",
    description:
      "인프라 길드(길드장 헬름)가 관리하는 헥사리스 행성 지구본. 미러포지 계곡·컨테이너 자유항·헬름스피어 군도·스트라투스 고원을 탐색합니다.",
  },
  asciia: {
    title: "아스키아 행성 · 프론트엔드 길드 | compazplay",
    description:
      "프론트엔드 길드(길드장 마르카)가 관리하는 아스키아 행성 지구본. 히페리아 대륙과 컴포넨타 군도를 탐색합니다.",
  },
  boolia: {
    title: "불리아 행성 · 풀스택 길드 | compazplay",
    description:
      "풀스택 길드(길드장 아르킴)가 관리하는 불리아 행성 지구본. 청사진 군도·톱니바퀴 조선소·세르바 대륙을 탐색합니다.",
  },
  logica: {
    title: "로지카 행성 · 데이터 길드 | compazplay",
    description:
      "데이터 길드(길드장 케플러)가 관리하는 로지카 행성 지구본. 메트리카 평원(데이터 분석)을 탐색합니다.",
  },
  langlia: {
    title: "랑글리아 행성 · AI 길드 | compazplay",
    description:
      "AI 길드(길드장 아리아)가 관리하는 랑글리아 행성 지구본. 그라디엔트 고원(ML)과 오라클 그래프 성채(Agent)를 탐색합니다.",
  },
};

function isValidPlanetKey(value: string): value is StarSeaPlanetKey {
  return Object.prototype.hasOwnProperty.call(PLANET_META_BY_KEY, value);
}

interface PlanetPageProps {
  params: Promise<{ planetKey: string }>;
}

export async function generateMetadata({
  params,
}: PlanetPageProps): Promise<Metadata> {
  const { planetKey } = await params;
  if (!isValidPlanetKey(planetKey)) {
    return {
      title: "행성을 찾을 수 없습니다 | compazplay",
    };
  }
  return PLANET_META_BY_KEY[planetKey];
}

export default async function PlanetGlobePage({ params }: PlanetPageProps) {
  const { planetKey } = await params;
  if (!isValidPlanetKey(planetKey)) {
    notFound();
  }

  if (!isSupabaseConfigured()) {
    return (
      <PlanetGlobeClient
        planetKey={planetKey}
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
      <PlanetGlobeClient
        planetKey={planetKey}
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
    <PlanetGlobeClient
      planetKey={planetKey}
      displayName={rawDisplayName}
      isAdmin={isAdmin}
      isAuthenticated={true}
      supabaseConfigured={true}
    />
  );
}

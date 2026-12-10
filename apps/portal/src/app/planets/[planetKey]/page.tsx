import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { PlanetGlobeClient } from "@/components/planet-globe-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { isValidPlanetKey, PLANETS_CONFIG } from "@/lib/planets-config";
import { loadEffectiveRealmManifest } from "@/lib/realm-control-server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isUserTestModeCookie, VIEW_MODE_COOKIE_NAME } from "@/lib/view-mode";

export const dynamic = "force-dynamic";

interface PlanetPageProps {
  params: Promise<{ planetKey: string }>;
  searchParams?: Promise<{ continent?: string | string[] }>;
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
  const planet = PLANETS_CONFIG[planetKey];
  return {
    title: `${planet.name} · ${planet.guildName} | compazplay`,
    description: planet.overview,
  };
}

export default async function PlanetGlobePage({
  params,
  searchParams,
}: PlanetPageProps) {
  const { planetKey } = await params;
  if (!isValidPlanetKey(planetKey)) {
    notFound();
  }
  if (planetKey === "earth") {
    redirect("/?view=atlas2d");
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawContinent = resolvedSearchParams?.continent;
  const initialContinentKey =
    typeof rawContinent === "string"
      ? rawContinent
      : Array.isArray(rawContinent)
        ? rawContinent[0]
        : undefined;

  const cookieStore = await cookies();
  const isUserTestMode = isUserTestModeCookie(
    cookieStore.get(VIEW_MODE_COOKIE_NAME)?.value,
  );

  if (!isSupabaseConfigured()) {
    return (
      <PlanetGlobeClient
        planetKey={planetKey}
        initialContinentKey={initialContinentKey}
        displayName="탐험가 (미리보기)"
        isAdmin={false}
        isAuthenticated={false}
        supabaseConfigured={false}
        realmManifest={null}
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
        initialContinentKey={initialContinentKey}
        displayName="방문 탐험가"
        isAdmin={false}
        isAuthenticated={false}
        supabaseConfigured={true}
        realmManifest={null}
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

  const rawIsAdmin = !adminRes.error && Boolean(adminRes.data);
  const rawIsTeacher = !teacherRes.error && Boolean(teacherRes.data);
  const canStaff = rawIsAdmin || rawIsTeacher;
  const userTestMode = canStaff && isUserTestMode;
  const isAdmin = userTestMode ? false : rawIsAdmin;

  const realmManifest = await loadEffectiveRealmManifest(
    supabase,
    null,
    userTestMode,
  );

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
      initialContinentKey={initialContinentKey}
      displayName={rawDisplayName}
      isAdmin={isAdmin}
      isAuthenticated={true}
      supabaseConfigured={true}
      realmManifest={realmManifest}
    />
  );
}

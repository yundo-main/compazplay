import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CompazShelterClient } from "@/components/compaz-shelter-client";
import { enforcePortalApproval } from "@/lib/approval-guard";
import { loadEffectiveRealmManifest } from "@/lib/realm-control-server";
import { normalizeShelterRealm } from "@/lib/shelter-hints";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/validators";
import { isUserTestModeCookie, VIEW_MODE_COOKIE_NAME } from "@/lib/view-mode";

export const dynamic = "force-dynamic";

interface ShelterPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string | null {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return null;
}

export default async function CompazShelterPage({ searchParams }: ShelterPageProps) {
  const params = await searchParams;
  const rawFrom = firstParam(params.from);
  const rawTopic = firstParam(params.topic) ?? "";
  const rawReturn = firstParam(params.return);

  const summonedFromRealm = normalizeShelterRealm(rawFrom);
  const safeReturnCandidate = rawReturn
    ? sanitizeRedirectPath(rawReturn, "")
    : "";
  const safeReturnUrl = safeReturnCandidate || null;

  if (!isSupabaseConfigured()) {
    return (
      <CompazShelterClient
        userEmail="explorer@compazplay.com"
        initialRealm={summonedFromRealm}
        summonedFromRealm={summonedFromRealm}
        initialQuery={rawTopic}
        returnUrl={safeReturnUrl}
      />
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const nextParams = new URLSearchParams();
    if (rawFrom) nextParams.set("from", rawFrom);
    if (rawTopic) nextParams.set("topic", rawTopic);
    if (rawReturn) nextParams.set("return", rawReturn);
    const qs = nextParams.toString();
    const target = `/shelter${qs ? `?${qs}` : ""}`;
    redirect(`/login?next=${encodeURIComponent(target)}`);
  }

  await enforcePortalApproval(supabase);

  const cookieStore = await cookies();
  const isUserTestMode = isUserTestModeCookie(
    cookieStore.get(VIEW_MODE_COOKIE_NAME)?.value,
  );
  const manifest = await loadEffectiveRealmManifest(supabase, "shelter", isUserTestMode);

  return (
    <CompazShelterClient
      userEmail={user.email ?? "explorer@compazplay.com"}
      initialRealm={summonedFromRealm}
      summonedFromRealm={summonedFromRealm}
      initialQuery={rawTopic}
      returnUrl={safeReturnUrl}
      customUnits={manifest?.units ?? []}
    />
  );
}

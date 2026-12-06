import { AuthForm } from "@/components/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { parseOAuthProviders, sanitizeRedirectPath } from "@/lib/validators";

interface SignupPageProps {
  searchParams: Promise<{ next?: string }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/");
  const oauthProviders = parseOAuthProviders(process.env.NEXT_PUBLIC_OAUTH_PROVIDERS);

  return (
    <AuthForm
      mode="signup"
      nextPath={nextPath}
      oauthProviders={oauthProviders}
      supabaseConfigured={isSupabaseConfigured()}
    />
  );
}

import { AuthForm } from "@/components/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { parseOAuthProviders, sanitizeRedirectPath } from "@/lib/validators";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "/");
  const oauthProviders = parseOAuthProviders(process.env.NEXT_PUBLIC_OAUTH_PROVIDERS);
  const initialError =
    params.error === "auth_callback_failed"
      ? "인증 콜백 처리에 실패했습니다. 다시 로그인해 주세요."
      : undefined;

  return (
    <AuthForm
      mode="login"
      nextPath={nextPath}
      oauthProviders={oauthProviders}
      supabaseConfigured={isSupabaseConfigured()}
      initialError={initialError}
    />
  );
}

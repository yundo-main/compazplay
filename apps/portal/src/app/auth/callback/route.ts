import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { mergeCookieOptions } from "@/lib/supabase/cookie-options";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/env";
import { resolvePostAuthRedirectUrl } from "@/lib/validators";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const destination = resolvePostAuthRedirectUrl(searchParams.get("next"), origin, "/");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(destination);
  }

  if (code) {
    const hostname =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      request.nextUrl.hostname;
    const { url, anonKey } = getSupabaseConfig();
    const cookiesToApply: Array<{ name: string; value: string; options: CookieOptions }> = [];

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
          cookiesToSet.forEach((cookie) => cookiesToApply.push(cookie));
        },
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const response = NextResponse.redirect(destination);
      cookiesToApply.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, mergeCookieOptions(options, hostname));
      });
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}

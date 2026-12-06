import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { getSupabaseConfig } from "./env";
import { mergeCookieOptions } from "./cookie-options";

export async function createClient() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const hostname = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const { url, anonKey } = getSupabaseConfig();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, mergeCookieOptions(options, hostname));
          });
        } catch {
          // Server Component 렌더링 중 set 호출은 middleware에서 갱신되므로 안전하게 무시
        }
      },
    },
  });
}

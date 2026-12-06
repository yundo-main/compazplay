# Vite / SPA 하위 교육 사이트용 `.compazplay.com` SSO 쿠키 어댑터

`ping9-edu`처럼 Vite + `@supabase/supabase-js`를 사용하는 사이트는 기본적으로 `localStorage`에 세션을 저장하므로 `compazplay.com`과 로그인 세션이 자동 공유되지 않습니다.

아래 패턴으로 `createBrowserClient` (`@supabase/ssr`)를 사용하거나 공용 쿠키 스토리지를 설정하면 `compazplay.com` ↔ `ping9.compazplay.com` 양방향 자동 로그인·로그아웃이 동작합니다.

## 권장 방식: `@supabase/ssr`의 `createBrowserClient` 사용

```ts
// ping9-edu/src/lib/supabase.ts
import { createBrowserClient } from "@supabase/ssr";

function resolveCookieDomain(hostname: string): string | undefined {
  const host = hostname.toLowerCase();
  if (host === "compazplay.com" || host.endsWith(".compazplay.com")) {
    return ".compazplay.com";
  }
  return undefined;
}

const domain =
  typeof window !== "undefined" ? resolveCookieDomain(window.location.hostname) : undefined;

export const supabase = createBrowserClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
  {
    cookieOptions: domain
      ? { domain, sameSite: "lax", secure: true, path: "/" }
      : { sameSite: "lax", path: "/" },
  }
);
```

## 핵심 호환 조건

1. 포털(`compazplay.com`)과 하위 사이트(`ping9.compazplay.com`)가 **같은 Supabase 프로젝트 URL**(`https://sqyamqlvrhignebhtazb.supabase.co`)을 사용해야 합니다 (쿠키 키 이름 `sb-sqyamqlvrhignebhtazb-auth-token` 자동 일치).
2. 양쪽 모두 `@supabase/ssr`의 `createBrowserClient`를 사용하면 청크 분할 쿠키 포맷까지 100% 동일하게 호환됩니다.
3. Supabase Dashboard의 `Redirect URLs`에 `https://*.compazplay.com/**`가 등록되어 있어야 합니다.

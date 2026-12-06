import test from "node:test";
import assert from "node:assert/strict";
import {
  appendClearSupabaseCookie,
  appendDualScopeSupabaseCookie,
  collectSupabaseCookieNames,
  getCanonicalRequestCookies,
  hasDuplicateSupabaseCookies,
} from "../supabase/cookie-headers.ts";

test("appendDualScopeSupabaseCookie clears host-only copy before writing .compazplay.com cookie", () => {
  const headers = new Headers();
  appendDualScopeSupabaseCookie(
    headers,
    "sb-sqyamqlvrhignebhtazb-auth-token.0",
    "base64-newtoken",
    { path: "/", sameSite: "lax", secure: true, maxAge: 3600 },
    "www.compazplay.com"
  );

  const setCookies = headers.getSetCookie();
  assert.equal(setCookies.length, 2);
  // 1st header: host-only delete (no Domain attribute)
  assert.match(setCookies[0], /^sb-sqyamqlvrhignebhtazb-auth-token\.0=;/);
  assert.match(setCookies[0], /Max-Age=0/);
  assert.doesNotMatch(setCookies[0], /Domain=/);
  // 2nd header: shared .compazplay.com cookie with actual value
  assert.match(setCookies[1], /^sb-sqyamqlvrhignebhtazb-auth-token\.0=base64-newtoken;/);
  assert.match(setCookies[1], /Domain=\.compazplay\.com/);
  assert.match(setCookies[1], /Max-Age=3600/);
  assert.doesNotMatch(setCookies[1], /HttpOnly/);
});

test("appendClearSupabaseCookie clears both host-only and .compazplay.com scopes on prod host", () => {
  const prodHeaders = new Headers();
  appendClearSupabaseCookie(prodHeaders, "sb-test-auth-token", "www.compazplay.com");
  const prodSetCookies = prodHeaders.getSetCookie();
  assert.equal(prodSetCookies.length, 2);
  assert.doesNotMatch(prodSetCookies[0], /Domain=/);
  assert.match(prodSetCookies[0], /Max-Age=0/);
  assert.match(prodSetCookies[1], /Domain=\.compazplay\.com/);
  assert.match(prodSetCookies[1], /Max-Age=0/);

  const localHeaders = new Headers();
  appendClearSupabaseCookie(localHeaders, "sb-test-auth-token", "localhost:3000");
  const localSetCookies = localHeaders.getSetCookie();
  assert.equal(localSetCookies.length, 1);
  assert.doesNotMatch(localSetCookies[0], /Domain=/);
});

test("getCanonicalRequestCookies prefers shared-domain (last) cookie when host-only duplicate exists", () => {
  const raw =
    "sb-ref-auth-token.0=stale-host-only; other=1; sb-ref-auth-token.0=fresh-shared-domain";
  assert.equal(hasDuplicateSupabaseCookies(raw), true);

  const parsedByNext = [
    { name: "sb-ref-auth-token.0", value: "stale-host-only" },
    { name: "other", value: "1" },
  ];
  const canonical = getCanonicalRequestCookies(parsedByNext, raw);
  assert.deepEqual(canonical, [
    { name: "sb-ref-auth-token.0", value: "fresh-shared-domain" },
    { name: "other", value: "1" },
  ]);

  const names = collectSupabaseCookieNames(parsedByNext, raw);
  assert.deepEqual(names, ["sb-ref-auth-token.0"]);
});

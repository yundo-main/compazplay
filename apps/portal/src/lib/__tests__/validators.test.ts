import test from "node:test";
import assert from "node:assert/strict";
import {
  isSafeExternalUrl,
  isTrustedPortalSubdomainUrl,
  parseOAuthProviders,
  resolveMetadataBase,
  resolvePostAuthRedirectUrl,
  sanitizeRedirectPath,
  siteInputSchema,
} from "../validators.ts";
import {
  getSharedCookieDomain,
  resolveCookieDomainForHost,
} from "../supabase/cookie-options.ts";
import { mergePortalSites, type PortalSite } from "../portal-types.ts";

test("sanitizeRedirectPath allows internal paths and trusted compazplay subdomains only", () => {
  assert.equal(sanitizeRedirectPath("/admin"), "/admin");
  assert.equal(sanitizeRedirectPath("/go/ping9-edu"), "/go/ping9-edu");
  assert.equal(
    sanitizeRedirectPath("https://sw.compazplay.com/lessons/1"),
    "https://sw.compazplay.com/lessons/1"
  );
  assert.equal(
    sanitizeRedirectPath("https://linux.compazplay.com/terminal?step=2"),
    "https://linux.compazplay.com/terminal?step=2"
  );
  assert.equal(sanitizeRedirectPath("https://compazplay.com/roadmap"), "https://compazplay.com/roadmap");
  assert.equal(sanitizeRedirectPath("http://sw.compazplay.com/"), "/");
  assert.equal(sanitizeRedirectPath("https://compazplay.com.evil.example/"), "/");
  assert.equal(sanitizeRedirectPath("https://evilcompazplay.com/"), "/");
  assert.equal(sanitizeRedirectPath("https://user:pass@sw.compazplay.com/"), "/");
  assert.equal(sanitizeRedirectPath("https://evil.example"), "/");
  assert.equal(sanitizeRedirectPath("//evil.example"), "/");
  assert.equal(sanitizeRedirectPath("/\\evil.example"), "/");
  assert.equal(sanitizeRedirectPath(undefined), "/");
});

test("resolvePostAuthRedirectUrl preserves trusted subdomain URLs and prefixes relative paths", () => {
  assert.equal(isTrustedPortalSubdomainUrl("https://sw.compazplay.com/"), true);
  assert.equal(isTrustedPortalSubdomainUrl("https://linux.compazplay.com/lab"), true);
  assert.equal(isTrustedPortalSubdomainUrl("https://evil.com/"), false);
  assert.equal(
    resolvePostAuthRedirectUrl("/roadmap", "https://compazplay.com"),
    "https://compazplay.com/roadmap"
  );
  assert.equal(
    resolvePostAuthRedirectUrl("https://sw.compazplay.com/course", "https://compazplay.com"),
    "https://sw.compazplay.com/course"
  );
  assert.equal(
    resolvePostAuthRedirectUrl("https://evil.com/phish", "https://compazplay.com"),
    "https://compazplay.com/"
  );
});

test("isSafeExternalUrl allows only http/https schemes", () => {
  assert.equal(isSafeExternalUrl("https://ping9.compazplay.com"), true);
  assert.equal(isSafeExternalUrl("http://localhost:3000"), true);
  assert.equal(isSafeExternalUrl("javascript:alert(1)"), false);
  assert.equal(isSafeExternalUrl("data:text/html,hi"), false);
  assert.equal(isSafeExternalUrl("not-a-url"), false);
});

test("siteInputSchema validates valid site and rejects invalid slug/url", () => {
  const valid = siteInputSchema.safeParse({
    slug: "ping9-edu",
    title: "Ping9 Edu",
    url: "https://ping9.compazplay.com",
    category: "course",
    visibility: "authenticated",
    auth_mode: "supabase_sso",
  });
  assert.equal(valid.success, true);

  const badSlug = siteInputSchema.safeParse({
    slug: "Ping9 Edu!",
    title: "Ping9 Edu",
    url: "https://ping9.compazplay.com",
  });
  assert.equal(badSlug.success, false);

  const badUrl = siteInputSchema.safeParse({
    slug: "ping9-edu",
    title: "Ping9 Edu",
    url: "javascript:alert(1)",
  });
  assert.equal(badUrl.success, false);
});

test("parseOAuthProviders filters unsupported providers", () => {
  assert.deepEqual(parseOAuthProviders("google,github"), ["google", "github"]);
  assert.deepEqual(parseOAuthProviders("google, kakao, GITHUB "), ["google", "github"]);
  assert.deepEqual(parseOAuthProviders(undefined), ["google"]);
  assert.deepEqual(parseOAuthProviders("   "), ["google"]);
});

test("getSharedCookieDomain returns undefined when blank and preserves custom domain", () => {
  assert.equal(getSharedCookieDomain(""), undefined);
  assert.equal(getSharedCookieDomain("   "), undefined);
  assert.equal(getSharedCookieDomain(".compazplay.com"), ".compazplay.com");
});

test("resolveCookieDomainForHost applies shared domain only on matching hosts", () => {
  assert.equal(resolveCookieDomainForHost("compazplay.com", ".compazplay.com"), ".compazplay.com");
  assert.equal(resolveCookieDomainForHost("www.compazplay.com", undefined), ".compazplay.com");
  assert.equal(resolveCookieDomainForHost("linux.compazplay.com", undefined), ".compazplay.com");
  assert.equal(
    resolveCookieDomainForHost("edu.compazplay.com", ".compazplay.com"),
    ".compazplay.com"
  );
  assert.equal(
    resolveCookieDomainForHost("compazplay.com:443", ".compazplay.com"),
    ".compazplay.com"
  );
  assert.equal(resolveCookieDomainForHost("localhost:3000", ".compazplay.com"), undefined);
  assert.equal(resolveCookieDomainForHost("localhost:3000", undefined), undefined);
  assert.equal(resolveCookieDomainForHost("compazplay.vercel.app", ".compazplay.com"), undefined);
  assert.equal(resolveCookieDomainForHost("compazplay.vercel.app", undefined), undefined);
  assert.equal(resolveCookieDomainForHost("evilcompazplay.com", ".compazplay.com"), undefined);
  assert.equal(resolveCookieDomainForHost("www.compazplay.com", ""), undefined);
});

test("resolveMetadataBase safely normalizes bare domains and invalid strings", () => {
  assert.equal(resolveMetadataBase("https://compazplay.com").origin, "https://compazplay.com");
  assert.equal(
    resolveMetadataBase("compaz-edu.vercel.app").origin,
    "https://compaz-edu.vercel.app"
  );
  assert.equal(
    resolveMetadataBase(' "compazplay.com" ').origin,
    "https://compazplay.com"
  );
  assert.equal(resolveMetadataBase("http://localhost:3000").origin, "http://localhost:3000");
  assert.equal(resolveMetadataBase("not a valid url :::").origin, "https://compazplay.com");
  assert.equal(resolveMetadataBase(undefined).origin, "https://compazplay.com");
});

test("mergePortalSites includes linux, python-academy, git-academy, sw, docker-academy, data, hyperia, and ml direct SSO sites without duplicates", () => {
  const dbOnlyPing9: PortalSite[] = [
    {
      id: "db-ping9",
      slug: "ping9-edu",
      title: "Ping9 Edu",
      description: "DB seeded ping9",
      url: "https://ping9-edu.vercel.app",
      category: "course",
      badge: "MAIN",
      visibility: "authenticated",
      auth_mode: "supabase_sso",
      sort_order: 10,
      is_active: true,
    },
  ];

  const merged = mergePortalSites(dbOnlyPing9);
  assert.deepEqual(
    merged.map((s) => s.slug),
    ["ping9-edu", "linux", "python-academy", "git-academy", "sw", "docker-academy", "data", "hyperia", "ml"]
  );
  assert.equal(merged.find((s) => s.slug === "ping9-edu")?.url, "https://ping9.compazplay.com");
  assert.equal(
    merged.find((s) => s.slug === "ping9-edu")?.title,
    "Ping9 Edu · 남극 기지"
  );
  assert.equal(merged.find((s) => s.slug === "linux")?.url, "https://linux.compazplay.com");
  assert.equal(merged.find((s) => s.slug === "python-academy")?.url, "https://www.compazplay.com/python");
  assert.equal(merged.find((s) => s.slug === "git-academy")?.url, "https://www.compazplay.com/git");
  assert.equal(merged.find((s) => s.slug === "sw")?.url, "https://www.compazplay.com/sw");
  assert.equal(merged.find((s) => s.slug === "docker-academy")?.url, "https://www.compazplay.com/docker");
  assert.equal(merged.find((s) => s.slug === "data")?.url, "https://www.compazplay.com/data");
  assert.equal(merged.find((s) => s.slug === "hyperia")?.url, "https://www.compazplay.com/hyperia");
  assert.equal(merged.find((s) => s.slug === "ml")?.url, "https://www.compazplay.com/ml");

  const withCustomSw: PortalSite[] = [
    ...dbOnlyPing9,
    {
      id: "db-sw",
      slug: "sw-custom",
      title: "Custom SW",
      description: null,
      url: "https://sw.compazplay.com",
      category: "docs",
      badge: null,
      visibility: "authenticated",
      auth_mode: "supabase_sso",
      sort_order: 25,
      is_active: true,
    },
  ];
  const dedupedByEndpoint = mergePortalSites(withCustomSw);
  assert.equal(
    dedupedByEndpoint.filter((s) => s.url === "https://www.compazplay.com/sw").length,
    1
  );
  assert.equal(
    dedupedByEndpoint.find((s) => s.slug === "git-academy")?.url,
    "https://www.compazplay.com/git"
  );
  assert.equal(
    dedupedByEndpoint.find((s) => s.slug === "data")?.url,
    "https://www.compazplay.com/data"
  );
});

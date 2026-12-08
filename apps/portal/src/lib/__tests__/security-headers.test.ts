import test from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../../../next.config.ts";

test("next.config.ts exposes required global security headers on /(.*)", async () => {
  assert.equal(typeof nextConfig.headers, "function");
  const rules = await nextConfig.headers!();
  const globalRule = rules.find((rule) => rule.source === "/(.*)");

  assert.ok(globalRule, "Expected a header rule for source '/(.*)'");

  const headerMap = new Map(
    globalRule.headers.map((header) => [header.key, header.value])
  );

  assert.equal(headerMap.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headerMap.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(headerMap.get("X-Frame-Options"), "SAMEORIGIN");
  assert.equal(
    headerMap.get("Permissions-Policy"),
    "camera=(), microphone=(), geolocation=()"
  );
});

test("next.config.ts preserves beforeFiles rewrites for static academies", async () => {
  assert.equal(typeof nextConfig.rewrites, "function");
  const rewrites = await nextConfig.rewrites!();
  assert.ok(!Array.isArray(rewrites) && Array.isArray(rewrites.beforeFiles));

  const sources = rewrites.beforeFiles.map((entry) => entry.source);
  assert.ok(sources.includes("/git"));
  assert.ok(sources.includes("/sw"));
  assert.ok(sources.includes("/data"));
  assert.ok(sources.includes("/python"));
  assert.ok(sources.includes("/docker"));
});

import test from "node:test";
import assert from "node:assert/strict";
import nextConfig from "../next.config.mjs";

test("security headers apply to all routes and CSP stays report-only", async () => {
  const rules = await nextConfig.headers();
  const globalRule = rules.find((rule) => rule.source === "/:path*");
  assert.ok(globalRule);
  const headers = new Map(globalRule.headers.map(({ key, value }) => [key.toLowerCase(), value]));

  assert.equal(headers.get("x-content-type-options"), "nosniff");
  assert.equal(headers.get("x-frame-options"), "DENY");
  assert.equal(headers.get("referrer-policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("permissions-policy"), "camera=(), microphone=(), geolocation=()");

  const hsts = headers.get("strict-transport-security");
  assert.equal(hsts, "max-age=31536000");
  assert.doesNotMatch(hsts, /includeSubDomains|preload/i);

  assert.match(headers.get("content-security-policy-report-only"), /default-src 'self'/);
  assert.equal(headers.has("content-security-policy"), false);
});

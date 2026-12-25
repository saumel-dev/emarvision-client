import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildSitemapUrls, ORGANIZATION_JSON_LD, serializeJsonLd, SITE_URL } from "../src/app/lib/seo.js";
import robots from "../src/app/robots.js";

const locales = ["en", "ar", "bn", "hi", "id"];

test("sitemap includes every locale homepage and every supplied public service in every locale", () => {
  const urls = buildSitemapUrls(locales, ["public-service", "second service"]);
  assert.equal(urls.length, 15);
  for (const locale of locales) {
    assert.ok(urls.includes(`${SITE_URL}/${locale}`));
    assert.ok(urls.includes(`${SITE_URL}/${locale}/services/public-service`));
    assert.ok(urls.includes(`${SITE_URL}/${locale}/services/second%20service`));
    assert.ok(!urls.includes(`${SITE_URL}/${locale}/track`));
    assert.ok(!urls.includes(`${SITE_URL}/${locale}/apply`));
  }
  assert.equal(new Set(urls).size, urls.length);
});

test("sitemap is request-time and falls back to locale homepages on DB errors", async () => {
  const sitemapSource = await readFile(new URL("../src/app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemapSource, /export const dynamic = "force-dynamic"/);
  assert.match(sitemapSource, /itemType: "service", visible: true/);
  assert.match(sitemapSource, /"description\.status": "active"/);
  assert.match(sitemapSource, /catch \{/);
  assert.match(sitemapSource, /buildSitemapUrls\(routing\.locales, activeServiceIds\)/);
  assert.deepEqual(buildSitemapUrls(locales), locales.map((locale) => `${SITE_URL}/${locale}`));
});

test("robots blocks only admin and API paths and links the sitemap", () => {
  const result = robots();
  assert.deepEqual(result.rules.disallow, ["/admin", "/api"]);
  assert.equal(result.sitemap, `${SITE_URL}/sitemap.xml`);
  assert.ok(!result.rules.disallow.includes("/track"));
  assert.ok(!result.rules.disallow.includes("/apply"));
});

test("Organization and Service JSON-LD serialize script-breaking characters safely", async () => {
  const hostile = { name: "A <script>alert(1)</script> & B" };
  const serialized = serializeJsonLd(hostile);
  assert.equal(serialized.includes("<"), false);
  assert.equal(JSON.parse(serialized).name, hostile.name);
  assert.equal(ORGANIZATION_JSON_LD["@type"], "Organization");
  assert.equal(ORGANIZATION_JSON_LD.name, "Emarvision");

  const servicePage = await readFile(new URL("../src/app/[locale]/services/[productId]/page.js", import.meta.url), "utf8");
  const homePage = await readFile(new URL("../src/app/[locale]/page.js", import.meta.url), "utf8");
  assert.match(servicePage, /"@type": "Service"/);
  assert.match(servicePage, /serializeJsonLd\(serviceJsonLd\)/);
  assert.match(homePage, /logo: new URL\(branding\.darkLogo/);
  assert.match(homePage, /serializeJsonLd\(organization\)/);
});

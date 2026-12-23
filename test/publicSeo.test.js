import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createPageMetadata, localizedAlternates, SITE_URL } from "../src/app/lib/seo.js";

const locales = ["en", "ar", "bn", "hi", "id"];

test("localized homepage SEO messages exist for all five locales", async () => {
  for (const locale of locales) {
    const messages = JSON.parse(await readFile(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
    for (const key of ["homeTitle", "homeDescription", "imageAlt"]) {
      assert.equal(typeof messages.SEO?.[key], "string", `${locale} is missing SEO.${key}`);
      assert.ok(messages.SEO[key].trim());
    }
  }
});

test("canonical and hreflang URLs use the single configured site origin", () => {
  const alternates = localizedAlternates("en/services/web-design");
  assert.equal(SITE_URL, "https://www.emarvision.com");
  assert.equal(alternates.canonical, `${SITE_URL}/en/services/web-design`);
  for (const locale of locales) assert.equal(alternates.languages[locale], `${SITE_URL}/${locale}/services/web-design`);
  assert.equal(alternates.languages["x-default"], alternates.languages.en);
});

test("page metadata includes localized Open Graph and descriptive image alt", () => {
  const metadata = createPageMetadata({ locale: "bn", title: "সেবা", description: "তথ্য", imageAlt: "সেবার ছবি" });
  assert.equal(metadata.alternates.canonical, `${SITE_URL}/bn`);
  assert.equal(metadata.openGraph.url, `${SITE_URL}/bn`);
  assert.equal(metadata.openGraph.title, "সেবা");
  assert.equal(metadata.openGraph.images[0].alt, "সেবার ছবি");
  assert.equal(metadata.twitter.images[0].alt, "সেবার ছবি");
});

test("service HTML is checked against public service rules and private routes are noindex", async () => {
  const servicePage = await readFile(new URL("../src/app/[locale]/services/[productId]/page.js", import.meta.url), "utf8");
  const serviceApi = await readFile(new URL("../src/app/api/services/[productId]/route.js", import.meta.url), "utf8");
  const trackPage = await readFile(new URL("../src/app/[locale]/track/page.js", import.meta.url), "utf8");
  const applyPage = await readFile(new URL("../src/app/[locale]/apply/[productId]/page.js", import.meta.url), "utf8");
  const serviceLoadingUrl = new URL("../src/app/[locale]/services/loading.js", import.meta.url);

  assert.match(servicePage, /itemType: "service", visible: true/);
  assert.match(servicePage, /config\.description\?\.status !== "active"/);
  assert.match(servicePage, /if \(result\.available && !result\.product\) notFound\(\)/);
  assert.match(serviceApi, /itemType: "service", visible: true/);
  assert.match(serviceApi, /config\.description\?\.status !== "active"/);
  await assert.rejects(readFile(serviceLoadingUrl, "utf8"), { code: "ENOENT" });
  assert.match(trackPage, /robots: \{ index: false, follow: false \}/);
  assert.match(applyPage, /robots: \{ index: false, follow: false \}/);
  assert.match(applyPage, /catch \(error\)/);
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const locales = ["en", "ar", "bn", "hi", "id"];
const requiredKeys = [
  "notFoundTitle",
  "notFoundDescription",
  "errorTitle",
  "errorDescription",
  "retry",
  "home",
  "loading",
];

test("every public locale has complete status copy", async () => {
  for (const locale of locales) {
    const messages = JSON.parse(await readFile(new URL(`../messages/${locale}.json`, import.meta.url), "utf8"));
    for (const key of requiredKeys) {
      assert.equal(typeof messages.PublicStatus?.[key], "string", `${locale} is missing PublicStatus.${key}`);
      assert.ok(messages.PublicStatus[key].trim(), `${locale} has empty PublicStatus.${key}`);
    }
  }
});

test("public fallback pages expose safe retry and home actions", async () => {
  const errorPage = await readFile(new URL("../src/app/[locale]/error.js", import.meta.url), "utf8");
  const globalError = await readFile(new URL("../src/app/global-error.js", import.meta.url), "utf8");

  for (const source of [errorPage, globalError]) {
    assert.match(source, /onClick=\{\(\) => retry\(\)\}/);
    assert.match(source, /href="\/"/);
    assert.doesNotMatch(source, /error\.(?:message|stack)/);
  }
  assert.match(globalError, /<html lang="en">/);
});

test("unknown locale paths use the localized not-found boundary without shadowing API or admin", async () => {
  const catchAll = await readFile(new URL("../src/app/[locale]/[...slug]/page.js", import.meta.url), "utf8");
  const localizedNotFound = await readFile(new URL("../src/app/[locale]/not-found.js", import.meta.url), "utf8");
  const proxy = await readFile(new URL("../src/proxy.js", import.meta.url), "utf8");

  assert.match(catchAll, /import \{ notFound \} from "next\/navigation"/);
  assert.match(catchAll, /notFound\(\)/);
  assert.match(localizedNotFound, /useTranslations\("PublicStatus"\)/);
  assert.match(proxy, /pathname\.startsWith\("\/admin"\)/);
  assert.match(proxy, /matcher: "\/\(\(\?!api/);
});

test("loading fallbacks are below the locale layout and do not stream before apply notFound", async () => {
  const localeLoading = new URL("../src/app/[locale]/loading.js", import.meta.url);
  const trackLoading = await readFile(new URL("../src/app/[locale]/track/loading.js", import.meta.url), "utf8");
  const applyPage = await readFile(new URL("../src/app/[locale]/apply/[productId]/page.js", import.meta.url), "utf8");
  const serviceDetail = await readFile(new URL("../src/Components/ServiceDetail.jsx", import.meta.url), "utf8");

  await assert.rejects(readFile(localeLoading, "utf8"), { code: "ENOENT" });
  await assert.rejects(readFile(new URL("../src/app/[locale]/services/loading.js", import.meta.url), "utf8"), { code: "ENOENT" });
  assert.match(serviceDetail, /t\("loading"\)/);
  assert.match(trackLoading, /role="status"/);
  assert.match(applyPage, /notFound\(\)/);
});

test("public home and retry actions use the brand button states and global error loads CSS", async () => {
  const notFound = await readFile(new URL("../src/app/[locale]/not-found.js", import.meta.url), "utf8");
  const errorPage = await readFile(new URL("../src/app/[locale]/error.js", import.meta.url), "utf8");
  const globalError = await readFile(new URL("../src/app/global-error.js", import.meta.url), "utf8");
  const primaryButtonStates = [
    "bg-brand",
    "hover:bg-brand-light",
    "transition-colors duration-300",
    "focus-visible:outline-2",
    "motion-reduce:transition-none",
    "w-full",
    "sm:w-auto",
  ];

  for (const source of [notFound, errorPage, globalError]) {
    for (const state of primaryButtonStates) assert.ok(source.includes(state), `missing ${state}`);
  }
  assert.ok(globalError.includes('import "./globals.css"'));
});

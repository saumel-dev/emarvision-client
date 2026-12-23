import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const locales = ["en", "ar", "bn", "hi", "id"];

function leafKeys(value, prefix = "") {
  return Object.entries(value).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return child && typeof child === "object" && !Array.isArray(child)
      ? leafKeys(child, path)
      : [path];
  });
}

test("all five locale message files have the same keys", async () => {
  const messages = await Promise.all(locales.map(async (locale) => ({
    locale,
    value: JSON.parse(await readFile(new URL(`../messages/${locale}.json`, import.meta.url), "utf8")),
  })));
  const [english, ...translations] = messages;
  const expected = leafKeys(english.value).sort();

  for (const { locale, value } of translations) {
    assert.deepEqual(leafKeys(value).sort(), expected, `${locale} message keys differ from en`);
  }
});

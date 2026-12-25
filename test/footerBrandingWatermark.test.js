import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("footer watermark uses the dark-background branding logo and preserves its fallback and crop", async () => {
  const [footer, branding] = await Promise.all([
    readFile(new URL("../src/Components/Footer.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/app/lib/branding.js", import.meta.url), "utf8"),
  ]);
  assert.match(footer, /getBranding\(\)/);
  assert.match(footer, /src=\{branding\.watermark \|\| DEFAULT_BRANDING\.watermark\}/);
  assert.match(footer, /bg-\[#1A1036\]/);
  assert.match(footer, /aspect-\[1444\/128\] w-full overflow-hidden/);
  assert.match(footer, /object-cover object-bottom/);
  assert.match(footer, /opacity-20/);
  assert.match(branding, /watermark: record\?\.darkLogo \|\| DEFAULT_BRANDING\.watermark/);
  assert.match(branding, /watermark: "\/assets\/footer\/Wordmark\.svg"/);
});

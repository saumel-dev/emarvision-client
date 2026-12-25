import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

test("branding source is passed to the public navbar, protected admin shell and login", async () => {
  const [layout, navbar, adminLayout, shell, sidebar, login, helper] = await Promise.all([
    read("../src/app/[locale]/layout.js"), read("../src/Components/Navbar.jsx"),
    read("../src/app/admin/(protected)/layout.js"), read("../src/Components/admin/AdminShell.jsx"),
    read("../src/Components/admin/Sidebar.jsx"), read("../src/app/admin/login/page.js"),
    read("../src/app/lib/branding.js"),
  ]);
  assert.match(layout, /getBranding\(\)/); assert.match(layout, /<Navbar logos=\{logos\}/);
  assert.match(navbar, /<BrandLogo priority logos=\{logos\}/);
  assert.match(adminLayout, /getBranding\(\)/); assert.match(adminLayout, /logos=\{logos\}/);
  assert.match(shell, /logos\?\.darkLogo/); assert.match(shell, /logos=\{logos\}/);
  assert.match(sidebar, /BrandLogo className="h-8 w-auto" logos=\{logos\}/);
  assert.match(login, /getBranding\(\)/); assert.match(login, /AdminLoginForm logo=\{logos\.darkLogo\}/);
  assert.match(helper, /catch \{\s*return DEFAULT_BRANDING/);
});

test("branding cache is tagged for save/reset invalidation and organization JSON-LD uses it", async () => {
  const [api, page, helper] = await Promise.all([
    read("../src/app/api/admin/branding/route.js"), read("../src/app/[locale]/page.js"), read("../src/app/lib/branding.js"),
  ]);
  assert.equal((api.match(/revalidateTag\("site-branding", "max"\)/g) || []).length, 2);
  assert.match(helper, /tags: \["site-branding"\]/);
  assert.match(page, /logo: new URL\(branding\.darkLogo/);
  assert.match(page, /serializeJsonLd\(organization\)/);
});

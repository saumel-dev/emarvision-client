import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const base = new URL("../src/app/admin/(protected)/settings/", import.meta.url);

test("settings index redirects to company settings", async () => {
  const source = await readFile(new URL("page.js", base), "utf8");
  assert.match(source, /redirect\("\/admin\/settings\/company"\)/);
});

test("company and security routes preserve existing forms and share settings tabs", async () => {
  const [company, security, tabs, protectedLayout] = await Promise.all([
    readFile(new URL("company/page.js", base), "utf8"),
    readFile(new URL("security/page.js", base), "utf8"),
    readFile(new URL("SettingsTabs.jsx", base), "utf8"),
    readFile(new URL("../layout.js", base), "utf8"),
  ]);
  assert.match(company, /CompanyForm/);
  assert.match(security, /ChangePasswordForm/);
  assert.match(tabs, /\/admin\/settings\/company/);
  assert.match(tabs, /\/admin\/settings\/branding/);
  assert.match(tabs, /\/admin\/settings\/security/);
  assert.match(protectedLayout, /role !== "admin"/);
});

test("branding form and settings sidebar remain protected and active for all settings routes", async () => {
  const [branding, sidebar] = await Promise.all([
    readFile(new URL("branding/page.js", base), "utf8"),
    readFile(new URL("../../../../Components/admin/Sidebar.jsx", base), "utf8"),
  ]);
  assert.match(branding, /BrandingForm/);
  assert.match(branding, /SettingsTabs/);
  assert.match(sidebar, /href: "\/admin\/settings\/company", label: "Settings"/);
  assert.match(sidebar, /pathname\.startsWith\(href\)/);
});

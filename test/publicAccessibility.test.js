import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("interactive controls keep a visible keyboard focus indicator", async () => {
  const css = await read("src/app/globals.css");
  assert.match(css, /:where\(a, button, input, select, textarea, \[tabindex\]\):focus-visible/);
  assert.match(css, /outline: 2px solid #ac96f4/);
});

test("public RTL-sensitive components use logical alignment and keep LTR identifiers", async () => {
  const [search, tracker, wizard, loading, css] = await Promise.all([
    read("src/Components/admin/SearchInput.jsx"),
    read("src/Components/TrackerForm.jsx"),
    read("src/Components/ApplicationWizard.jsx"),
    read("src/app/[locale]/track/loading.js"),
    read("src/app/globals.css"),
  ]);

  assert.match(search, /absolute start-3/);
  assert.match(search, /ps-9 pe-8/);
  assert.match(search, /absolute end-2\.5/);
  assert.match(tracker, /id="tracking-code" dir="ltr"/);
  assert.match(tracker, /id="tracking-contact" dir="ltr"/);
  assert.match(wizard, /grid-cols-2 gap-2 sm:grid-cols-4/);
  assert.match(wizard, /dir="ltr" className="mt-2 break-all/);
  assert.match(css, /input\[type="email"\][\s\S]*input\[type="tel"\][\s\S]*direction: ltr/);
  assert.match(loading, /border-e-transparent/);
});

test("public and admin forms expose labels, errors and icon-button names without changing honeypots", async () => {
  const [contact, wizard, search, shell, password, detail] = await Promise.all([
    read("src/Components/ContactForm.jsx"),
    read("src/Components/ApplicationWizard.jsx"),
    read("src/Components/admin/SearchInput.jsx"),
    read("src/Components/admin/AdminShell.jsx"),
    read("src/app/admin/(protected)/settings/ChangePasswordForm.jsx"),
    read("src/Components/ServiceDetail.jsx"),
  ]);

  assert.match(contact, /htmlFor=\{id\}/);
  assert.match(contact, /aria-describedby=\{status === "error" \? "contact-form-error"/);
  assert.match(contact, /name="website" tabIndex=\{-1\} autoComplete="off" aria-hidden="true"/);
  assert.match(wizard, /aria-describedby=\{error \? "application-form-error"/);
  assert.match(wizard, /name="website" tabIndex=\{-1\} autoComplete="off"/);
  assert.match(search, /aria-label="Clear search"/);
  assert.match(shell, /aria-label="Open menu"/);
  assert.match(password, /aria-label=\{show \? "Hide password" : "Show password"\}/);
  assert.doesNotMatch(password, /tabIndex=\{-1\}/);
  assert.match(detail, /alt=\{text\(image\.alt\) \|\| name\}/);
});

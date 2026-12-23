import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("contact policy triggers reuse the existing dialog without submitting or navigating", async () => {
  const [contact, policies, footer] = await Promise.all([
    read("src/Components/ContactForm.jsx"),
    read("src/Components/PolicyDialogs.jsx"),
    read("src/Components/Footer.jsx"),
  ]);

  assert.equal((contact.match(/<button type="button"/g) ?? []).length >= 2, true);
  assert.match(contact, /slug: "terms"/);
  assert.match(contact, /slug: "privacy"/);
  assert.doesNotMatch(contact, /<a href="#"/);
  assert.match(contact, /event\.preventDefault\(\)/);
  assert.match(policies, /addEventListener\("open-policy-dialog"/);
  assert.match(policies, /openerRef\.current\?\.focus\?\.\(\)/);
  assert.match(policies, /if \(active && !dialogRef\.current\?\.open\) dialogRef\.current\?\.showModal\(\)/);
  assert.match(policies, /dialogRef\.current\?\.close\(\)/);
  assert.match(policies, /policyStatus === "loading" \? t\("policyLoading"\) : t\("policyUnavailable"\)/);
  assert.match(policies, /onClick=\{\(\) => void fetchPolicies\(\)\}/);
  assert.match(policies, /if \(policyStatus === "error"\) void fetchPolicies\(\)/);
  assert.match(policies, /window\.dispatchEvent\(new CustomEvent\("open-policy-dialog"/);
  assert.match(policies, /if \(!response\.ok\) throw new Error/);
  assert.match(policies, /const hasSections = Array\.isArray\(policy\?\.sections\) && policy\.sections\.length > 0/);
  assert.match(footer, /<PolicyDialogs\s*\/>/);
  assert.equal((policies.match(/<dialog\b/g) ?? []).length, 1);
});

test("public home and service FAQs remain rendered with their current interactions in all five locales", async () => {
  const [faq, detail, ...localeMessages] = await Promise.all([
    read("src/Components/Faq.jsx"),
    read("src/Components/ServiceDetail.jsx"),
    ...["en", "ar", "bn", "hi", "id"].map((locale) => read(`messages/${locale}.json`).then(JSON.parse)),
  ]);

  assert.match(faq, /const items = \[/);
  assert.match(faq, /aria-expanded=\{isOpen\}/);
  assert.match(faq, /aria-controls=\{`faq-panel-\$\{key\}`\}/);
  assert.match(faq, /setOpenIndex\(\(current\) => \(current === i \? null : i\)\)/);
  assert.match(detail, /description\?\.faqs\?\.length > 0/);
  assert.match(detail, /<details/);
  assert.match(detail, /<summary/);
  for (const messages of localeMessages) {
    assert.match(messages.Footer.form.terms, /<terms>.*<\/terms>/);
    assert.match(messages.Footer.form.terms, /<privacy>.*<\/privacy>/);
    assert.equal(typeof messages.Footer.policyLoading, "string");
    assert.equal(typeof messages.Footer.policyUnavailable, "string");
    assert.equal(typeof messages.Footer.retryPolicy, "string");
  }
});

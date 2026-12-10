import test from "node:test";
import assert from "node:assert/strict";
import { buildApplicationEmail, smtpConfig } from "../src/app/lib/applicationEmail.js";

function application(locale = "en") {
  return { applicant: { name: "A <B> & C", email: "customer@example.com", locale }, service: { name: "Service <script>" }, createdAt: "2026-12-10T00:00:00.000Z", trackingCode: "EMV-2026-ABCDEF123456", payment: { method: "deferred" } };
}

test("builds all supported locales and Arabic RTL", () => {
  for (const locale of ["en", "ar", "bn", "hi", "id"]) {
    const email = buildApplicationEmail({ application: application(locale), trackingEnabled: true, baseUrl: "https://example.com", company: {} });
    assert.equal(email.locale, locale);
    assert.match(email.html, new RegExp(`lang=\\"${locale}\\"`));
    assert.match(email.html, /EMV-2026-ABCDEF123456/);
    if (locale === "ar") assert.match(email.html, /dir="rtl"/);
  }
});

test("omits tracking code and link when tracking is disabled", () => {
  const email = buildApplicationEmail({ application: application(), trackingEnabled: false, baseUrl: "https://example.com", company: {} });
  assert.doesNotMatch(email.html, /EMV-2026/);
  assert.doesNotMatch(email.text, /tracking|track/i);
});

test("escapes user content and prevents header injection", () => {
  const email = buildApplicationEmail({ application: { ...application(), trackingCode: "EMV-2026-ABCDEF123456\r\nBcc: evil@example.com" }, trackingEnabled: true, baseUrl: "https://example.com", company: {} });
  assert.match(email.html, /A &lt;B&gt; &amp; C/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.doesNotMatch(email.subject, /[\r\n]/);
});

test("does not invent company details when config is empty", () => {
  const email = buildApplicationEmail({ application: application(), trackingEnabled: true, baseUrl: "https://example.com", company: {} });
  assert.doesNotMatch(email.html, /XXXX/);
});

test("skips SMTP when required configuration is absent", () => {
  const saved = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"].map((name) => [name, process.env[name]]);
  for (const name of ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"]) delete process.env[name];
  assert.equal(smtpConfig(), null);
  for (const [name, value] of saved) { if (value === undefined) delete process.env[name]; else process.env[name] = value; }
});

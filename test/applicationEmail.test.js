import test from "node:test";
import assert from "node:assert/strict";
import { buildApplicationEmail, buildInquiryEmail, checkInquiryEmailRateLimit, sendMail, smtpConfig } from "../src/app/lib/applicationEmail.js";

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

test("builds inquiry replies in five languages, with RTL and no message echo", () => {
  for (const locale of ["en", "ar", "bn", "hi", "id"]) {
    const email = buildInquiryEmail({ inquiry: { locale, name: "A <B> & C", serviceReference: { title: "Service <script>" }, message: "Do not echo this private message" }, responseTime: "within 1 business day", replyAddress: "help@example.com", company: {} });
    assert.equal(email.locale, locale);
    assert.match(email.html, new RegExp(`lang=\\"${locale}\\"`));
    assert.match(email.html, locale === "ar" ? /dir="rtl"/ : /dir="ltr"/);
    assert.match(email.html, /A &lt;B&gt; &amp; C/);
    assert.doesNotMatch(email.html, /<script>|Do not echo this private message/);
    assert.doesNotMatch(email.text, /Do not echo this private message/);
    assert.doesNotMatch(email.subject, /[\r\n]/);
  }
});

test("enforces inquiry recipient and IP rate-limit windows", async () => {
  const calls = []; const limiter = async (key, limit, windowMs) => { calls.push({ key, limit, windowMs }); return true; };
  assert.deepEqual(await checkInquiryEmailRateLimit("person@example.com", "198.51.100.10", limiter), { allowed: true });
  assert.deepEqual(calls.map((call) => [call.limit, call.windowMs]), [[1, 3600000], [2, 86400000], [5, 3600000]]);
  const limited = await checkInquiryEmailRateLimit("person@example.com", "198.51.100.10", async (key) => !key.includes("recipient-hour"));
  assert.deepEqual(limited, { allowed: false, reason: "Recipient hourly limit reached" });
});

test("retries SMTP connection failures at most once and closes mock transports", async () => {
  let attempts = 0; let closes = 0;
  const result = await sendMail({}, {}, () => ({
    async sendMail() { attempts += 1; if (attempts === 1) throw Object.assign(new Error("private error"), { code: "ECONNECTION", command: "CONN" }); return { accepted: true }; },
    close() { closes += 1; },
  }));
  assert.deepEqual(result, { accepted: true });
  assert.equal(attempts, 2);
  assert.equal(closes, 2);
});

test("does not retry SMTP errors after connection establishment", async () => {
  let attempts = 0; let closes = 0;
  await assert.rejects(sendMail({}, {}, () => ({
    async sendMail() { attempts += 1; throw Object.assign(new Error("private error"), { code: "EAUTH", command: "AUTH" }); },
    close() { closes += 1; },
  })));
  assert.equal(attempts, 1);
  assert.equal(closes, 1);
});

import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/applications/checkout/route.js";
import { GET as checkoutReturn } from "../src/app/api/applications/checkout/return/route.js";

test("checkout route verifies tracking contact, stores successIndicator server-side, and never returns it", async () => {
  const envKeys = ["MPGS_CHECKOUT_ENABLED", "MPGS_ENVIRONMENT", "MPGS_API_BASE_URL", "MPGS_API_VERSION", "MPGS_MERCHANT_ID", "MPGS_API_PASSWORD", "NEXT_PUBLIC_BASE_URL"];
  const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const previousFetch = globalThis.fetch;
  Object.assign(process.env, {
    MPGS_CHECKOUT_ENABLED: "true", MPGS_ENVIRONMENT: "test", MPGS_API_BASE_URL: "https://gateway.example.test",
    MPGS_API_VERSION: "100", MPGS_MERCHANT_ID: "TEST123", MPGS_API_PASSWORD: "private-password",
    NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
  });
  let saved = false;
  globalThis.__securityCheckoutApplication = {
    trackingCode: "EMV-2026-test",
    applicant: { email: "person@example.test", phone: "" },
    service: { pricing: { currency: "SAR" } },
    payment: { method: "onlineCard", status: "pending", amount: 80, mpgsOrderId: "", mpgsSessionId: "", mpgsSuccessIndicator: "", mpgsAttempts: [] },
    async save() { saved = true; },
  };
  globalThis.fetch = async (_url, options) => {
    assert.match(options.headers.Authorization, /^Basic /);
    return { ok: true, json: async () => ({ session: { id: "SESSION000000000000000000000000000" }, successIndicator: "private-success-indicator" }) };
  };
  try {
    globalThis.__securityRateLimitResult = false;
    const limited = await POST({ headers: new Headers({ "x-forwarded-for": "203.0.113.10" }), json: async () => ({ trackingCode: "EMV-2026-test", contact: "person@example.test", locale: "en" }) });
    assert.equal(limited.status, 429);
    delete globalThis.__securityRateLimitResult;
    const response = await POST({ headers: new Headers({ "x-forwarded-for": "203.0.113.10" }), json: async () => ({ trackingCode: "EMV-2026-test", contact: "person@example.test", locale: "en" }) });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.sessionId, "SESSION000000000000000000000000000");
    assert.equal(Object.hasOwn(payload, "successIndicator"), false);
    assert.equal(JSON.stringify(payload).includes("private-success-indicator"), false);
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsSuccessIndicator, "private-success-indicator");
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsAttempts.length, 1);
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsAttempts[0].orderId, globalThis.__securityCheckoutApplication.payment.mpgsOrderId);
    assert.equal(saved, true);
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__securityRateLimitResult;
  }
});

test("starting a fresh attempt reconciles and preserves every earlier attempt first", async () => {
  const envKeys = ["MPGS_CHECKOUT_ENABLED", "MPGS_ENVIRONMENT", "MPGS_API_BASE_URL", "MPGS_API_VERSION", "MPGS_MERCHANT_ID", "MPGS_API_PASSWORD", "NEXT_PUBLIC_BASE_URL"];
  const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const previousFetch = globalThis.fetch;
  Object.assign(process.env, {
    MPGS_CHECKOUT_ENABLED: "true", MPGS_ENVIRONMENT: "test", MPGS_API_BASE_URL: "https://gateway.example.test",
    MPGS_API_VERSION: "100", MPGS_MERCHANT_ID: "TEST123", MPGS_API_PASSWORD: "private-password",
    NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
  });
  let saved = false;
  globalThis.__securityCheckoutApplication = {
    trackingCode: "EMV-2026-test", applicant: { email: "person@example.test", phone: "", locale: "en" },
    service: { pricing: { currency: "SAR" } },
    payment: { method: "onlineCard", status: "pending", amount: 80, mpgsAttempts: [{ orderId: "EMV-old", sessionId: "old-session", successIndicator: "old-indicator", amount: 80, currency: "SAR", state: "initiated", gatewayStatus: "INITIATED" }] },
    async save() { saved = true; },
  };
  let retrievals = 0;
  globalThis.fetch = async (url, options) => {
    if (options.method === "GET") {
      retrievals++;
      assert.match(url, /\/order\/EMV-old$/);
      return { ok: true, json: async () => ({ result: "SUCCESS", id: "EMV-old", amount: "80.00", currency: "SAR", status: "INITIATED", transaction: [] }) };
    }
    return { ok: true, json: async () => ({ session: { id: "SESSION000000000000000000000000002" }, successIndicator: "next-indicator" }) };
  };
  try {
    const response = await POST({ headers: new Headers({ "x-forwarded-for": "203.0.113.11" }), json: async () => ({ trackingCode: "EMV-2026-test", contact: "person@example.test", locale: "en" }) });
    assert.equal(response.status, 200);
    assert.equal(retrievals, 1);
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsAttempts.length, 2);
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsAttempts[0].orderId, "EMV-old");
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsAttempts[0].state, "pending");
    assert.equal(saved, true);
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__securityRateLimitResult;
  }
});

test("browser return checks its attempt indicator, then retrieves and verifies the order before paid", async () => {
  const envKeys = ["MPGS_CHECKOUT_ENABLED", "MPGS_ENVIRONMENT", "MPGS_API_BASE_URL", "MPGS_API_VERSION", "MPGS_MERCHANT_ID", "MPGS_API_PASSWORD", "NEXT_PUBLIC_BASE_URL"];
  const previousEnv = Object.fromEntries(envKeys.map((key) => [key, process.env[key]]));
  const previousFetch = globalThis.fetch;
  Object.assign(process.env, {
    MPGS_CHECKOUT_ENABLED: "true", MPGS_ENVIRONMENT: "test", MPGS_API_BASE_URL: "https://gateway.example.test",
    MPGS_API_VERSION: "100", MPGS_MERCHANT_ID: "TEST123", MPGS_API_PASSWORD: "private-password",
    NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
  });
  const application = {
    trackingCode: "EMV-2026-ABCDEF123456",
    applicant: { locale: "en" },
    payment: { method: "onlineCard", status: "pending", verifiedBy: "", verifiedAt: null, mpgsAttempts: [{ orderId: "EMV-return", sessionId: "session", successIndicator: "browser-indicator", amount: 25.5, currency: "SAR", state: "initiated" }] },
    async save() { this.saved = true; },
  };
  globalThis.__securityCheckoutApplication = application;
  let retrievals = 0;
  globalThis.fetch = async () => {
    retrievals++;
    return { ok: true, json: async () => ({ result: "SUCCESS", id: "EMV-return", amount: "25.50", currency: "SAR", status: "CAPTURED", transaction: [{ result: "SUCCESS", id: "TX-1", transaction: { id: "TX-1", type: "PAYMENT", amount: "25.50", currency: "SAR" } }] }) };
  };
  try {
    const invalid = await checkoutReturn({ url: "https://shop.example.test/api/applications/checkout/return?mpgsOrderId=EMV-return&resultIndicator=wrong", headers: new Headers({ "x-forwarded-for": "203.0.113.12" }) });
    assert.equal(invalid.status, 303);
    assert.equal(new URL(invalid.headers.get("location")).searchParams.get("checkout"), "return");
    assert.equal(new URL(invalid.headers.get("location")).searchParams.get("trackingCode"), application.trackingCode);
    assert.equal(new URL(invalid.headers.get("location")).searchParams.get("mpgsOrderId"), "EMV-return");
    assert.equal(application.payment.status, "pending");
    assert.equal(retrievals, 0);
    const verified = await checkoutReturn({ url: "https://shop.example.test/api/applications/checkout/return?mpgsOrderId=EMV-return&resultIndicator=browser-indicator", headers: new Headers({ "x-forwarded-for": "203.0.113.12" }) });
    assert.equal(verified.status, 303);
    const location = new URL(verified.headers.get("location"));
    assert.equal(location.searchParams.get("checkout"), "return");
    assert.equal(location.searchParams.get("trackingCode"), application.trackingCode);
    assert.equal(location.searchParams.get("mpgsOrderId"), "EMV-return");
    assert.equal(location.searchParams.has("status"), false);
    assert.notEqual(location.searchParams.get("checkout"), "paid");
    assert.equal(location.searchParams.has("email"), false);
    assert.equal(location.searchParams.has("phone"), false);
    assert.equal(retrievals, 1);
    assert.equal(application.payment.status, "paid");
    assert.equal(application.payment.mpgsAttempts[0].state, "paid");
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    delete globalThis.__securityCheckoutApplication;
    delete globalThis.__securityRateLimitResult;
  }
});

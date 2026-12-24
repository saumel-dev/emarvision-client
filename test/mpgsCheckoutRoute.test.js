import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../src/app/api/applications/checkout/route.js";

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
    payment: { method: "onlineCard", status: "pending", amount: 80, mpgsOrderId: "", mpgsSessionId: "", mpgsSuccessIndicator: "" },
    async save() { saved = true; },
  };
  globalThis.fetch = async (_url, options) => {
    assert.match(options.headers.Authorization, /^Basic /);
    return { ok: true, json: async () => ({ session: { id: "SESSION000000000000000000000000000" }, successIndicator: "private-success-indicator" }) };
  };
  try {
    const response = await POST({ json: async () => ({ trackingCode: "EMV-2026-test", contact: "person@example.test", locale: "en" }) });
    assert.equal(response.status, 200);
    const payload = await response.json();
    assert.equal(payload.sessionId, "SESSION000000000000000000000000000");
    assert.equal(Object.hasOwn(payload, "successIndicator"), false);
    assert.equal(JSON.stringify(payload).includes("private-success-indicator"), false);
    assert.equal(globalThis.__securityCheckoutApplication.payment.mpgsSuccessIndicator, "private-success-indicator");
    assert.equal(saved, true);
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of envKeys) {
      if (previousEnv[key] === undefined) delete process.env[key];
      else process.env[key] = previousEnv[key];
    }
    delete globalThis.__securityCheckoutApplication;
  }
});

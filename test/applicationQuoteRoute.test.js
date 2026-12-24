import test from "node:test";
import assert from "node:assert/strict";
import { getQuoteCalculationError } from "../src/app/lib/quoteErrors.js";
import { POST as createQuote } from "../src/app/api/applications/quote/route.js";

function quoteRequest(data = {}) {
  return { json: async () => ({ productId: "svc", packageId: "", ...data }) };
}

test("unexpected quote errors are logged server-side and hidden from the client", async () => {
  const originalError = console.error;
  const logged = [];
  console.error = (...args) => logged.push(args);

  try {
    const response = getQuoteCalculationError(new Error("internal pricing detail"), (...args) => logged.push(args));
    assert.equal(response.status, 400);
    assert.deepEqual(response.body, { error: "Could not calculate the price." });
    assert.equal(logged.length, 1);
    assert.equal(logged[0][0], "Application quote calculation failed:");
    assert.equal(logged[0][1].message, "internal pricing detail");
    assert.doesNotMatch(JSON.stringify(logged), /applicant name|phone|email/i);
  } finally {
    console.error = originalError;
  }
});

test("known quote input errors keep their safe specific messages", async () => {
  const originalError = console.error;
  console.error = () => assert.fail("input validation errors should not be logged");
  try {
    for (const message of ["Selected package is unavailable.", "Select a package."]) {
      const response = getQuoteCalculationError(new Error(message), console.error);
      assert.equal(response.status, 400);
      assert.deepEqual(response.body, { error: message });
    }
  } finally {
    console.error = originalError;
  }
});

test("quote offers bank transfer only and reports when a priced application has no active method", async () => {
  globalThis.__securityProduct = { productId: "svc" };
  globalThis.__securityConfig = {
    description: { status: "active" },
    pricing: { enabled: true, mode: "fixed", basePrice: 100, currency: "SAR" },
    payment: { enabled: true, collection: "full", methods: { onlineCard: true, bankTransfer: true, deferred: true } },
  };
  const bankQuote = await createQuote(quoteRequest());
  assert.equal(bankQuote.status, 200);
  assert.deepEqual((await bankQuote.json()).paymentMethods, ["bankTransfer"]);

  globalThis.__securityConfig.payment.methods.bankTransfer = false;
  const noMethodQuote = await createQuote(quoteRequest());
  assert.equal(noMethodQuote.status, 200);
  const unavailable = await noMethodQuote.json();
  assert.deepEqual(unavailable.paymentMethods, []);
  assert.equal(unavailable.paymentUnavailable, true);
});

test("free and quote-based services do not require a payment method", async () => {
  globalThis.__securityProduct = { productId: "svc" };
  globalThis.__securityConfig = {
    description: { status: "active" },
    pricing: { enabled: true, mode: "fixed", basePrice: 0, currency: "SAR" },
    payment: { enabled: true, collection: "full", methods: { onlineCard: false, bankTransfer: false, deferred: true } },
  };
  const freeQuote = await createQuote(quoteRequest());
  assert.equal((await freeQuote.json()).paymentUnavailable, false);

  globalThis.__securityConfig.pricing.mode = "contact";
  const serviceQuote = await createQuote(quoteRequest());
  const quoteData = await serviceQuote.json();
  assert.equal(quoteData.amount.quoteRequested, true);
  assert.deepEqual(quoteData.paymentMethods, []);
  assert.equal(quoteData.paymentUnavailable, false);
});

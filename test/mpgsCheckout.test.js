import test from "node:test";
import assert from "node:assert/strict";
import { initiateMpgsCheckout, makeMpgsOrderId } from "../src/app/lib/mpgsCheckout.js";
import { getCustomerPaymentMethods, isMpgsCheckoutEnabled } from "../src/app/lib/paymentState.js";

const enabledEnv = {
  MPGS_CHECKOUT_ENABLED: "true",
  MPGS_ENVIRONMENT: "test",
  MPGS_API_BASE_URL: "https://gateway.example.test",
  MPGS_API_VERSION: "100",
  MPGS_MERCHANT_ID: "TEST123",
  MPGS_API_PASSWORD: "not-for-client-or-logs",
  NEXT_PUBLIC_BASE_URL: "https://shop.example.test",
};

test("MPGS option remains unavailable unless the explicit flag, test mode and required env are present", () => {
  assert.equal(isMpgsCheckoutEnabled({ ...enabledEnv, MPGS_CHECKOUT_ENABLED: "" }), false);
  assert.equal(isMpgsCheckoutEnabled({ ...enabledEnv, MPGS_ENVIRONMENT: "live" }), false);
  assert.equal(isMpgsCheckoutEnabled({ ...enabledEnv, MPGS_API_BASE_URL: "https://ap-gateway.mastercard.com" }), false);
  assert.equal(isMpgsCheckoutEnabled({ ...enabledEnv, MPGS_API_PASSWORD: "" }), false);
  assert.deepEqual(getCustomerPaymentMethods({ enabled: true, methods: { bankTransfer: true, onlineCard: true } }, enabledEnv), ["bankTransfer", "onlineCard"]);
  assert.deepEqual(getCustomerPaymentMethods({ enabled: true, methods: { onlineCard: true } }), []);
});

test("MPGS checkout sends a server-calculated SAR amount and returns no success indicator to the browser", async () => {
  let request;
  const checkout = await initiateMpgsCheckout({
    amount: 25.5,
    locale: "bn",
    env: enabledEnv,
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ session: { id: "SESSION000000000000000000000000000" }, successIndicator: "private-success-indicator" }) };
    },
  });
  const requestBody = JSON.parse(request.options.body);
  assert.equal(request.url, "https://gateway.example.test/api/rest/version/100/merchant/TEST123/session");
  assert.equal(request.options.headers.Authorization, `Basic ${Buffer.from("merchant.TEST123:not-for-client-or-logs").toString("base64")}`);
  assert.equal(requestBody.apiOperation, "INITIATE_CHECKOUT");
  assert.equal(requestBody.interaction.operation, "PURCHASE");
  assert.equal(requestBody.order.amount, "25.50");
  assert.equal(requestBody.order.currency, "SAR");
  assert.equal(requestBody.order.id.length <= 40, true);
  assert.equal(checkout.orderId, requestBody.order.id);
  assert.equal(checkout.sessionId, "SESSION000000000000000000000000000");
  assert.equal(Object.hasOwn(checkout, "successIndicator"), true);
  assert.match(checkout.scriptUrl, /\/static\/checkout\/checkout\.min\.js$/);
  assert.equal(checkout.successIndicator, "private-success-indicator");
  const nextAttempt = await initiateMpgsCheckout({ amount: 25.5, env: enabledEnv, fetchImpl: async () => ({ ok: true, json: async () => ({ session: { id: "SESSION000000000000000000000000001" }, successIndicator: "another-private-indicator" }) }) });
  assert.notEqual(nextAttempt.orderId, checkout.orderId);
  assert.equal(makeMpgsOrderId().length, 40);
});

test("MPGS gateway failures become generic errors without exposing response or password values", async () => {
  await assert.rejects(
    initiateMpgsCheckout({ amount: 1, env: enabledEnv, fetchImpl: async () => { throw new Error("password leaked by upstream"); } }),
    (error) => error.message === "Could not start card checkout." && !error.message.includes("password"),
  );
});

import { randomUUID } from "node:crypto";
import { isMpgsCheckoutEnabled } from "@/app/lib/paymentState";

export function getMpgsCheckoutConfig(env = process.env) {
  if (!isMpgsCheckoutEnabled(env)) return null;
  const baseUrl = new URL(env.MPGS_API_BASE_URL);
  return {
    apiBaseUrl: baseUrl.origin,
    apiVersion: "100",
    merchantId: env.MPGS_MERCHANT_ID,
    apiPassword: env.MPGS_API_PASSWORD,
    siteUrl: new URL(env.NEXT_PUBLIC_BASE_URL).origin,
  };
}

export function makeMpgsOrderId() {
  return `EMV-${randomUUID()}`;
}

export async function initiateMpgsCheckout({ amount, locale = "en", orderId = makeMpgsOrderId(), fetchImpl = fetch, env = process.env }) {
  const config = getMpgsCheckoutConfig(env);
  if (!config) throw new Error("MPGS checkout is not configured.");
  if (!Number.isFinite(amount) || amount <= 0 || !["en", "ar", "bn", "hi", "id"].includes(locale)) throw new Error("Invalid checkout details.");
  if (typeof orderId !== "string" || !orderId || orderId.length > 40) throw new Error("Invalid checkout order ID.");
  const endpoint = `${config.apiBaseUrl}/api/rest/version/${config.apiVersion}/merchant/${encodeURIComponent(config.merchantId)}/session`;
  const credentials = Buffer.from(`merchant.${config.merchantId}:${config.apiPassword}`).toString("base64");
  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        apiOperation: "INITIATE_CHECKOUT",
        interaction: {
          operation: "PURCHASE",
          merchant: { name: "Emarvision" },
          returnUrl: `${config.siteUrl}/api/applications/checkout/return?mpgsOrderId=${encodeURIComponent(orderId)}`,
          cancelUrl: `${config.siteUrl}/${locale}/apply?checkout=cancelled`,
        },
        order: { id: orderId, amount: amount.toFixed(2), currency: "SAR" },
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Gateway request failed.");
    const result = await response.json();
    if (typeof result?.session?.id !== "string" || typeof result?.successIndicator !== "string") throw new Error("Gateway response was incomplete.");
    return { orderId, sessionId: result.session.id, successIndicator: result.successIndicator, scriptUrl: `${config.apiBaseUrl}/static/checkout/checkout.min.js` };
  } catch {
    throw new Error("Could not start card checkout.");
  }
}

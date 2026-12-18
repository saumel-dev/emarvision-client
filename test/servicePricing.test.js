import test from "node:test";
import assert from "node:assert/strict";
import { calculateServiceDisplayPrice, getServiceCatalogPrice, getServicePriceBase } from "../src/app/lib/servicePricing.js";

test("uses the lowest package and applies enabled VAT and fees", () => {
  const pricing = {
    enabled: true,
    mode: "fixed",
    basePrice: 100,
    vat: { enabled: true, type: "percentage", value: 10 },
    extraFee: { enabled: true, type: "fixed", value: 3 },
    packages: [{ price: 80 }, { price: 90 }],
  };

  assert.equal(getServicePriceBase(pricing), 80);
  assert.equal(calculateServiceDisplayPrice(pricing), 91);
  assert.equal(getServiceCatalogPrice(pricing, 999), 91);
});

test("falls back to the product price for contact or disabled pricing", () => {
  assert.equal(calculateServiceDisplayPrice({ enabled: true, mode: "contact" }), null);
  assert.equal(getServiceCatalogPrice({ enabled: true, mode: "contact" }, 2435), 2435);
  assert.equal(getServiceCatalogPrice({ enabled: false, mode: "fixed" }, 2435), 2435);
});

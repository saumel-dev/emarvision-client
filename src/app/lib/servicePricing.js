function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function fee(amount, setting = {}) {
  if (!setting.enabled) return 0;
  return setting.type === "percentage"
    ? amount * Number(setting.value || 0) / 100
    : Number(setting.value || 0);
}

// The customer-facing catalog price uses the lowest package price when tiers exist.
export function getServicePriceBase(pricing) {
  const packagePrices = (pricing?.packages ?? [])
    .map((item) => Number(item.price))
    .filter((value) => Number.isFinite(value) && value >= 0);

  return packagePrices.length
    ? Math.min(...packagePrices)
    : Number(pricing?.basePrice) || 0;
}

export function calculateServiceDisplayPrice(pricing) {
  if (!pricing?.enabled || pricing.mode === "contact") return null;

  const base = getServicePriceBase(pricing);
  return roundMoney(base + fee(base, pricing.vat) + fee(base, pricing.extraFee));
}

export function getServiceCatalogPrice(pricing, fallback = 0) {
  return calculateServiceDisplayPrice(pricing) ?? (Number(fallback) || 0);
}

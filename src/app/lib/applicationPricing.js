function fee(amount, setting = {}) {
  if (!setting.enabled) return 0;
  return setting.type === "percentage" ? amount * Number(setting.value || 0) / 100 : Number(setting.value || 0);
}

export function calculateApplicationPrice(config, packageId = "") {
  const pricing = config?.pricing;
  if (!pricing?.enabled) return { quoteRequested: true, base: 0, vat: 0, fee: 0, total: 0, deposit: 0, currency: pricing?.currency || "SAR" };
  if (pricing.mode === "contact") return { quoteRequested: true, base: 0, vat: 0, fee: 0, total: 0, deposit: 0, currency: pricing.currency || "SAR" };
  const selected = packageId ? pricing.packages?.find((item) => String(item._id) === packageId) : null;
  if (packageId && !selected) throw new Error("Selected package is unavailable.");
  if (!packageId && pricing.packages?.length) throw new Error("Select a package.");
  const base = Number(selected?.price ?? pricing.basePrice);
  if (!Number.isFinite(base) || base < 0) throw new Error("Service price is invalid.");
  const vat = fee(base, pricing.vat);
  const extraFee = fee(base, pricing.extraFee);
  const total = Math.round((base + vat + extraFee) * 100) / 100;
  const payment = config.payment;
  let deposit = total;
  if (payment?.enabled && payment.collection === "deposit") {
    deposit = payment.deposit?.type === "percentage" ? total * Number(payment.deposit.value || 0) / 100 : Number(payment.deposit.value || 0);
    if (!Number.isFinite(deposit) || deposit < 0 || deposit > total) throw new Error("Configured deposit is invalid.");
  }
  return { quoteRequested: false, base: Math.round(base * 100) / 100, vat: Math.round(vat * 100) / 100, fee: Math.round(extraFee * 100) / 100, total, deposit: Math.round(deposit * 100) / 100, currency: String(pricing.currency || "SAR").toUpperCase() };
}

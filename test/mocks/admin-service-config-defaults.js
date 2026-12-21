export function createDefaultServiceConfig(productId, price) {
  return { productId, pricing: { basePrice: price }, description: {}, documents: {}, applicationForm: {}, payment: {}, tracking: {} };
}

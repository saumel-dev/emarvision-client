// Classification for the existing catalog. The classification is based on each
// record's stored title and description, not on its category alone.
//
// Product IDs 21-51 are consulting, implementation, managed, training, audit,
// assessment, testing, or integration offerings. IDs 67-70 and 83 are also
// delivered services. Every other existing catalog ID is a software, template,
// package, platform, or other deliverable product.
export const serviceProductIds = [
  "21", "22", "23", "24", "25", "26", "27", "28", "29", "30",
  "31", "32", "33", "34", "35", "36", "37", "38", "39", "40",
  "41", "42", "43", "44", "45", "46", "47", "48", "49", "50",
  "51", "67", "68", "69", "70", "83",
];

const serviceIds = new Set(serviceProductIds);

export const itemTypeByProductId = Object.fromEntries(
  Array.from({ length: 88 }, (_, index) => {
    const productId = String(index + 1).padStart(2, "0");
    return [productId, serviceIds.has(productId) ? "service" : "product"];
  })
);

export function getItemType(productId) {
  return itemTypeByProductId[productId];
}

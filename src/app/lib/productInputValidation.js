const CREATE_FIELDS = [
  "productId", "itemType", "category", "price", "oldPrice", "visible", "coverImage",
  "discountType", "discountValue", "titleEn", "titleAr", "titleBn", "titleHi", "titleId",
  "descriptionEn", "descriptionAr", "descriptionBn", "descriptionHi", "descriptionId",
];
const UPDATE_FIELDS = CREATE_FIELDS.filter((field) => field !== "productId");
const TEXT_LIMITS = {
  productId: 200, category: 200, coverImage: 8192, discountType: 40,
  titleEn: 2000, titleAr: 2000, titleBn: 2000, titleHi: 2000, titleId: 2000,
  descriptionEn: 20000, descriptionAr: 20000, descriptionBn: 20000,
  descriptionHi: 20000, descriptionId: 20000,
};

function objectBody(body) {
  return body !== null && typeof body === "object" && !Array.isArray(body);
}

function numeric(value, nullable = false) {
  if (nullable && (value === null || value === "")) return { ok: true, value: null };
  if (typeof value !== "number" && !(typeof value === "string" && value.trim())) return { ok: false };
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 1_000_000_000
    ? { ok: true, value: parsed }
    : { ok: false };
}

function boolean(value) {
  if (typeof value === "boolean") return { ok: true, value };
  if (value === "true") return { ok: true, value: true };
  if (value === "false") return { ok: true, value: false };
  return { ok: false };
}

export function validateProductInput(body, { create = false } = {}) {
  if (!objectBody(body)) return { error: "Invalid product data." };
  const allowed = create ? CREATE_FIELDS : UPDATE_FIELDS;
  const value = {};
  for (const field of allowed) if (Object.hasOwn(body, field)) value[field] = body[field];

  if (create && (!Object.hasOwn(value, "productId") || !Object.hasOwn(value, "itemType") || !Object.hasOwn(value, "category") || !Object.hasOwn(value, "price") || !Object.hasOwn(value, "titleEn"))) {
    return { error: "Missing required fields." };
  }
  if (value.itemType !== undefined && !["product", "service"].includes(value.itemType)) return { error: "Invalid product data." };
  if (create && !["product", "service"].includes(value.itemType)) return { error: "Invalid product data." };
  if (value.discountType !== undefined && !["none", "percentage", "fixed"].includes(value.discountType)) return { error: "Invalid product data." };

  for (const [field, max] of Object.entries(TEXT_LIMITS)) {
    if (value[field] === undefined) continue;
    if (typeof value[field] !== "string" || value[field].length > max || (create && ["productId", "category", "titleEn"].includes(field) && !value[field].trim())) return { error: "Invalid product data." };
  }
  for (const field of ["price", "oldPrice", "discountValue"]) {
    if (value[field] === undefined) continue;
    const parsed = numeric(value[field], field === "oldPrice");
    if (!parsed.ok) return { error: "Invalid product data." };
    value[field] = parsed.value;
  }
  if (value.visible !== undefined) {
    const parsed = boolean(value.visible);
    if (!parsed.ok) return { error: "Invalid product data." };
    value.visible = parsed.value;
  }
  if (value.discountValue === undefined && create) value.discountValue = 0;
  if (value.discountType === undefined && create) value.discountType = "none";
  if (value.coverImage === undefined && create) value.coverImage = "";
  if (value.oldPrice === undefined && create) value.oldPrice = null;
  if (value.visible === undefined && create) value.visible = true;
  for (const field of ["titleAr", "titleBn", "titleHi", "titleId", "descriptionEn", "descriptionAr", "descriptionBn", "descriptionHi", "descriptionId"]) {
    if (value[field] === undefined && create) value[field] = "";
  }
  return { value };
}

export function isValidProductObjectId(id) {
  return typeof id === "string" && /^[a-f\d]{24}$/i.test(id);
}

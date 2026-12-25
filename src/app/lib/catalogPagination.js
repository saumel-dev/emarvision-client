export function parseCatalogPagination(searchParams) {
  return {
    page: safePositiveInteger(searchParams.get("page"), 1, 1_000_000),
    limit: safePositiveInteger(searchParams.get("limit"), 100, 100),
  };
}

export function paginateCatalogItems(items, page, limit) {
  const offset = (page - 1) * limit;
  return Number.isSafeInteger(offset) ? items.slice(offset, offset + limit) : [];
}

function safePositiveInteger(value, fallback, maximum) {
  if (value === null || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) return fallback;
  return parsed;
}

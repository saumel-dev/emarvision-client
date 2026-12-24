export const ADMIN_PAGE_SIZE = 20;

export function resolveAdminPage(requestedPage, total, pageSize = ADMIN_PAGE_SIZE) {
  const rawPage = Array.isArray(requestedPage) ? requestedPage[0] : requestedPage;
  const parsedPage = typeof rawPage === "string" || typeof rawPage === "number" ? Number(rawPage) : 1;
  const requested = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const safeTotal = Number.isSafeInteger(total) && total > 0 ? total : 0;
  const safePageSize = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : ADMIN_PAGE_SIZE;
  const pages = Math.max(1, Math.ceil(safeTotal / safePageSize));
  const page = Math.min(requested, pages);
  return { page, pages, pageSize: safePageSize, skip: (page - 1) * safePageSize };
}

export function adminPaginationHref(pathname, searchParams, page) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams || {})) {
    if (key === "page" || value === undefined) continue;
    const values = Array.isArray(value) ? value : [value];
    for (const item of values) {
      if (typeof item === "string" && item !== "") params.append(key, item);
    }
  }
  params.set("page", String(page));
  return `${pathname}?${params.toString()}`;
}

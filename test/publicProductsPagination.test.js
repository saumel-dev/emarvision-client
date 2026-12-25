import test from "node:test";
import assert from "node:assert/strict";
import { paginateCatalogItems, parseCatalogPagination } from "../src/app/lib/catalogPagination.js";
import { PUBLIC_CATALOG_CACHE_CONTROL } from "../src/app/lib/httpCache.js";

const params = (query) => new URLSearchParams(query);
const items = (count) => Array.from({ length: count }, (_, index) => ({ productId: String(index + 1).padStart(4, "0") }));

test("catalog pagination preserves every item once across full and partial pages", () => {
  for (const count of [101, 200, 237]) {
    const all = items(count);
    const pages = [];
    for (let page = 1; ; page += 1) {
      const batch = paginateCatalogItems(all, page, 100);
      pages.push(...batch);
      if (batch.length < 100) break;
    }
    assert.deepEqual(pages, all);
    assert.equal(new Set(pages.map((item) => item.productId)).size, count);
  }
  assert.equal(paginateCatalogItems(items(100), 1, 100).length, 100);
  assert.equal(paginateCatalogItems(items(200), 2, 100).length, 100);
});

test("pagination happens after the public service filter and retains productId ordering", () => {
  const queryResults = items(205).map((item, index) => ({ ...item, itemType: index % 5 === 0 ? "hidden-service" : "product" }));
  const publicItems = queryResults.filter((item) => item.itemType === "product");
  const secondPage = paginateCatalogItems(publicItems, 2, 100);
  assert.equal(secondPage.length, 64);
  assert.deepEqual(secondPage.map((item) => item.productId), [...secondPage].map((item) => item.productId).sort());
});

test("invalid pagination values safely use defaults and limit is capped", () => {
  for (const value of ["0", "-3", "abc", "999999999999999999999999999999999999"]) {
    assert.deepEqual(parseCatalogPagination(params(`page=${encodeURIComponent(value)}&limit=${encodeURIComponent(value)}`)), { page: 1, limit: 100 });
  }
  assert.deepEqual(parseCatalogPagination(params("page=999999999999999999999999999999999999&limit=1000")), { page: 1, limit: 100 });
  assert.deepEqual(parseCatalogPagination(params("page=2&limit=25")), { page: 2, limit: 25 });
});

test("public catalogue cache policy remains 60 seconds", () => {
  assert.equal(PUBLIC_CATALOG_CACHE_CONTROL, "public, max-age=0, s-maxage=60, must-revalidate");
});

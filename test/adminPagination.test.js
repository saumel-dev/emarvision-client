import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { adminPaginationHref, resolveAdminPage } from "../src/app/lib/adminPagination.js";

test("admin page size and boundary pages are fixed at 20 rows", () => {
  assert.deepEqual(resolveAdminPage("1", 0), { page: 1, pages: 1, pageSize: 20, skip: 0 });
  assert.deepEqual(resolveAdminPage("1", 20), { page: 1, pages: 1, pageSize: 20, skip: 0 });
  assert.deepEqual(resolveAdminPage("2", 21), { page: 2, pages: 2, pageSize: 20, skip: 20 });
});

test("invalid page numbers default to one and requests beyond the last page clamp safely", () => {
  for (const invalid of [undefined, "", "NaN", "2.5", "0", "-4", ["bad", "3"]]) {
    assert.equal(resolveAdminPage(invalid, 41).page, 1);
  }
  assert.deepEqual(resolveAdminPage("999999", 41), { page: 3, pages: 3, pageSize: 20, skip: 40 });
});

test("when deletion shrinks the last page, the requested page resolves to the previous valid page", () => {
  assert.equal(resolveAdminPage("3", 41).page, 3);
  assert.deepEqual(resolveAdminPage("3", 40), { page: 2, pages: 2, pageSize: 20, skip: 20 });
});

test("pagination links retain every search/filter parameter and replace only page", () => {
  assert.equal(
    adminPaginationHref("/admin/products", { type: "service", q: "permit & visa", page: "9" }, 2),
    "/admin/products?type=service&q=permit+%26+visa&page=2",
  );
  assert.equal(
    adminPaginationHref("/admin/clients", { q: "\"client\"", page: "8" }, 1),
    "/admin/clients?q=%22client%22&page=1",
  );
});

test("changing the existing admin search resets page, and deleting a sole last-page row navigates back", async () => {
  const searchInput = await readFile(new URL("../src/Components/admin/SearchInput.jsx", import.meta.url), "utf8");
  assert.match(searchInput, /params\.delete\("page"\)/);

  for (const path of [
    "../src/app/admin/(protected)/products/page.js",
    "../src/app/admin/(protected)/clients/page.js",
  ]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(source, /\.length === 1 && pagination\.page > 1/);
  }
  for (const path of [
    "../src/app/admin/(protected)/products/ProductActions.jsx",
    "../src/app/admin/(protected)/clients/ClientActions.jsx",
  ]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(source, /router\.replace\(fallbackHref, \{ scroll: false \}\)/);
  }
});

test("all three admin list pages count and filter before a stable paginated query", async () => {
  const cases = [
    {
      path: "../src/app/admin/(protected)/products/page.js",
      count: "Product.countDocuments(filter)",
      sort: ".sort({ productId: 1, _id: 1 }).skip(pagination.skip).limit(pagination.pageSize)",
      escapedSearch: "const safeQuery = escapeRegex(q)",
    },
    {
      path: "../src/app/admin/(protected)/services/page.js",
      count: "Product.countDocuments(filter)",
      sort: ".sort({ productId: 1, _id: 1 }).skip(pagination.skip).limit(pagination.pageSize)",
    },
    {
      path: "../src/app/admin/(protected)/clients/page.js",
      count: "Client.countDocuments(filter)",
      sort: ".sort({ createdAt: -1, _id: -1 }).skip(pagination.skip).limit(pagination.pageSize)",
      escapedSearch: "{ name: { $regex: safeQuery, $options: \"i\" }",
    },
  ];

  for (const item of cases) {
    const source = await readFile(new URL(item.path, import.meta.url), "utf8");
    assert.ok(source.includes(item.count), `${item.path} counts all matching records`);
    assert.ok(source.includes(item.sort), `${item.path} sorts stably then skips and limits`);
    if (item.escapedSearch) assert.ok(source.includes(item.escapedSearch), `${item.path} escapes search before database filtering`);
    assert.match(source, /resolveAdminPage\(sp\?\.page, total\)/);
  }

  const clients = await readFile(new URL("../src/app/admin/(protected)/clients/page.js", import.meta.url), "utf8");
  assert.match(clients, /const safeQuery = escapeSearchRegex\(q\)/);
});

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { noStoreJson, PUBLIC_CATALOG_CACHE_CONTROL } from "../src/app/lib/httpCache.js";

test("public catalogue policy gives only the shared CDN a 60 second lifetime without stale reuse", () => {
  assert.equal(PUBLIC_CATALOG_CACHE_CONTROL, "public, max-age=0, s-maxage=60, must-revalidate");
  assert.doesNotMatch(PUBLIC_CATALOG_CACHE_CONTROL, /stale-while-revalidate/i);
});

test("error responses can explicitly override cache policy with no-store", async () => {
  const response = noStoreJson({ json: (body, init) => Response.json(body, init) }, { error: "Unavailable" }, { status: 500 });
  assert.equal(response.status, 500);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { error: "Unavailable" });
});

test("catalogue routes attach CDN caching only to successful payload responses", async () => {
  const files = [
    { path: "../src/app/api/products/route.js", hasNotFound: false },
    { path: "../src/app/api/categories/route.js", hasNotFound: false },
    { path: "../src/app/api/services/[productId]/route.js", hasNotFound: true },
  ];
  for (const file of files) {
    const source = await readFile(new URL(file.path, import.meta.url), "utf8");
    assert.match(source, /Cache-Control.*PUBLIC_CATALOG_CACHE_CONTROL/);
    assert.match(source, /noStoreJson\(NextResponse, .*\{ status: 500 \}\)/s);
    if (file.hasNotFound) assert.match(source, /noStoreJson\(NextResponse, .*\{ status: 404 \}\)/s);
  }
});

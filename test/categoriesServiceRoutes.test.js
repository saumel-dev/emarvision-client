import test from "node:test";
import assert from "node:assert/strict";
import { GET as getCategories, POST as createCategory } from "../src/app/api/admin/categories/route.js";
import { GET as getServiceConfig, PUT as updateServiceConfig } from "../src/app/api/admin/service-configs/[productId]/route.js";

function request(body, malformed = false, url = "http://localhost/api/admin/categories?type=product") {
  return { url, json: async () => { if (malformed) throw new SyntaxError("bad json"); return body; } };
}
function serviceContext(productId = "service-A") { return { params: Promise.resolve({ productId }) }; }
async function responseData(response) { return response.json(); }
function silenceErrors(run) {
  const prior = console.error;
  console.error = () => {};
  return run().finally(() => { console.error = prior; });
}

test("categories GET preserves invalid type 400, returns list, and hides DB errors", async () => {
  globalThis.__adminCategoryMock = { list: [{ name: "Apps" }] };
  const invalid = await getCategories(request(null, false, "http://localhost/api/admin/categories?type=other"));
  assert.equal(invalid.status, 400);
  assert.equal(typeof (await responseData(invalid)).error, "string");
  const valid = await getCategories(request(null, false, "http://localhost/api/admin/categories?type=product"));
  assert.equal(valid.status, 200);
  assert.deepEqual(await responseData(valid), [{ name: "Apps" }]);
  globalThis.__adminCategoryMock.dbError = new Error("private db detail");
  const failed = await silenceErrors(() => getCategories(request(null, false, "http://localhost/api/admin/categories?type=product")));
  assert.equal(failed.status, 500);
  assert.deepEqual(await responseData(failed), { error: "Could not load categories." });
});

test("category POST rejects malformed JSON, wrong name type, enum and length", async () => {
  globalThis.__adminCategoryMock = {};
  for (const response of [
    await createCategory(request(null, true)),
    await createCategory(request({ name: 4, itemType: "product" })),
    await createCategory(request({ name: "Apps", itemType: "other" })),
    await createCategory(request({ name: "a".repeat(61), itemType: "product" })),
  ]) {
    assert.equal(response.status, 400);
    assert.equal(typeof (await responseData(response)).error, "string");
  }
});

test("category POST ignores unknown fields and keeps duplicate 409 behavior", async () => {
  globalThis.__adminCategoryMock = {};
  const created = await createCategory(request({ name: "  Web   Apps ", itemType: "product", extra: "ignored" }));
  assert.equal(created.status, 201);
  assert.deepEqual(globalThis.__adminCategoryMock.created, { name: "Web Apps", slug: "web-apps", itemType: "product" });

  globalThis.__adminCategoryMock.existing = { _id: "duplicate" };
  const duplicate = await createCategory(request({ name: "Web Apps", itemType: "product" }));
  assert.equal(duplicate.status, 409);
  assert.deepEqual(await responseData(duplicate), { error: "This category already exists." });
});

test("category POST maps duplicate-key races to the same 409 and other DB failures to generic 500", async () => {
  globalThis.__adminCategoryMock = { createError: Object.assign(new Error("duplicate internal detail"), { code: 11000 }) };
  const duplicate = await createCategory(request({ name: "Apps", itemType: "product" }));
  assert.equal(duplicate.status, 409);
  assert.deepEqual(await responseData(duplicate), { error: "This category already exists." });

  globalThis.__adminCategoryMock = { dbError: new Error("private db detail") };
  const failed = await createCategory(request({ name: "Apps", itemType: "product" }));
  assert.equal(failed.status, 500);
  assert.deepEqual(await responseData(failed), { error: "Could not save category." });
});

test("service config GET rejects only empty/oversized IDs and preserves default-config response", async () => {
  globalThis.__adminCategoryMock = {};
  globalThis.__adminServiceMock = { product: { productId: "service-A", titleEn: "Service", category: "it", price: 100 } };
  for (const productId of ["", "x".repeat(201)]) {
    const invalid = await getServiceConfig(request(null), serviceContext(productId));
    assert.equal(invalid.status, 400);
  }
  const valid = await getServiceConfig(request(null), serviceContext("service-A"));
  assert.equal(valid.status, 200);
  assert.equal(valid.headers.get("cache-control"), "no-store");
  const body = await responseData(valid);
  assert.equal(body.product.productId, "service-A");
  assert.equal(body.config.productId, "service-A");

  globalThis.__adminServiceMock.dbError = new Error("private service database detail");
  const failed = await silenceErrors(() => getServiceConfig(request(null), serviceContext("service-A")));
  assert.equal(failed.status, 500);
  assert.deepEqual(await responseData(failed), { error: "Could not load service settings." });
});

test("service config PUT rejects malformed JSON and invalid IDs, then saves a valid section", async () => {
  globalThis.__adminCategoryMock = {};
  globalThis.__adminServiceMock = { product: { productId: "service-A", titleEn: "Service", category: "it", price: 100 } };
  const malformed = await updateServiceConfig(request(null, true), serviceContext());
  assert.equal(malformed.status, 400);
  assert.equal(typeof (await responseData(malformed)).error, "string");
  const wrongType = await updateServiceConfig(request({ section: "applicationForm", data: { enabled: "true", fields: [] } }), serviceContext());
  assert.equal(wrongType.status, 400);
  const invalidId = await updateServiceConfig(request({ section: "applicationForm", data: { enabled: true, fields: [] } }), serviceContext(" "));
  assert.equal(invalidId.status, 400);

  const valid = await updateServiceConfig(request({ section: "applicationForm", data: { enabled: true, fields: [], ignored: true } }), serviceContext());
  assert.equal(valid.status, 200);
  assert.equal(valid.headers.get("cache-control"), "no-store");
  assert.deepEqual((await responseData(valid)).applicationForm, { enabled: true, fields: [] });

  globalThis.__adminServiceMock.dbError = new Error("private service database detail");
  const failed = await silenceErrors(() => updateServiceConfig(request({ section: "applicationForm", data: { enabled: true, fields: [] } }), serviceContext()));
  assert.equal(failed.status, 500);
  assert.deepEqual(await responseData(failed), { error: "Could not save service settings." });
});


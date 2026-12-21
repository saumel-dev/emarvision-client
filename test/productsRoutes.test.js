import test from "node:test";
import assert from "node:assert/strict";
import { GET as listProducts, POST as createProduct } from "../src/app/api/admin/products/route.js";
import { GET as getProduct, PUT as updateProduct, DELETE as deleteProduct } from "../src/app/api/admin/products/[id]/route.js";

const validId = "0123456789abcdef01234567";
const createBody = {
  productId: "01-existing-format", itemType: "product", category: "apps", price: "100",
  titleEn: "Product", coverImage: "/uploads/legacy.png", visible: true,
};
function request(body, jsonError = false) {
  return { json: async () => { if (jsonError) throw new SyntaxError("bad json"); return body; } };
}
function ctx(id = validId) { return { params: Promise.resolve({ id }) }; }
function reset(state = {}) { globalThis.__adminProductMock = { byId: {}, ...state }; }
async function data(response) { return response.json(); }

test("products GET returns the existing array response", async () => {
  reset({ products: [{ productId: "01" }] });
  const response = await listProducts();
  assert.equal(response.status, 200);
  assert.deepEqual(await data(response), [{ productId: "01" }]);
});

test("products POST rejects malformed JSON and wrong types with 400 error objects", async () => {
  reset();
  const malformed = await createProduct(request(null, true));
  assert.equal(malformed.status, 400);
  assert.equal(typeof (await data(malformed)).error, "string");
  const invalid = await createProduct(request({ ...createBody, price: -1 }));
  assert.equal(invalid.status, 400);
  assert.equal(typeof (await data(invalid)).error, "string");
  const invalidType = await createProduct(request({ ...createBody, itemType: "other" }));
  assert.equal(invalidType.status, 400);
});

test("products POST ignores unknown properties and accepts valid create", async () => {
  reset();
  const response = await createProduct(request({ ...createBody, admin: true, role: "owner" }));
  assert.equal(response.status, 201);
  const saved = globalThis.__adminProductMock.created;
  assert.equal(saved.price, 100);
  assert.equal("admin" in saved, false);
  assert.equal("role" in saved, false);
});

test("product ID methods reject invalid ObjectIds and preserve missing-record 404", async () => {
  reset();
  for (const handler of [getProduct, updateProduct, deleteProduct]) {
    const response = await handler(request({}), ctx("not-an-object-id"));
    assert.equal(response.status, 400);
    assert.equal(typeof (await data(response)).error, "string");
  }
  assert.equal((await getProduct(request(), ctx())).status, 404);
  assert.equal((await updateProduct(request({ titleEn: "Updated" }), ctx())).status, 404);
  assert.equal((await deleteProduct(request(), ctx())).status, 404);
});

test("product GET and DELETE preserve successful response shapes", async () => {
  reset({ byId: { [validId]: { _id: validId, productId: "01", itemType: "product", titleEn: "Existing" } } });
  const getResponse = await getProduct(request(), ctx());
  assert.equal(getResponse.status, 200);
  assert.equal((await data(getResponse)).titleEn, "Existing");
  const deleteResponse = await deleteProduct(request(), ctx());
  assert.equal(deleteResponse.status, 200);
  assert.deepEqual(await data(deleteResponse), { success: true });
});

test("product PUT rejects malformed JSON, invalid prices and invalid visible values", async () => {
  reset();
  for (const body of [null, { price: -2 }, { price: 1_000_000_001 }, { visible: "no" }]) {
    const response = await updateProduct(request(body, body === null), ctx());
    assert.equal(response.status, 400);
    assert.equal(typeof (await data(response)).error, "string");
  }
});

test("product PUT parses false, ignores unknown properties, validates and saves legacy partial data", async () => {
  const legacy = { _id: validId, productId: "legacy", itemType: "product", titleEn: "Old", coverImage: "/uploads/old.png" };
  reset({ updatedProduct: { ...legacy, visible: false, titleEn: "Updated" } });
  const response = await updateProduct(request({ visible: "false", titleEn: "Updated", extra: "ignored" }), ctx());
  assert.equal(response.status, 200);
  assert.equal((await data(response)).visible, false);
  const call = globalThis.__adminProductMock.updateCall;
  assert.equal(call.update.visible, false);
  assert.equal("extra" in call.update, false);
  assert.equal(call.options.runValidators, true);
});


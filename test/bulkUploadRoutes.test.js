import test from "node:test";
import assert from "node:assert/strict";
import { POST as updateImages } from "../src/app/api/admin/products/bulk-images/route.js";
import { POST as uploadImage } from "../src/app/api/admin/upload/route.js";

function jsonRequest(value, malformed = false) {
  return { json: async () => { if (malformed) throw new SyntaxError("bad json"); return value; } };
}
function bulkBody(images) { return { images }; }
async function body(response) { return response.json(); }
function tinyJpeg() {
  const bytes = Buffer.alloc(17);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08]);
  bytes.writeUInt16BE(1, 7); bytes.writeUInt16BE(1, 9); bytes.set([0xff, 0xd9], 15);
  return bytes;
}

test("bulk-images rejects malformed JSON, non-array images, and over 88 items", async () => {
  globalThis.__adminProductMock = {};
  for (const response of [
    await updateImages(jsonRequest(null, true)),
    await updateImages(jsonRequest({ images: "not-array" })),
    await updateImages(jsonRequest(bulkBody(Array.from({ length: 89 }, (_, i) => ({ productId: String(i % 88).padStart(2, "0"), url: `https://res.cloudinary.com/demo/${i}` }))))),
  ]) {
    assert.equal(response.status, 400);
    assert.equal(typeof (await body(response)).error, "string");
  }
});

test("bulk-images rejects non-HTTPS and non-Cloudinary URLs", async () => {
  globalThis.__adminProductMock = { existingIds: ["01"] };
  for (const url of ["http://res.cloudinary.com/demo/image", "https://evil.example/image"]) {
    const response = await updateImages(jsonRequest(bulkBody([{ productId: "01", url }])));
    assert.equal(response.status, 400);
    assert.equal(typeof (await body(response)).error, "string");
  }
});

test("bulk-images preserves valid bulk updates and the updated response", async () => {
  globalThis.__adminProductMock = { existingIds: ["01", "02"], modifiedCount: 2 };
  const images = [
    { productId: "01", url: "https://res.cloudinary.com/demo/one" },
    { productId: "02", url: "https://res.cloudinary.com/demo/two" },
  ];
  const response = await updateImages(jsonRequest(bulkBody(images)));
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { updated: 2 });
  assert.equal(globalThis.__adminProductMock.bulkOperations.length, 2);
});

test("bulk-images hides database failures", async () => {
  globalThis.__adminProductMock = { existingIds: ["01"], bulkError: new Error("private database detail") };
  const response = await updateImages(jsonRequest(bulkBody([{ productId: "01", url: "https://res.cloudinary.com/demo/one" }])));
  assert.equal(response.status, 500);
  assert.deepEqual(await body(response), { error: "Could not update product images." });
});

function uploadRequest(formData) {
  if (formData instanceof Error) return new Request("http://localhost/api/admin/upload", { method: "POST", headers: { "content-type": "multipart/form-data; boundary=invalid" }, body: "broken" });
  const multipart = new FormData();
  for (const [key, value] of formData) if (value !== null) multipart.set(key, value);
  return new Request("http://localhost/api/admin/upload", { method: "POST", body: multipart });
}

test("upload returns 400 for malformed form data and absent/non-file file field", async () => {
  globalThis.__adminProductMock = {};
  const names = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
  const previous = names.map((name) => process.env[name]);
  names.forEach((name, index) => { process.env[name] = `test-value-${index}`; });
  try {
    const malformed = await uploadImage(uploadRequest(new Error("private parser detail")));
    assert.equal(malformed.status, 400);
    assert.deepEqual(await body(malformed), { error: "Request must contain valid form data." });

    for (const value of [null, "not a file"]) {
      const response = await uploadImage(uploadRequest(new Map([["file", value]])));
      assert.equal(response.status, 400);
      assert.deepEqual(await body(response), { error: "No file uploaded" });
    }
  } finally {
    names.forEach((name, index) => { if (previous[index] === undefined) delete process.env[name]; else process.env[name] = previous[index]; });
  }
});

test("upload preserves valid file success response using a mocked provider", async () => {
  globalThis.__adminProductMock = {};
  const names = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
  const previous = names.map((name) => process.env[name]);
  const previousFetch = globalThis.fetch;
  names.forEach((name, index) => { process.env[name] = `test-value-${index}`; });
  let providerCalled = false;
  globalThis.fetch = async () => {
    providerCalled = true;
    return Response.json({ secure_url: "https://res.cloudinary.com/test/image/upload/demo.png" });
  };
  try {
    const file = new File([tinyJpeg()], "tiny.jpg", { type: "image/jpeg" });
    const response = await uploadImage(uploadRequest(new Map([["file", file]])));
    assert.equal(response.status, 200);
    assert.deepEqual(await body(response), { url: "https://res.cloudinary.com/test/image/upload/demo.png" });
    assert.equal(providerCalled, true);
  } finally {
    globalThis.fetch = previousFetch;
    names.forEach((name, index) => { if (previous[index] === undefined) delete process.env[name]; else process.env[name] = previous[index]; });
  }
});


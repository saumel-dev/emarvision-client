import test from "node:test";
import assert from "node:assert/strict";
import { readLimitedFormData } from "../src/app/lib/readLimitedFormData.js";

const limit = 4 * 1024 * 1024 + 256 * 1024;
function streamedRequest(body, contentLength) {
  const headers = new Headers({ "content-type": "application/octet-stream" });
  if (contentLength !== undefined) headers.set("content-length", contentLength);
  return { url: "http://localhost/upload", method: "POST", headers, body: new ReadableStream({ start(controller) { controller.enqueue(body); controller.close(); } }) };
}

test("limited form reader rejects oversized Content-Length without reading the stream", async () => {
  let read = false;
  const request = { url: "http://localhost/upload", method: "POST", headers: new Headers({ "content-length": String(limit + 1) }), body: { getReader() { read = true; throw new Error("must not read"); } } };
  assert.deepEqual(await readLimitedFormData(request, limit), { error: "BODY_TOO_LARGE" });
  assert.equal(read, false);
});

test("limited form reader enforces the cap with missing or invalid Content-Length", async () => {
  const body = new Uint8Array(limit + 1);
  assert.deepEqual(await readLimitedFormData(streamedRequest(body), limit), { error: "BODY_TOO_LARGE" });
  assert.deepEqual(await readLimitedFormData(streamedRequest(body, "unknown"), limit), { error: "BODY_TOO_LARGE" });
});

test("4 MB file with multipart framing stays within the configured request allowance", async () => {
  const file = Buffer.alloc(4 * 1024 * 1024);
  const multipart = new FormData(); multipart.set("file", new Blob([file]), "doc.pdf");
  const request = new Request("http://localhost/upload", { method: "POST", body: multipart });
  const result = await readLimitedFormData(request, limit);
  assert.ok(result.formData);
  assert.equal(result.formData.get("file").size, file.length);
});

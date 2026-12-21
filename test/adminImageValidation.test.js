import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdminUploadRequestSizeError,
  logAdminImageProviderFailure,
  MAX_ADMIN_IMAGE_BYTES,
  validateAdminImageFile,
} from "../src/app/lib/adminImageValidation.js";

function imageFile(type, bytes, name = "image") {
  return { type, name, size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

test("rejects oversized Content-Length before parsing the request body", () => {
  assert.equal(getAdminUploadRequestSizeError(String(4.5 * 1024 * 1024 + 1)), "Image must be 4 MB or smaller.");
});

test("allows a missing Content-Length to fall through to the file-size check", async () => {
  assert.equal(getAdminUploadRequestSizeError(null), null);
  const file = { type: "image/png", size: MAX_ADMIN_IMAGE_BYTES + 1, arrayBuffer: async () => assert.fail("oversize bytes should not be read") };
  assert.equal(await validateAdminImageFile(file), "Image must be 4 MB or smaller.");
});

test("rejects a file above 4 MB", async () => {
  const file = { type: "image/png", size: MAX_ADMIN_IMAGE_BYTES + 1, arrayBuffer: async () => assert.fail("oversize bytes should not be read") };
  assert.equal(await validateAdminImageFile(file), "Image must be 4 MB or smaller.");
});

test("rejects a .png-named file whose bytes match no supported image signature", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/png", Buffer.from("not an image"), "fake.png")), "Upload a valid JPEG, PNG, WebP, or GIF image.");
});

test("accepts supported file signatures regardless of a mismatched MIME label", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/png", Buffer.from([0xff, 0xd8, 0xff, 0x00]), "actually.jpg")), null);
});

test("accepts JPEG, PNG, and WebP with their signatures", async () => {
  const fixtures = [
    ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x00])],
    ["image/png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    ["image/webp", Buffer.from("RIFF0000WEBP", "ascii")],
  ];
  for (const [type, bytes] of fixtures) assert.equal(await validateAdminImageFile(imageFile(type, bytes)), null, type);
});

test("rejects SVG", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/svg+xml", Buffer.from("<svg/>"))), "Upload a valid JPEG, PNG, WebP, or GIF image.");
});

test("accepts GIF with a valid signature", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/gif", Buffer.from("GIF89a"))), null);
});

test("provider errors return a generic error and log only a status", () => {
  const logs = [];
  assert.deepEqual(logAdminImageProviderFailure(502, (...args) => logs.push(args)), { error: "Image upload failed." });
  assert.deepEqual(logs, [["Admin image upload provider failed.", { status: 502 }]]);
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  getAdminUploadRequestSizeError,
  logAdminImageProviderFailure,
  MAX_ADMIN_IMAGE_BYTES,
  MAX_ADMIN_IMAGE_DIMENSION,
  validateAdminImageFile,
} from "../src/app/lib/adminImageValidation.js";

function imageFile(type, bytes, name = "image") {
  return { type, name, size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

function png(width, height) {
  const bytes = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes);
  bytes.write("IHDR", 12, "ascii"); bytes.writeUInt32BE(width, 16); bytes.writeUInt32BE(height, 20);
  return bytes;
}

function jpeg(width, height) {
  const bytes = Buffer.alloc(17);
  bytes.set([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08]);
  bytes.writeUInt16BE(height, 7); bytes.writeUInt16BE(width, 9);
  bytes.set([0xff, 0xd9], 15);
  return bytes;
}

function webpVp8x(width, height) {
  const bytes = Buffer.alloc(30);
  bytes.write("RIFF", 0, "ascii"); bytes.write("WEBP", 8, "ascii"); bytes.write("VP8X", 12, "ascii");
  bytes.writeUIntLE(width - 1, 24, 3); bytes.writeUIntLE(height - 1, 27, 3);
  return bytes;
}

function gif(width, height) {
  const bytes = Buffer.alloc(10);
  bytes.write("GIF89a", 0, "ascii"); bytes.writeUInt16LE(width, 6); bytes.writeUInt16LE(height, 8);
  return bytes;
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
  assert.equal(await validateAdminImageFile(imageFile("image/png", jpeg(10, 10), "actually.jpg")), null);
});

test("accepts every supported image format at the 6000px boundary", async () => {
  const fixtures = [
    ["image/jpeg", jpeg(6000, 6000)],
    ["image/png", png(6000, 6000)],
    ["image/webp", webpVp8x(6000, 6000)],
    ["image/gif", gif(6000, 6000)],
  ];
  for (const [type, bytes] of fixtures) assert.equal(await validateAdminImageFile(imageFile(type, bytes)), null, type);
});

test("rejects images above 6000px on either side for every supported format", async () => {
  const fixtures = [
    ["image/jpeg", jpeg(MAX_ADMIN_IMAGE_DIMENSION + 1, 100)],
    ["image/png", png(100, MAX_ADMIN_IMAGE_DIMENSION + 1)],
    ["image/webp", webpVp8x(MAX_ADMIN_IMAGE_DIMENSION + 1, 100)],
    ["image/gif", gif(100, MAX_ADMIN_IMAGE_DIMENSION + 1)],
  ];
  for (const [type, bytes] of fixtures) {
    assert.equal(await validateAdminImageFile(imageFile(type, bytes)), "Image dimensions must be 6000 pixels or smaller per side.", type);
  }
});

test("rejects an image when its dimensions cannot be read", async () => {
  const fixtures = [
    ["image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x00])],
    ["image/png", Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    ["image/webp", Buffer.from("RIFF0000WEBP", "ascii")],
    ["image/gif", Buffer.from("GIF89a")],
  ];
  for (const [type, bytes] of fixtures) {
    assert.equal(await validateAdminImageFile(imageFile(type, bytes)), "Could not read image dimensions.", type);
  }
});

test("rejects SVG", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/svg+xml", Buffer.from("<svg/>"))), "Upload a valid JPEG, PNG, WebP, or GIF image.");
});

test("accepts GIF with a valid signature and readable dimensions", async () => {
  assert.equal(await validateAdminImageFile(imageFile("image/gif", gif(1, 1))), null);
});

test("provider errors return a generic error and log only a status", () => {
  const logs = [];
  assert.deepEqual(logAdminImageProviderFailure(502, (...args) => logs.push(args)), { error: "Image upload failed." });
  assert.deepEqual(logs, [["Admin image upload provider failed.", { status: 502 }]]);
});

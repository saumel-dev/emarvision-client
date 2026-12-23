import test from "node:test";
import assert from "node:assert/strict";
import { runOrphanCleanup, runRetentionCleanup } from "../scripts/document-cleanup.mjs";
import { signedAuthenticatedDownloadUrl } from "../src/app/lib/cloudinarySignedUrl.js";

test("authenticated download links use a five-minute expiry on Cloudinary's API endpoint", () => {
  const before = { name: process.env.CLOUDINARY_CLOUD_NAME, key: process.env.CLOUDINARY_API_KEY, secret: process.env.CLOUDINARY_API_SECRET };
  process.env.CLOUDINARY_CLOUD_NAME = "mock-cloud";
  process.env.CLOUDINARY_API_KEY = "mock-key";
  process.env.CLOUDINARY_API_SECRET = "mock-secret";
  try {
    const url = new URL(signedAuthenticatedDownloadUrl({ publicId: "applications/mock", resourceType: "raw", format: "pdf" }));
    assert.match(url.href, /^https:\/\/api\.cloudinary\.com\/v1_1\/mock-cloud\/raw\/download\?/);
    assert.equal(Number(url.searchParams.get("expires_at")) - Number(url.searchParams.get("timestamp")), 300);
    assert.equal(url.searchParams.get("type"), "authenticated");
  } finally {
    for (const [key, value] of [["CLOUDINARY_CLOUD_NAME", before.name], ["CLOUDINARY_API_KEY", before.key], ["CLOUDINARY_API_SECRET", before.secret]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test("retention cleanup is dry-run by default and never calls Cloudinary in dry-run", async () => {
  const log = [];
  let deleteCalls = 0;
  const Application = { find: () => ({ select: () => ({ lean: async () => [{ _id: "app-1", documents: [{ publicId: "private-doc" }], payment: { bankSlip: { publicId: "private-slip" } } }] }) }) };
  const result = await runRetentionCleanup({ Application, deleteAsset: async () => { deleteCalls += 1; return true; }, days: 30, now: new Date("2026-12-23T00:00:00Z"), log: (entry) => log.push(entry) });
  assert.deepEqual(result, { disabled: false, candidates: 2, deleted: 0, failed: 0 });
  assert.equal(deleteCalls, 0);
  assert.deepEqual(log.map((entry) => entry.action), ["would-delete", "would-delete"]);
});

test("retention defaults to disabled and orphan cleanup dry-run does not delete assets or records", async () => {
  let deleteCalls = 0;
  let dbDeletes = 0;
  const disabled = await runRetentionCleanup({ Application: {}, deleteAsset: async () => true });
  assert.equal(disabled.disabled, true);
  const ApplicationUpload = { find: () => ({ select: () => ({ lean: async () => [{ _id: "upload-1", kind: "bankSlip", expiresAt: new Date(0) }] }) }), deleteOne: async () => { dbDeletes += 1; return { deletedCount: 1 }; } };
  const result = await runOrphanCleanup({ ApplicationUpload, deleteAsset: async () => { deleteCalls += 1; return true; }, now: new Date() });
  assert.deepEqual(result, { candidates: 1, deleted: 0, failed: 0 });
  assert.equal(deleteCalls, 0);
  assert.equal(dbDeletes, 0);
});

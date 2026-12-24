import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { POST as createApplication } from "../src/app/api/applications/route.js";

const key = "idempotency-key-for-tests-000000000000";
function request(data) {
  return { url: "http://localhost/api/applications", headers: new Headers(), json: async () => data };
}
function body(overrides = {}) {
  return {
    idempotencyKey: key,
    productId: "svc",
    locale: "en",
    applicant: { name: "Test Customer", email: "customer@example.test", phone: "" },
    packageId: "",
    paymentMethod: "bankTransfer",
    answers: [],
    uploads: [],
    consent: true,
    ...overrides,
  };
}
function reset() {
  globalThis.__securityRateCalls = 0;
  globalThis.__securityRateKeys = [];
  globalThis.__securityRateCounts = new Map();
  globalThis.__securityDbCalls = 0;
  globalThis.__securityProduct = { productId: "svc", titleEn: "Service" };
  globalThis.__securityConfig = {
    description: { status: "active" },
    applicationForm: { enabled: true, fields: [] },
    pricing: { enabled: true, mode: "fixed", basePrice: 100, currency: "SAR" },
    payment: { enabled: true, collection: "deposit", deposit: { type: "percentage", value: 25 }, methods: { bankTransfer: true } },
    tracking: { enabled: true, stages: [{ key: "received" }] },
  };
  globalThis.__securityApplications = [];
  globalThis.__securityUploads = [];
  globalThis.__securityUploadOwner = "test-upload-owner";
  globalThis.__securityEmailCalls = 0;
  globalThis.__securitySavedApplication = undefined;
  globalThis.__securityFailNextCreate = false;
  globalThis.__securityCreateGate = null;
  globalThis.__securityUploadFindGate = null;
}
async function json(response) { return response.json(); }
function upload(id = "upload-1") {
  return { _id: id, ownerHash: createHash("sha256").update(globalThis.__securityUploadOwner).digest("hex"), serviceId: "svc", kind: "document", requirementId: "doc", name: "document.pdf", publicId: `private/${id}`, resourceType: "raw", format: "pdf", version: 1, bytes: 100, consumedBy: null, expiresAt: Date.now() + 60_000 };
}
function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test("same key and information returns the original successful response without another email", async () => {
  reset();
  const first = await createApplication(request(body()));
  const originalBody = await json(first);
  const second = await createApplication(request(body()));
  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.deepEqual(await json(second), originalBody);
  assert.equal(globalThis.__securityApplications.length, 1);
  assert.equal(globalThis.__securityEmailCalls, 1);
});

test("new paid applications reject pay-later even if a legacy service config enables it", async () => {
  reset();
  globalThis.__securityConfig.payment.methods.deferred = true;
  const response = await createApplication(request(body({ paymentMethod: "deferred" })));
  assert.equal(response.status, 400);
  assert.match((await json(response)).error, /available payment method/i);
  assert.equal(globalThis.__securityApplications.length, 0);
  assert.equal(globalThis.__securityEmailCalls, 0);
});

test("concurrent same-key requests create one application and return the same tracking code", async () => {
  reset();
  const responses = await Promise.all([createApplication(request(body())), createApplication(request(body()))]);
  assert.deepEqual(responses.map((response) => response.status), [201, 201]);
  const bodies = await Promise.all(responses.map(json));
  assert.equal(bodies[0].trackingCode, bodies[1].trackingCode);
  assert.equal(globalThis.__securityApplications.length, 1);
  assert.equal(globalThis.__securityEmailCalls, 1);
});

test("same key with different customer information returns 409 without exposing the tracking code", async () => {
  reset();
  const first = await createApplication(request(body()));
  const trackingCode = (await json(first)).trackingCode;
  const second = await createApplication(request(body({ applicant: { name: "Different Customer", email: "customer@example.test", phone: "" } })));
  const result = await json(second);
  assert.equal(second.status, 409);
  assert.equal(JSON.stringify(result).includes(trackingCode), false);
  assert.equal(globalThis.__securityApplications.length, 1);
});

test("failed application creation releases its upload claim so the same-key retry can succeed", async () => {
  reset();
  const stored = upload();
  globalThis.__securityUploads = [stored];
  globalThis.__securityFailNextCreate = true;
  const payload = body({ uploads: [{ uploadId: "upload-1", requirementId: "doc" }] });
  const failed = await createApplication(request(payload));
  assert.equal(failed.status, 400);
  assert.equal(stored.consumedBy, null);
  const retried = await createApplication(request(payload));
  assert.equal(retried.status, 201);
  assert.equal(globalThis.__securityApplications.length, 1);
});

test("upload claim loser gets processing 409 and never clears the winner's claim", async () => {
  reset();
  const stored = upload();
  globalThis.__securityUploads = [stored];
  const createGate = deferred();
  globalThis.__securityCreateGate = createGate.promise;
  const findGate = deferred();
  globalThis.__securityUploadFindGate = findGate.promise;
  const payload = body({ uploads: [{ uploadId: "upload-1", requirementId: "doc" }] });
  const firstPromise = createApplication(request(payload));
  const secondPromise = createApplication(request(payload));
  findGate.resolve();
  const second = await secondPromise;
  const secondBody = await json(second);
  assert.equal(second.status, 409);
  assert.match(secondBody.error, /still being processed/i);
  assert.notEqual(stored.consumedBy, null);
  createGate.resolve();
  const first = await firstPromise;
  assert.equal(first.status, 201);
  assert.equal(globalThis.__securityApplications.length, 1);
  assert.equal(stored.consumedBy, globalThis.__securityApplications[0].trackingCode);
});

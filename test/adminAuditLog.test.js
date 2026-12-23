import test from "node:test";
import assert from "node:assert/strict";
import { createAuditLogWriter, cleanAuditEvent, scheduleAuditLog } from "../src/app/lib/auditLog.js";
import { flushAfterQueue } from "./mocks/next-server.js";
import { PATCH as updateApplication } from "../src/app/api/admin/applications/[id]/route.js";
import { DELETE as deleteDocument } from "../src/app/api/admin/applications/[id]/document/route.js";
import { DELETE as deleteProduct } from "../src/app/api/admin/products/[id]/route.js";
import { DELETE as deleteClient } from "../src/app/api/admin/clients/[id]/route.js";
import { DELETE as deleteProject } from "../src/app/api/admin/projects/[id]/route.js";
import { DELETE as deleteInquiry } from "../src/app/api/admin/inquiries/[id]/route.js";

const id = "0123456789abcdef01234567";
function request(data) { return { json: async () => data }; }
function context() { return { params: Promise.resolve({ id }) }; }

function reset(application) {
  globalThis.__deferAfter = true;
  globalThis.__adminProductMock = { authResult: { session: { user: { id, email: "private@example.test", role: "admin" } } } };
  globalThis.__adminApplicationMock = { byId: { [id]: application } };
  globalThis.__adminServiceMock = { config: { tracking: { stages: [{ key: "received" }, { key: "reviewing" }] } } };
  globalThis.__adminAuditLogMock = { entries: [] };
  globalThis.__afterQueue = [];
}

function makeApplication(overrides = {}) {
  const application = {
    _id: id,
    productId: "svc",
    stage: "received",
    history: [],
    payment: { method: "bankTransfer", status: "pending" },
    async save() { if (this.saveError) throw this.saveError; },
    ...overrides,
  };
  return application;
}

test("audit writer persists only allowlisted metadata and excludes PII and notes", async () => {
  const application = makeApplication();
  reset(application);
  const response = await updateApplication(request({ stage: "reviewing", paymentStatus: "paid", customerNote: "call me at +1 555 222 1234", internalNote: "private@example.test", answers: { secret: "value" } }), context());
  assert.equal(response.status, 200);
  assert.equal(globalThis.__adminAuditLogMock.entries.length, 0, "writes are deferred until after the response");
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries, [
    { actorId: id, action: "application_stage_changed", resourceType: "application", recordId: id, before: "received", after: "reviewing" },
    { actorId: id, action: "application_payment_status_changed", resourceType: "application", recordId: id, before: "pending", after: "paid" },
  ]);
  assert.equal(JSON.stringify(globalThis.__adminAuditLogMock.entries).includes("private@example.test"), false);
  assert.equal(JSON.stringify(globalThis.__adminAuditLogMock.entries).includes("555 222 1234"), false);
});

test("unchanged statuses and failed mutations do not schedule audit events", async () => {
  const application = makeApplication({ payment: { method: "bankTransfer", status: "paid" } });
  reset(application);
  let response = await updateApplication(request({ stage: "received", paymentStatus: "paid" }), context());
  assert.equal(response.status, 200);
  assert.equal(globalThis.__afterQueue.length, 0);

  application.saveError = new Error("database failure");
  response = await updateApplication(request({ stage: "reviewing" }), context());
  assert.equal(response.status, 500);
  assert.equal(globalThis.__afterQueue.length, 0);

  globalThis.__adminProductMock.authResult = { error: Response.json({ error: "Forbidden" }, { status: 403 }) };
  response = await updateApplication(request({ stage: "reviewing" }), context());
  assert.equal(response.status, 403);
  assert.equal(globalThis.__afterQueue.length, 0);
});

test("every successful admin DELETE handler schedules a metadata-only record event", async () => {
  const application = makeApplication({ documents: [{ publicId: "private-document-id" }], payment: { method: "none", status: "pending", bankSlip: null } });
  reset(application);
  globalThis.__adminProductMock.byId = { [id]: { _id: id, name: "Private person" } };
  globalThis.__adminClientMock = { byId: { [id]: { _id: id, email: "private@example.test" } } };
  globalThis.__adminProjectMock = { byId: { [id]: { _id: id, title: "Private project" } } };
  globalThis.__adminInquiryMock = { byId: { [id]: { _id: id, name: "Private person", message: "private message" } } };

  for (const response of [
    await deleteDocument(null, context()),
    await deleteProduct(null, context()),
    await deleteClient(null, context()),
    await deleteProject(null, context()),
    await deleteInquiry(null, context()),
  ]) assert.equal(response.status, 200);
  assert.equal(globalThis.__afterQueue.length, 5);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries.map(({ action, resourceType, recordId }) => ({ action, resourceType, recordId })), [
    { action: "application_document_deleted", resourceType: "document", recordId: id },
    { action: "record_deleted", resourceType: "product", recordId: id },
    { action: "record_deleted", resourceType: "client", recordId: id },
    { action: "record_deleted", resourceType: "project", recordId: id },
    { action: "record_deleted", resourceType: "inquiry", recordId: id },
  ]);
  assert.equal(JSON.stringify(globalThis.__adminAuditLogMock.entries).includes("private@example.test"), false);
  assert.equal(JSON.stringify(globalThis.__adminAuditLogMock.entries).includes("Private"), false);

  globalThis.__adminInquiryMock.byId = {};
  assert.equal((await deleteInquiry(null, context())).status, 404);
  assert.equal(globalThis.__afterQueue.length, 0);
});

test("invalid event metadata is discarded and a failed or slow write cannot block scheduling", async () => {
  assert.equal(cleanAuditEvent({ actorId: "private@example.test", action: "record_deleted", resourceType: "client", recordId: id }), null);
  assert.deepEqual(cleanAuditEvent({
    actorId: id, action: "record_deleted", resourceType: "client", recordId: id,
    before: "private@example.test", after: "client deleted", note: "must not persist",
  }), { actorId: id, action: "record_deleted", resourceType: "client", recordId: id, before: "", after: "" });

  const errors = [];
  const failingWriter = createAuditLogWriter({ create: async () => { throw new Error("sensitive@example.test"); }, logger: (...args) => errors.push(args) });
  await assert.doesNotReject(failingWriter({ actorId: id, action: "record_deleted", resourceType: "client", recordId: id }));
  assert.equal(errors.length, 1);
  assert.equal(JSON.stringify(errors).includes("sensitive@example.test"), false);

  let resolveWrite;
  globalThis.__adminAuditLogMock = { entries: [], create: () => new Promise((resolve) => { resolveWrite = resolve; }) };
  scheduleAuditLog({ actorId: id, action: "record_deleted", resourceType: "client", recordId: id });
  assert.equal(globalThis.__afterQueue.length, 1);
  assert.equal(typeof resolveWrite, "undefined", "write has not started before deferred callback runs");
  const task = flushAfterQueue();
  await Promise.resolve();
  assert.equal(typeof resolveWrite, "function");
  resolveWrite({});
  await task;
});

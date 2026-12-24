import test from "node:test";
import assert from "node:assert/strict";
import { GET as listApplications } from "../src/app/api/admin/applications/route.js";
import { GET as exportApplications } from "../src/app/api/admin/applications/export/route.js";
import { GET as getApplication, PATCH as patchApplication } from "../src/app/api/admin/applications/[id]/route.js";
import { DELETE as deleteApplicationDocuments, GET as getDocument } from "../src/app/api/admin/applications/[id]/document/route.js";
import { POST as sendApplicationEmail } from "../src/app/api/admin/applications/[id]/email/route.js";
import { GET as getPolicies, PUT as updatePolicy } from "../src/app/api/admin/policies/route.js";
import { GET as getCompany, PUT as updateCompany } from "../src/app/api/admin/company/route.js";
import { POST as seedProducts } from "../src/app/api/admin/seed/route.js";
import { flushAfterQueue } from "./mocks/next-server.js";

const id = "0123456789abcdef01234567";
function req(data, malformed = false, url = "http://localhost/api/admin/applications") {
  return { url, headers: new Headers(), json: async () => { if (malformed) throw new SyntaxError("bad JSON"); return data; } };
}
function ctx(value = id) { return { params: Promise.resolve({ id: value }) }; }
async function body(response) { return response.json(); }
function appRecord() {
  return {
    _id: { toString: () => id }, productId: "svc", stage: "draft", history: [],
    payment: { method: "bankTransfer", status: "pending", amount: 100 }, save: async () => {},
  };
}
function reset() {
  globalThis.__deferAfter = true;
  globalThis.__afterQueue = [];
  globalThis.__adminAuditLogMock = { entries: [] };
  globalThis.__adminProductMock = {};
  globalThis.__adminApplicationMock = { byId: {} };
  globalThis.__adminServiceMock = { config: { tracking: { stages: [{ key: "draft", name: { en: "Draft" } }, { key: "done", name: { en: "Done" } }] } } };
  globalThis.__adminPolicyMock = { list: [] };
  globalThis.__adminCompanyMock = {};
  globalThis.__adminDbCalls = 0;
}

test("applications GET defaults invalid page and escapes/caps search; DB errors are generic", async () => {
  reset();
  globalThis.__adminApplicationMock.list = [];
  const response = await listApplications(req(null, false, "http://localhost/api/admin/applications?page=bad&q=(a%2B)%2B"));
  assert.equal(response.status, 200);
  assert.equal((await body(response)).page, 1);
  assert.equal(globalThis.__adminApplicationMock.lastFilter.$or[0].trackingCode.source, "\\(a\\+\\)\\+");
  assert.equal(globalThis.__adminApplicationMock.lastFilter.$or[0].trackingCode.source.length <= 200, true);
  globalThis.__adminApplicationMock.dbError = new Error("private db detail");
  const failed = await listApplications(req(null));
  assert.equal(failed.status, 500);
  assert.deepEqual(await body(failed), { error: "Could not load applications." });
});

test("application CSV export enforces admin auth and shares all filters without changing list pagination", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { error: new Response(null, { status: 401 }) };
  assert.equal((await exportApplications(req(null, false, "http://localhost/api/admin/applications/export?q=A"))).status, 401);
  globalThis.__adminProductMock.authResult = { error: new Response(null, { status: 403 }) };
  assert.equal((await exportApplications(req(null))).status, 403);

  globalThis.__adminProductMock.authResult = { session: { user: { id, role: "admin" } } };
  globalThis.__adminApplicationMock.total = 1;
  globalThis.__adminApplicationMock.list = [{
    trackingCode: "EV-1", createdAt: "2025-01-01T00:00:00.000Z", service: { name: "Service", pricing: { currency: "SAR" } },
    applicant: { name: "Applicant", phone: "+966500000000", email: "a@example.test" }, stage: "review", payment: { status: "pending", amount: 25 },
    documents: [{ name: "private.pdf" }], answers: [{ value: "secret answer" }],
  }];
  const url = "http://localhost/api/admin/applications/export?q=app&service=svc&stage=review&payment=pending";
  const exported = await exportApplications(req(null, false, url));
  assert.equal(exported.status, 200);
  assert.equal(globalThis.__adminAuditLogMock.entries.length, 0);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries, [{ actorId: id, action: "applications_exported", resourceType: "applications_export", recordId: "", before: "", after: "" }]);
  assert.equal(exported.headers.get("cache-control"), "no-store, max-age=0");
  const csvBytes = new Uint8Array(await exported.arrayBuffer());
  assert.deepEqual([...csvBytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const csv = new TextDecoder().decode(csvBytes);
  assert.match(csv, /Date \(Asia\/Riyadh\)/);
  assert.ok(csv.includes("\"'+966500000000\""));
  assert.doesNotMatch(csv, /private\.pdf|secret answer/);
  assert.deepEqual(globalThis.__adminApplicationMock.countFilter, globalThis.__adminApplicationMock.lastFilter);
  assert.equal(globalThis.__adminApplicationMock.lastFilter.productId, "svc");
  assert.equal(globalThis.__adminApplicationMock.lastFilter.stage, "review");
  assert.equal(globalThis.__adminApplicationMock.lastFilter["payment.status"], "pending");
  assert.equal(globalThis.__adminApplicationMock.lastFilter.$or[0].trackingCode.source, "app");
  const listed = await listApplications(req(null, false, "http://localhost/api/admin/applications?page=2&service=svc&stage=review&payment=pending&q=app"));
  assert.equal(listed.status, 200);
  assert.equal(globalThis.__adminApplicationMock.lastFilter.productId, "svc");
  assert.equal(globalThis.__adminApplicationMock.lastFilter.stage, "review");
  assert.equal(globalThis.__adminApplicationMock.lastFilter["payment.status"], "pending");
  assert.equal((await body(listed)).page, 2);
});

test("application CSV export rejects over 5,000 rows and neutralizes formula-leading cells", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { id, role: "admin" } } };
  globalThis.__adminApplicationMock.total = 5001;
  const tooMany = await exportApplications(req(null));
  assert.equal(tooMany.status, 413);
  assert.equal(globalThis.__afterQueue.length, 0);
  assert.match((await body(tooMany)).error, /Please narrow your filters/);
  assert.equal(globalThis.__adminApplicationMock.list, undefined);

  globalThis.__adminApplicationMock.total = 1;
  globalThis.__adminApplicationMock.list = [{
    trackingCode: "=SUM(1,1)", createdAt: "2025-01-01T00:00:00.000Z", service: { name: "@cmd", pricing: { currency: "SAR" } },
    applicant: { name: "-name", phone: "+966123", email: "\t=1+1" }, stage: "=stage", payment: { status: "+paid", amount: -10 },
  }];
  const csv = await (await exportApplications(req(null))).text();
  assert.equal(globalThis.__afterQueue.length, 1);
  assert.match(csv, /"'=SUM\(1,1\)"/);
  assert.match(csv, /"'\+966123"/);
  assert.match(csv, /"'@cmd"/);
  assert.match(csv, /"'\-name"/);
  assert.match(csv, /"'\t=1\+1"/);
  assert.match(csv, /"'\+paid"/);
  assert.match(csv, /"'-10"/);
});

test("application GET/PATCH validate IDs and body, enforce configured stages/payment actions, and preserve success", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { email: "admin@example.test" } } };
  assert.equal((await getApplication(req(null), ctx("bad"))).status, 400);
  assert.equal((await patchApplication(req(null), ctx("bad"))).status, 400);
  assert.equal((await getApplication(req(null), ctx())).status, 404);
  assert.equal((await patchApplication(req(null, true), ctx())).status, 400);
  globalThis.__adminApplicationMock.byId[id] = appRecord();
  globalThis.__adminApplicationMock.byId[id].payment.mpgsSuccessIndicator = "must-stay-server-only";
  const applicationResponse = await getApplication(req(null), ctx());
  assert.equal(applicationResponse.status, 200);
  assert.equal(Object.hasOwn((await body(applicationResponse)).application.payment, "mpgsSuccessIndicator"), false);
  assert.equal((await patchApplication(req({ stage: "missing" }), ctx())).status, 400);
  assert.equal((await patchApplication(req({ paymentStatus: "failed" }), ctx())).status, 400);
  globalThis.__adminProductMock.authResult = { session: { user: { email: "admin@example.test" } } };
  const updated = await patchApplication(req({ stage: "done", customerNote: "", paymentStatus: "paid", injected: true }), ctx());
  assert.equal(updated.status, 200);
  const saved = (await body(updated)).application;
  assert.equal(saved.stage, "done");
  assert.equal(saved.payment.status, "paid");
  assert.equal("injected" in saved, false);
});

test("application payment cancellation uses the centralized transition rules", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { email: "admin@example.test" } } };
  const application = appRecord();
  globalThis.__adminApplicationMock.byId[id] = application;
  const cancelled = await patchApplication(req({ paymentStatus: "cancelled" }), ctx());
  assert.equal(cancelled.status, 200);
  assert.equal((await body(cancelled)).application.payment.status, "cancelled");
  const paidAfterCancel = await patchApplication(req({ paymentStatus: "paid" }), ctx());
  assert.equal(paidAfterCancel.status, 409);
  assert.equal(application.payment.status, "cancelled");
});

test("only confirmed bank-transfer paid payments can be reset to pending and the change is audited", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { id: "admin" } } };
  const application = appRecord();
  application.payment.status = "paid";
  application.payment.verifiedBy = "admin@example.test";
  application.payment.verifiedAt = new Date();
  globalThis.__adminApplicationMock.byId[id] = application;
  const unconfirmed = await patchApplication(req({ paymentStatus: "pending" }), ctx());
  assert.equal(unconfirmed.status, 409);
  assert.equal(application.payment.status, "paid");
  const resetResponse = await patchApplication(req({ paymentStatus: "pending", confirmPaymentReset: true }), ctx());
  assert.equal(resetResponse.status, 200);
  assert.equal(application.payment.status, "pending");
  assert.equal(application.payment.verifiedBy, "");
  assert.equal(application.payment.verifiedAt, null);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries.map(({ before, after }) => ({ before, after })), [{ before: "paid", after: "pending" }]);
});

test("online card payment status cannot be edited by admin", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { id: "admin" } } };
  const application = appRecord();
  application.payment.method = "onlineCard";
  globalThis.__adminApplicationMock.byId[id] = application;
  assert.equal((await patchApplication(req({ paymentStatus: "paid" }), ctx())).status, 409);
  application.payment.status = "paid";
  assert.equal((await patchApplication(req({ paymentStatus: "pending", confirmPaymentReset: true }), ctx())).status, 409);
  assert.equal(globalThis.__afterQueue.length, 0);
});

test("application document route keeps signed URL response while validating ID and missing assets", async () => {
  reset();
  assert.equal((await getDocument(req(null), ctx("bad"))).status, 400);
  assert.equal((await getDocument(req(null), ctx())).status, 404);
  const asset = { publicId: "private", version: 1, format: "pdf", resourceType: "raw", name: "document.pdf" };
  globalThis.__adminApplicationMock.byId[id] = { documents: [asset], payment: {} };
  const response = await getDocument(req(null, false, "http://localhost/api/admin/applications/test/document?key=0"), ctx());
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { url: "https://api.cloudinary.com/v1_1/mock/raw/download?signature=mock", name: "document.pdf" });
});

test("application document deletion is admin-only, scoped to one application, and records per-asset partial results", async () => {
  reset();
  assert.equal((await deleteApplicationDocuments(req(null), ctx("bad"))).status, 400);
  globalThis.__adminProductMock.authResult = { error: new Response(null, { status: 401 }) };
  assert.equal((await deleteApplicationDocuments(req(null), ctx())).status, 401);
  globalThis.__adminProductMock.authResult = { error: new Response(null, { status: 403 }) };
  assert.equal((await deleteApplicationDocuments(req(null), ctx())).status, 403);
  globalThis.__adminProductMock.authResult = { session: { user: { id: "admin" } } };
  const app = appRecord();
  app.documents = [
    { publicId: "owned-success", resourceType: "raw", format: "pdf" },
    { publicId: "owned-failure", resourceType: "image", format: "jpg" },
  ];
  app.payment.bankSlip = { publicId: "owned-slip", resourceType: "raw", format: "pdf" };
  app.save = async () => { globalThis.__adminApplicationMock.saveCount = (globalThis.__adminApplicationMock.saveCount || 0) + 1; };
  globalThis.__adminApplicationMock.byId[id] = app;
  globalThis.__adminApplicationMock.byId["fedcba987654321001234567"] = { documents: [{ publicId: "foreign-document", resourceType: "raw", format: "pdf" }], payment: {} };
  globalThis.__adminApplicationMock.cloudDeleteResults = { "owned-failure": new Error("provider detail") };
  const response = await deleteApplicationDocuments(req(null), ctx());
  assert.equal(response.status, 200);
  const result = await body(response);
  assert.deepEqual(result.deleted, ["0", "bankSlip"]);
  assert.deepEqual(result.failed, [{ key: "1", error: "Could not delete this Cloudinary document or save its deletion status." }]);
  assert.ok(app.documents[0].deletedAt instanceof Date);
  assert.equal(app.documents[1].deletedAt, undefined);
  assert.ok(app.payment.bankSlip.deletedAt instanceof Date);
  assert.deepEqual(globalThis.__adminApplicationMock.cloudDeletes, ["owned-success", "owned-failure", "owned-slip"]);
  assert.equal(globalThis.__adminApplicationMock.byId["fedcba987654321001234567"].documents[0].deletedAt, undefined);
  assert.equal(globalThis.__adminApplicationMock.saveCount, 2);
});

test("application document delete leaves DB untouched when every Cloudinary delete fails; deleted assets cannot get URLs", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { id: "admin" } } };
  const app = appRecord();
  app.documents = [{ publicId: "fail-only", resourceType: "raw", format: "pdf" }];
  app.save = async () => { throw new Error("must not save"); };
  globalThis.__adminApplicationMock.byId[id] = app;
  globalThis.__adminApplicationMock.cloudDeleteResults = { "fail-only": new Error("provider detail") };
  const failed = await deleteApplicationDocuments(req(null), ctx());
  assert.equal(failed.status, 502);
  assert.equal(app.documents[0].deletedAt, undefined);
  assert.equal((await body(failed)).failed[0].key, "0");
  app.documents[0].deletedAt = new Date();
  const urlResponse = await getDocument(req(null, false, "http://localhost/api/admin/applications/test/document?key=0"), ctx());
  assert.equal(urlResponse.status, 410);
  assert.deepEqual(await body(urlResponse), { error: "This document has been deleted." });
});

test("application email preserves existing 404/409/502 and response fields", async () => {
  reset();
  let response = await sendApplicationEmail(req(null), ctx("bad"));
  assert.equal(response.status, 404);
  globalThis.__adminApplicationMock.emailStatus = "sent";
  response = await sendApplicationEmail(req(null), ctx());
  assert.equal(response.status, 409);
  assert.equal(globalThis.__adminApplicationMock.emailQuery.emailStatus.$in.includes("failed"), true);
  globalThis.__adminApplicationMock.emailStatus = "pending";
  response = await sendApplicationEmail(req(null), ctx());
  assert.equal(response.status, 409);
  globalThis.__adminApplicationMock.emailStatus = "failed";
  globalThis.__adminApplicationMock.emailResult = { status: "failed", reason: "SMTP delivery failed" };
  response = await sendApplicationEmail(req(null), ctx());
  assert.equal(response.status, 502);
  assert.deepEqual(await body(response), { success: false, status: "failed", reason: "SMTP delivery failed" });
  globalThis.__adminApplicationMock.emailResult = new Error("private SMTP host/stack");
  response = await sendApplicationEmail(req(null), ctx());
  assert.equal(response.status, 502);
  assert.deepEqual(await body(response), { success: false, status: "failed", reason: "Application email failed." });
});

const policyBody = { slug: "terms", title: "Terms", sections: [{ title: "Use", clauses: ["Clause"] }] };
test("policies PUT handles malformed/invalid input and preserves valid save contract", async () => {
  reset();
  assert.equal((await updatePolicy(req(null, true))).status, 400);
  assert.equal((await updatePolicy(req({ ...policyBody, extra: true, title: {} }))).status, 400);
  const response = await updatePolicy(req({ ...policyBody, extra: "ignored" }));
  assert.equal(response.status, 200);
  assert.equal((await body(response)).slug, "terms");
  assert.deepEqual(globalThis.__adminPolicyMock.update.$set.sections, policyBody.sections);
});

test("company GET/PUT preserves fields, validates JSON and hides DB errors", async () => {
  reset();
  const company = Object.fromEntries(["legalName", "crNumber", "vatNumber", "nationalAddress", "supportEmail", "phone", "complaintsEmail", "privacyEmail", "whatsapp", "xUrl", "facebookUrl"].map((key) => [key, ""]));
  const malformed = await updateCompany(req(null, true));
  assert.equal(malformed.status, 400);
  const valid = await updateCompany(req({ ...company, legalName: "Example", extra: "ignored" }));
  assert.equal(valid.status, 200);
  assert.equal((await body(valid)).legalName, "Example");
  assert.equal("extra" in globalThis.__adminCompanyMock.update, false);
  globalThis.__adminCompanyMock.dbError = new Error("private company database detail");
  const failed = await getCompany();
  assert.equal(failed.status, 500);
  assert.deepEqual(await body(failed), { error: "Could not load company details." });
});

test("seed is blocked in production and retains development 409/insert behavior", async () => {
  reset();
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const blocked = await seedProducts();
    assert.equal(blocked.status, 404);
    assert.deepEqual(await body(blocked), { error: "Not found" });
    assert.equal(globalThis.__adminDbCalls, 0);
  } finally {
    if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
  }
  process.env.NODE_ENV = "development";
  globalThis.__adminProductMock.count = 1;
  assert.equal((await seedProducts()).status, 409);
  globalThis.__adminProductMock.count = 0;
  const seeded = await seedProducts();
  assert.equal(seeded.status, 200);
  assert.deepEqual(await body(seeded), { success: true, seeded: 1 });
  if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
});


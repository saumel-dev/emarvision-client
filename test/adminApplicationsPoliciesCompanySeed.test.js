import test from "node:test";
import assert from "node:assert/strict";
import { GET as listApplications } from "../src/app/api/admin/applications/route.js";
import { GET as getApplication, PATCH as patchApplication } from "../src/app/api/admin/applications/[id]/route.js";
import { GET as getDocument } from "../src/app/api/admin/applications/[id]/document/route.js";
import { POST as sendApplicationEmail } from "../src/app/api/admin/applications/[id]/email/route.js";
import { GET as getPolicies, PUT as updatePolicy } from "../src/app/api/admin/policies/route.js";
import { GET as getCompany, PUT as updateCompany } from "../src/app/api/admin/company/route.js";
import { POST as seedProducts } from "../src/app/api/admin/seed/route.js";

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

test("application GET/PATCH validate IDs and body, enforce configured stages/payment actions, and preserve success", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { session: { user: { email: "admin@example.test" } } };
  assert.equal((await getApplication(req(null), ctx("bad"))).status, 400);
  assert.equal((await patchApplication(req(null), ctx("bad"))).status, 400);
  assert.equal((await getApplication(req(null), ctx())).status, 404);
  assert.equal((await patchApplication(req(null, true), ctx())).status, 400);
  globalThis.__adminApplicationMock.byId[id] = appRecord();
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

test("application document route keeps signed URL response while validating ID and missing assets", async () => {
  reset();
  assert.equal((await getDocument(req(null), ctx("bad"))).status, 400);
  assert.equal((await getDocument(req(null), ctx())).status, 404);
  const asset = { publicId: "private", version: 1, format: "pdf", resourceType: "raw", name: "document.pdf" };
  globalThis.__adminApplicationMock.byId[id] = { documents: [asset], payment: {} };
  const response = await getDocument(req(null, false, "http://localhost/api/admin/applications/test/document?key=0"), ctx());
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { url: "https://res.cloudinary.com/mock/s--signature--/private-document.pdf", name: "document.pdf" });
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


import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { GET as listInquiries } from "../src/app/api/admin/inquiries/route.js";
import { GET as getInquiry, PATCH as patchInquiry, DELETE as deleteInquiry } from "../src/app/api/admin/inquiries/[id]/route.js";
import { POST as sendInquiryEmail } from "../src/app/api/admin/inquiries/[id]/email/route.js";
import { GET as exportInquiries } from "../src/app/api/admin/inquiries/export/route.js";
import { flushAfterQueue } from "./mocks/next-server.js";

const id = "0123456789abcdef01234567";
function req(data, malformed = false, url = "http://localhost/api/admin/inquiries") {
  return { url, headers: new Headers(), json: async () => { if (malformed) throw new SyntaxError("bad JSON"); return data; } };
}
function ctx(value = id) { return { params: Promise.resolve({ id: value }) }; }
async function body(response) { return response.json(); }
function reset() {
  globalThis.__deferAfter = true;
  globalThis.__afterQueue = [];
  globalThis.__adminAuditLogMock = { entries: [] };
  globalThis.__adminProductMock = {};
  globalThis.__adminInquiryMock = { byId: {} };
}

test("inquiry list defaults invalid pages to one, validates status, keeps response shape", async () => {
  reset();
  globalThis.__adminInquiryMock.list = [{ _id: id }];
  globalThis.__adminInquiryMock.total = 1;
  const response = await listInquiries(req(null, false, "http://localhost/api/admin/inquiries?page=oops"));
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { inquiries: [{ _id: id }], total: 1, page: 1, pages: 1 });
  assert.equal(globalThis.__adminInquiryMock.skip, 0);
  const badStatus = await listInquiries(req(null, false, "http://localhost/api/admin/inquiries?status=unknown"));
  assert.equal(badStatus.status, 400);
  assert.equal(typeof (await body(badStatus)).error, "string");
});

test("inquiry GET/PATCH/DELETE validate IDs, malformed JSON/status, preserve 404 and valid actions", async () => {
  reset();
  assert.equal((await getInquiry(req(null), ctx("bad"))).status, 400);
  assert.equal((await patchInquiry(req(null), ctx("bad"))).status, 400);
  assert.equal((await deleteInquiry(req(null), ctx("bad"))).status, 400);
  assert.equal((await getInquiry(req(null), ctx())).status, 404);
  assert.equal((await deleteInquiry(req(null), ctx())).status, 404);
  assert.equal((await patchInquiry(req(null, true), ctx())).status, 400);
  const invalidStatus = await patchInquiry(req({ status: "other" }), ctx());
  assert.equal(invalidStatus.status, 400);

  globalThis.__adminInquiryMock.updated = { _id: id, status: "closed" };
  const updated = await patchInquiry(req({ status: "closed", extra: "ignored" }), ctx());
  assert.equal(updated.status, 200);
  assert.deepEqual(globalThis.__adminInquiryMock.patchCall.update, { status: "closed" });
  assert.equal(globalThis.__adminInquiryMock.patchCall.options.runValidators, true);
  globalThis.__adminInquiryMock.byId[id] = { _id: id };
  const deleted = await deleteInquiry(req(null), ctx());
  assert.equal(deleted.status, 200);
  assert.deepEqual(await body(deleted), { success: true });
});

test("email route preserves existing 404, 409, 502 and response shapes, sanitizing only thrown errors", async () => {
  reset();
  let response = await sendInquiryEmail(req(null), ctx("bad"));
  assert.equal(response.status, 404);
  assert.deepEqual(await body(response), { error: "Inquiry not found." });

  globalThis.__adminInquiryMock.emailReservation = null;
  response = await sendInquiryEmail(req(null), ctx());
  assert.equal(response.status, 409);
  assert.deepEqual(await body(response), { error: "This auto-reply is already sent or currently being processed." });

  globalThis.__adminInquiryMock.emailReservation = { _id: id };
  globalThis.__adminInquiryMock.mailResult = { status: "failed", reason: "SMTP authentication failed" };
  response = await sendInquiryEmail(req(null), ctx());
  assert.equal(response.status, 502);
  assert.deepEqual(await body(response), { success: false, status: "failed", reason: "SMTP authentication failed" });

  globalThis.__adminInquiryMock.mailResult = new Error("private SMTP host and stack detail");
  response = await sendInquiryEmail(req(null), ctx());
  assert.equal(response.status, 502);
  assert.deepEqual(await body(response), { success: false, status: "failed", reason: "Inquiry auto-reply failed." });
});

test("inquiry export requires admin and returns a generic JSON error on DB failure", async () => {
  reset();
  globalThis.__adminProductMock.authResult = { error: Response.json({ error: "Forbidden" }, { status: 403 }) };
  const forbidden = await exportInquiries();
  assert.equal(forbidden.status, 403);
  globalThis.__adminProductMock.authResult = {};
  globalThis.__adminInquiryMock.dbError = new Error("private database detail");
  const failed = await exportInquiries();
  assert.equal(failed.status, 500);
  assert.deepEqual(await body(failed), { error: "Could not export inquiries." });
  assert.equal(globalThis.__afterQueue.length, 0);

  delete globalThis.__adminInquiryMock.dbError;
  globalThis.__adminProductMock.authResult = { session: { user: { id, role: "admin" } } };
  globalThis.__adminInquiryMock.total = 5001;
  const oversized = await exportInquiries();
  assert.equal(oversized.status, 413);
  assert.match((await body(oversized)).error, /More than 5,000 inquiries/);
  assert.equal(oversized.headers.get("cache-control"), "no-store, max-age=0");
  assert.equal(globalThis.__afterQueue.length, 0);

  globalThis.__adminInquiryMock.total = 5000;
  globalThis.__adminInquiryMock.list = [{
    name: "=2+2", company: "Company", email: "test@example.test", phone: "123", interest: "Interest",
    message: "Message", status: "new", createdAt: "2026-12-24T00:00:00.000Z",
  }];
  const exported = await exportInquiries();
  assert.equal(exported.status, 200);
  assert.equal(exported.headers.get("cache-control"), "no-store, max-age=0");
  const bytes = new Uint8Array(await exported.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
  const csv = new TextDecoder().decode(bytes);
  assert.match(csv, /"Name","Company","Email","Phone","Interest","Message","Status","Date"/);
  assert.ok(csv.includes("\"'=2+2\""));
  assert.equal(globalThis.__adminInquiryMock.limit, 5001);
  assert.equal(globalThis.__adminAuditLogMock.entries.length, 0);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries, [{ actorId: id, action: "inquiries_exported", resourceType: "inquiries_export", recordId: "", before: "", after: "" }]);
});

test("inquiry export UI renders server limit errors accessibly", async () => {
  const source = await readFile(new URL("../src/app/admin/(protected)/inquiries/ExportInquiriesButton.jsx", import.meta.url), "utf8");
  assert.match(source, /response\.json\(\)/);
  assert.match(source, /setError\(exportError\.message/);
  assert.match(source, /role="alert"/);
});


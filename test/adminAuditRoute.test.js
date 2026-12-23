import test from "node:test";
import assert from "node:assert/strict";
import { GET } from "../src/app/api/admin/audit-logs/route.js";

const id = "0123456789abcdef01234567";
function request(url = "http://localhost/api/admin/audit-logs") { return { url }; }

function setup() {
  globalThis.__adminProductMock = { authResult: {} };
  globalThis.__adminAuditLogMock = { entries: [] };
  globalThis.__adminUserMock = {
    users: {
      find(filter, options) {
        globalThis.__adminUserMock.findCall = { filter, options };
        return { toArray: async () => globalThis.__adminUserMock.userRows || [] };
      },
    },
    locks: {},
  };
  globalThis.__adminDbCalls = 0;
}

test("audit API denies anonymous and non-admin requests before reading logs", async () => {
  setup();
  globalThis.__adminProductMock.authResult = { error: Response.json({ error: "Unauthorized" }, { status: 401 }) };
  assert.equal((await GET(request())).status, 401);
  globalThis.__adminProductMock.authResult = { error: Response.json({ error: "Forbidden" }, { status: 403 }) };
  assert.equal((await GET(request())).status, 403);
  assert.equal(globalThis.__adminAuditLogMock.countCalls || 0, 0);
  assert.equal(globalThis.__adminDbCalls || 0, 0);
});

test("audit API caps page size, clamps page, resolves current admins and exposes only the requested fields", async () => {
  setup();
  globalThis.__adminProductMock.authResult = { session: { user: { id, role: "admin" } } };
  globalThis.__adminAuditLogMock = {
    total: 53,
    entries: [
      ...Array.from({ length: 50 }, (_, index) => ({ actorId: "old", action: "record_deleted", resourceType: "product", recordId: String(index), createdAt: new Date("2026-12-23T00:00:00Z") })),
      { actorId: "known", action: "record_deleted", resourceType: "client", recordId: id, createdAt: new Date("2026-12-24T05:00:00Z"), note: "never return" },
      { actorId: "missing", action: "admin_activated", resourceType: "admin_user", recordId: "target", createdAt: new Date("2026-12-24T04:00:00Z"), email: "never@example.test" },
      { actorId: "old", action: "applications_exported", resourceType: "applications_export", recordId: "", createdAt: new Date("2026-12-24T03:00:00Z") },
    ],
  };
  globalThis.__adminUserMock.userRows = [{ _id: "known", name: "Current Admin", email: "admin@example.test" }];
  const response = await GET(request("http://localhost/api/admin/audit-logs?page=999&limit=500"));
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.page, 2);
  assert.equal(result.pages, 2);
  assert.equal(result.pageSize, 50);
  assert.equal(result.total, 53);
  assert.equal(globalThis.__adminAuditLogMock.limit, 50);
  assert.equal(globalThis.__adminAuditLogMock.skip, 50);
  assert.deepEqual(Object.keys(result.entries[0]), ["time", "admin", "action", "targetType", "targetId"]);
  assert.deepEqual(result.entries[0], {
    time: "2026-12-24T05:00:00.000Z", admin: "Current Admin", action: "record_deleted", targetType: "client", targetId: id,
  });
  globalThis.__adminUserMock.userRows = [{ _id: "known", name: "", email: "admin@example.test" }];
  const fallback = await GET(request("http://localhost/api/admin/audit-logs?page=2"));
  const fallbackResult = await fallback.json();
  assert.equal(fallbackResult.entries[0].admin, "admin@example.test");
  assert.equal(fallbackResult.entries[1].admin, "missing");
  assert.equal(fallback.headers.get("cache-control"), "no-store, max-age=0");
});

test("invalid page defaults to one and audit read failures return a generic error", async () => {
  setup();
  globalThis.__adminProductMock.authResult = { session: { user: { id, role: "admin" } } };
  globalThis.__adminAuditLogMock.total = 1;
  globalThis.__adminAuditLogMock.entries = [];
  const invalidPage = await GET(request("http://localhost/api/admin/audit-logs?page=-3"));
  assert.equal((await invalidPage.json()).page, 1);
  globalThis.__adminAuditLogMock.dbError = new Error("private database failure");
  const failure = await GET(request());
  assert.equal(failure.status, 500);
  assert.deepEqual(await failure.json(), { error: "Could not load audit logs." });
});

import test from "node:test";
import assert from "node:assert/strict";
import { GET as listClients, POST as createClient } from "../src/app/api/admin/clients/route.js";
import { GET as getClient, PUT as updateClient, DELETE as deleteClient } from "../src/app/api/admin/clients/[id]/route.js";
import { POST as createProject } from "../src/app/api/admin/clients/[id]/projects/route.js";
import { PUT as updateProject, DELETE as deleteProject } from "../src/app/api/admin/projects/[id]/route.js";
import { clientSearchTerm, escapeSearchRegex } from "../src/app/lib/clientSearch.js";

const id = "0123456789abcdef01234567";
function req(data, malformed = false) { return { json: async () => { if (malformed) throw new SyntaxError("bad JSON"); return data; } }; }
function ctx(value = id, key = "id") { return { params: Promise.resolve({ [key]: value }) }; }
async function body(response) { return response.json(); }
function reset() {
  globalThis.__adminProductMock = {};
  globalThis.__adminClientMock = { byId: {} };
  globalThis.__adminProjectMock = { byId: {} };
}

test("clients POST handles malformed/invalid input and accepts optional blank email and phone", async () => {
  reset();
  for (const response of [
    await createClient(req(null, true)),
    await createClient(req({ name: 4 })),
    await createClient(req({ name: "A", status: "unknown" })),
    await createClient(req({ name: "A", email: "not-email" })),
  ]) {
    assert.equal(response.status, 400);
    assert.equal(typeof (await body(response)).error, "string");
  }
  const valid = await createClient(req({ name: " Example ", email: "", phone: "", role: "admin" }));
  assert.equal(valid.status, 201);
  assert.deepEqual(globalThis.__adminClientMock.created, { name: "Example", email: "", phone: "", company: "", region: "", notes: "", status: "active" });
});

test("client GET/PUT/DELETE validate IDs, preserve 404 and support valid update", async () => {
  reset();
  for (const handler of [getClient, updateClient, deleteClient]) {
    const response = await handler(req({ name: "A" }), ctx("bad"));
    assert.equal(response.status, 400);
  }
  assert.equal((await getClient(req(null), ctx())).status, 404);
  assert.equal((await updateClient(req({ name: "New" }), ctx())).status, 404);
  assert.equal((await deleteClient(req(null), ctx())).status, 404);

  globalThis.__adminClientMock.updated = { _id: id, name: "New" };
  const updated = await updateClient(req({ name: " New ", status: "vip", isAdmin: true }), ctx());
  assert.equal(updated.status, 200);
  assert.deepEqual(globalThis.__adminClientMock.updateCall.value, { name: "New", status: "vip" });
  assert.equal(globalThis.__adminClientMock.updateCall.options.runValidators, true);
});

test("client DELETE retains project-first delete behavior", async () => {
  reset();
  globalThis.__adminClientMock.byId[id] = { _id: id };
  const response = await deleteClient(req(null), ctx());
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { success: true });
  assert.deepEqual(globalThis.__adminProjectMock.deleteManyFilter, { clientId: id });
});

test("nested project creation validates client ID, JSON, type, enum, date and non-negative value", async () => {
  reset();
  assert.equal((await createProject(req({ title: "T" }), ctx("bad"))).status, 400);
  for (const data of [null, { title: "T", status: "other" }, { title: "T", startDate: "not-a-date" }, { title: "T", value: -1 }, { title: "T", value: 1_000_000_001 }, { title: 4 }]) {
    const response = await createProject(req(data, data === null), ctx());
    assert.equal(response.status, 400);
    assert.equal(typeof (await body(response)).error, "string");
  }
  const created = await createProject(req({ title: " Site ", value: "1250", startDate: "", dueDate: "", status: "pending", extra: true }), ctx());
  assert.equal(created.status, 201);
  assert.equal(globalThis.__adminProjectMock.created.value, 1250);
  assert.equal(globalThis.__adminProjectMock.created.startDate, null);
  assert.equal("extra" in globalThis.__adminProjectMock.created, false);
});

test("project PUT supports status-only partial update and validators", async () => {
  reset();
  assert.equal((await updateProject(req({ status: "ongoing" }), ctx("bad"))).status, 400);
  assert.equal((await updateProject(req(null, true), ctx())).status, 400);
  globalThis.__adminProjectMock.updated = { _id: id, status: "ongoing" };
  const response = await updateProject(req({ status: "ongoing", injected: true }), ctx());
  assert.equal(response.status, 200);
  assert.deepEqual(globalThis.__adminProjectMock.updateCall.value, { status: "ongoing" });
  assert.equal(globalThis.__adminProjectMock.updateCall.options.runValidators, true);
});

test("project DELETE validates ID and preserves missing/success responses", async () => {
  reset();
  assert.equal((await deleteProject(req(null), ctx("bad"))).status, 400);
  assert.equal((await deleteProject(req(null), ctx())).status, 404);
  globalThis.__adminProjectMock.byId[id] = { _id: id };
  const response = await deleteProject(req(null), ctx());
  assert.equal(response.status, 200);
  assert.deepEqual(await body(response), { success: true });
});

test("client search escapes regex metacharacters and caps input length", () => {
  for (const value of ["(a+)+", ".*"]) {
    const escaped = escapeSearchRegex(value);
    assert.equal(new RegExp(escaped).test(value), true);
    assert.equal(new RegExp(escaped).test("unrelated text"), false);
  }
  assert.equal(clientSearchTerm("x".repeat(220)).length, 200);
});


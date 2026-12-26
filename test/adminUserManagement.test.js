import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { ObjectId } from "mongodb";
import { createAdminUserManagement, isUserDisabled } from "../src/app/lib/adminUserManagement.js";
import { GET, POST, PATCH, DELETE, maxDuration } from "../src/app/api/admin/users/route.js";
import { flushAfterQueue } from "./mocks/next-server.js";

const ID_A = "00000000000000000000000a";
const ID_B = "00000000000000000000000b";

function memoryHarness(initialUsers, { clock = () => new Date() } = {}) {
  const data = initialUsers.map((user) => ({ ...user }));
  let lock = null;
  const users = {
    find(filter) {
      return { toArray: async () => data.filter((user) => !filter.role || user.role === filter.role).map((user) => ({ ...user })) };
    },
    findOne: async (filter) => data.find((user) => user._id instanceof ObjectId && filter._id instanceof ObjectId && user._id.equals(filter._id) && user.role === filter.role) ?? null,
  };
  const locks = {
    findOneAndUpdate: async (filter, update) => {
      if (lock && lock.expiresAt > clock()) {
        const error = new Error("duplicate"); error.code = 11000; throw error;
      }
      lock = { _id: filter._id, ...update.$set };
      return { ...lock };
    },
    deleteOne: async (filter) => { if (lock?.owner === filter.owner) lock = null; },
    getLock: () => lock && { ...lock },
    setLock: (value) => { lock = value && { ...value }; },
  };
  const activeSessions = new Set(data.map((user) => String(user._id)));
  const calls = { banned: [], unbanned: [] };
  const manager = createAdminUserManagement({
    collection: users,
    lockCollection: locks,
    wait: async () => new Promise((resolve) => setTimeout(resolve, 2)),
    now: clock,
    banUser: async ({ body }) => {
      calls.banned.push(body.userId);
      const user = data.find((entry) => entry._id instanceof ObjectId && entry._id.equals(new ObjectId(body.userId)));
      user.banned = true;
      activeSessions.delete(String(body.userId));
      return { user };
    },
    unbanUser: async ({ body }) => {
      calls.unbanned.push(body.userId);
      const user = data.find((entry) => entry._id instanceof ObjectId && entry._id.equals(new ObjectId(body.userId)));
      user.banned = false;
      return { user };
    },
  });
  return { data, manager, activeSessions, calls, users, locks };
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

test("admin user status treats permanent/current bans as disabled and expired bans as active", () => {
  const now = new Date("2026-01-01T00:00:00Z");
  assert.equal(isUserDisabled({ banned: true }, now), true);
  assert.equal(isUserDisabled({ banned: true, banExpires: new Date("2026-01-02T00:00:00Z") }, now), true);
  assert.equal(isUserDisabled({ banned: true, banExpires: new Date("2025-12-31T00:00:00Z") }, now), false);
  assert.equal(isUserDisabled({ banned: false }, now), false);
});

test("deactivate, activate, and remove resolve admin ids stored as Mongo ObjectIds", async () => {
  const targetId = new ObjectId();
  const otherId = new ObjectId();
  const rows = [{ _id: targetId, role: "admin", banned: false }, { _id: otherId, role: "admin", banned: false }];
  const collection = {
    find: () => ({ toArray: async () => rows }),
    findOne: async (filter) => rows.find((row) => filter._id instanceof ObjectId && row._id.equals(filter._id)) ?? null,
    deleteOne: async (filter) => { const row = filter._id instanceof ObjectId ? rows.find((entry) => entry._id.equals(filter._id)) : null; if (row) rows.splice(rows.indexOf(row), 1); return { deletedCount: row ? 1 : 0 }; },
  };
  const sessions = [{ _id: new ObjectId(), userId: targetId }, { _id: new ObjectId(), userId: otherId }];
  const accounts = [{ _id: new ObjectId(), userId: targetId }, { _id: new ObjectId(), userId: otherId }];
  const removed = { sessions: 0, accounts: 0 };
  const manager = createAdminUserManagement({ collection,
    lockCollection: { findOneAndUpdate: async (_filter, update) => ({ ...update.$set }), deleteOne: async () => {} },
    sessionCollection: { deleteMany: async (filter) => { const matches = filter.userId instanceof ObjectId ? sessions.filter((row) => row.userId.equals(filter.userId)) : []; removed.sessions += matches.length; for (const row of matches) sessions.splice(sessions.indexOf(row), 1); return { deletedCount: matches.length }; } },
    accountCollection: { deleteMany: async (filter) => { const matches = filter.userId instanceof ObjectId ? accounts.filter((row) => row.userId.equals(filter.userId)) : []; removed.accounts += matches.length; for (const row of matches) accounts.splice(accounts.indexOf(row), 1); return { deletedCount: matches.length }; } },
    banUser: async ({ body, headers }) => { assert.ok(headers instanceof Headers); const row = rows.find((entry) => entry._id.equals(new ObjectId(body.userId))); if (row) row.banned = true; for (const session of [...sessions]) if (session.userId.equals(new ObjectId(body.userId))) sessions.splice(sessions.indexOf(session), 1); },
    unbanUser: async ({ body }) => { const row = rows.find((entry) => entry._id.equals(new ObjectId(body.userId))); if (row) row.banned = false; },
  });
  await manager.deactivate({ userId: targetId.toHexString(), actorId: "owner", headers: new Headers() });
  assert.equal(rows[0].banned, true);
  assert.equal(sessions.length, 1, "deactivation revokes target sessions and preserves another user's session");
  await manager.activate({ userId: targetId.toHexString() });
  assert.equal(rows[0].banned, false);
  sessions.push({ _id: new ObjectId(), userId: targetId });
  await manager.remove({ userId: targetId.toHexString(), actorId: "owner", headers: new Headers() });
  assert.deepEqual(removed, { sessions: 0, accounts: 1 });
  assert.equal(sessions.length, 1);
  assert.equal(accounts.length, 1, "remove preserves another user's account record");
  assert.equal(rows.some((row) => row._id.equals(targetId)), false);
});

test("owner cannot be deactivated even when another active admin exists", async () => {
  const h = memoryHarness([
    { _id: new ObjectId("0000000000000000000000ee"), role: "admin", isOwner: true, banned: false },
    { _id: new ObjectId("0000000000000000000000ab"), role: "admin", banned: false },
  ]);
  await assert.rejects(h.manager.deactivate({ userId: "0000000000000000000000ee", actorId: "0000000000000000000000ab", headers: new Headers() }), /CANNOT_DISABLE_OWNER/);
  assert.deepEqual(h.calls.banned, []);
});

test("deactivation prevents self-disable and the last active admin", async () => {
  const { manager, calls } = memoryHarness([{ _id: new ObjectId(ID_A), role: "admin" }]);
  await assert.rejects(manager.deactivate({ userId: ID_A, actorId: ID_A }), /CANNOT_DISABLE_SELF/);
  await assert.rejects(manager.deactivate({ userId: ID_A, actorId: "0000000000000000000000ff" }), /LAST_ACTIVE_ADMIN/);
  assert.deepEqual(calls.banned, []);
});

test("two concurrent deactivations leave at least one active admin and ban revokes sessions", async () => {
  const { manager, data, activeSessions, calls } = memoryHarness([
    { _id: new ObjectId(ID_A), role: "admin", banned: false },
    { _id: new ObjectId(ID_B), role: "admin", banned: false },
  ]);
  const results = await Promise.allSettled([
    manager.deactivate({ userId: ID_A, actorId: ID_B, headers: new Headers() }),
    manager.deactivate({ userId: ID_B, actorId: ID_A, headers: new Headers() }),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected" && result.reason.message === "LAST_ACTIVE_ADMIN").length, 1);
  assert.equal(data.filter((user) => user.role === "admin" && !user.banned).length, 1);
  assert.equal(activeSessions.size, 1);
  assert.equal(calls.banned.length, 1);
});

test("a failed ban releases its owned lock", async () => {
  const h = memoryHarness([{ _id: new ObjectId(ID_A), role: "admin" }, { _id: new ObjectId(ID_B), role: "admin" }]);
  const manager = createAdminUserManagement({
    collection: h.users,
    lockCollection: h.locks,
    banUser: async () => { throw new Error("BAN_FAILED"); },
    unbanUser: async () => {},
  });
  await assert.rejects(manager.deactivate({ userId: ID_A, actorId: ID_B }), /BAN_FAILED/);
  assert.equal(h.locks.getLock(), null);
});

test("an abandoned lock becomes acquirable after its lease expires", async () => {
  let currentTime = new Date("2026-01-01T00:00:00Z");
  const h = memoryHarness([{ _id: new ObjectId(ID_A), role: "admin" }, { _id: new ObjectId(ID_B), role: "admin" }], { clock: () => currentTime });
  h.locks.setLock({ _id: "active-admin-users", owner: "crashed-instance", expiresAt: new Date(currentTime.getTime() - 1) });
  await h.manager.deactivate({ userId: ID_A, actorId: ID_B, headers: new Headers() });
  assert.equal(h.calls.banned.length, 1);
  assert.equal(h.locks.getLock(), null);
});

test("separate managers share one lock, and a stale owner cannot release a newer owner's lock", async () => {
  let currentTime = new Date("2026-01-01T00:00:00Z");
  const h = memoryHarness([{ _id: new ObjectId(ID_A), role: "admin" }, { _id: new ObjectId(ID_B), role: "admin" }], { clock: () => currentTime });
  const firstEntered = deferred();
  const secondEntered = deferred();
  const finishFirst = deferred();
  const finishSecond = deferred();
  const first = createAdminUserManagement({
    collection: h.users, lockCollection: h.locks, now: () => currentTime,
    banUser: async () => { firstEntered.resolve(); await finishFirst.promise; }, unbanUser: async () => {},
  });
  const second = createAdminUserManagement({
    collection: h.users, lockCollection: h.locks, now: () => currentTime,
    banUser: async () => { secondEntered.resolve(); await finishSecond.promise; }, unbanUser: async () => {},
    wait: async () => new Promise((resolve) => setTimeout(resolve, 2)),
  });
  const firstRequest = first.deactivate({ userId: ID_A, actorId: ID_B, headers: new Headers() });
  await firstEntered.promise;
  const firstOwner = h.locks.getLock().owner;
  currentTime = new Date(currentTime.getTime() + 60_001);
  const secondRequest = second.deactivate({ userId: ID_B, actorId: ID_A, headers: new Headers() });
  await secondEntered.promise;
  const secondOwner = h.locks.getLock().owner;
  assert.notEqual(secondOwner, firstOwner);
  finishFirst.resolve();
  await firstRequest;
  assert.equal(h.locks.getLock().owner, secondOwner);
  finishSecond.resolve();
  await secondRequest;
  assert.equal(h.locks.getLock(), null);
});

test("Vercel route execution is capped below the MongoDB lock lease", () => {
  assert.equal(maxDuration, 20);
  assert.ok(maxDuration < 60);
});

test("Better Auth ban revokes existing sessions and rejects new sessions for a banned user", async () => {
  const source = await readFile(new URL("../node_modules/better-auth/dist/plugins/admin/routes.mjs", import.meta.url), "utf8");
  const plugin = await readFile(new URL("../node_modules/better-auth/dist/plugins/admin/admin.mjs", import.meta.url), "utf8");
  assert.match(source, /await ctx\.context\.internalAdapter\.deleteUserSessions\(ctx\.body\.userId\)/);
  assert.match(plugin, /if \(user\?\.banned\)[\s\S]*?throw APIError\.from\("FORBIDDEN"/);
});

test("admin user API returns 401/403 before listing or mutating users", async () => {
  let userCollectionCalls = 0;
  globalThis.__adminUserMock = {
    users: { find() { userCollectionCalls += 1; return { toArray: async () => [] }; } },
    locks: {}, banUser: async () => assert.fail("must not ban"), unbanUser: async () => assert.fail("must not unban"),
  };
  globalThis.__adminProductMock = { authResult: { error: Response.json({ error: "Unauthorized" }, { status: 401 }) } };
  assert.equal((await GET()).status, 401);
  assert.equal((await PATCH({ json: async () => ({ userId: "a", action: "deactivate" }) })).status, 401);
  globalThis.__adminProductMock.authResult = { error: Response.json({ error: "Forbidden" }, { status: 403 }) };
  assert.equal((await GET()).status, 403);
  assert.equal((await PATCH({ json: async () => ({ userId: "a", action: "deactivate" }) })).status, 403);
  assert.equal(userCollectionCalls, 0);
});

test("non-owner admin receives 403 for user create, update, and remove without database writes", async () => {
  let writes = 0;
  globalThis.__adminUserMock = {
    users: { findOne: async () => { writes += 1; return null; }, find: () => ({ toArray: async () => [] }), deleteOne: async () => { writes += 1; } },
    locks: { findOneAndUpdate: async () => { writes += 1; } },
    sessions: { deleteMany: async () => { writes += 1; } }, accounts: { deleteMany: async () => { writes += 1; } },
    banUser: async () => { writes += 1; }, unbanUser: async () => { writes += 1; },
  };
  globalThis.__adminProductMock = { authResult: { error: Response.json({ error: "Forbidden" }, { status: 403 }) } };
  assert.equal((await POST({ json: async () => ({ name: "Admin", email: "admin@example.test", password: "long-enough-password" }) })).status, 403);
  assert.equal((await PATCH({ json: async () => ({ userId: "target", action: "deactivate" }) })).status, 403);
  assert.equal((await DELETE({ json: async () => ({ userId: "target" }) })).status, 403);
  assert.equal(writes, 0);
});

test("failed remove cleanup keeps the admin banned and a retry completes removal", async () => {
  const targetId = new ObjectId();
  const user = { _id: targetId, role: "admin", email: "target@example.test", banned: false };
  let failSessionCleanup = true;
  const users = {
    find: () => ({ toArray: async () => [{ ...user }, { _id: "other", role: "admin", banned: false }] }),
    findOne: async ({ _id }) => _id instanceof ObjectId && _id.equals(user._id) ? user : null,
    deleteOne: async () => { user.deleted = true; return { deletedCount: 1 }; },
  };
  const sessions = { deleteMany: async () => { if (failSessionCleanup) throw new Error("SESSION_CLEANUP_FAILED"); } };
  const accounts = { deleteMany: async () => ({ deletedCount: 1 }) };
  let lock = null;
  const locks = {
    findOneAndUpdate: async (_filter, update) => { lock = update.$set; return { ...lock }; },
    deleteOne: async () => { lock = null; },
  };
  const manager = createAdminUserManagement({ collection: users, lockCollection: locks, sessionCollection: sessions, accountCollection: accounts,
    banUser: async () => { user.banned = true; }, unbanUser: async () => {} });
  await assert.rejects(manager.remove({ userId: targetId.toHexString(), actorId: ID_B, headers: new Headers() }), /SESSION_CLEANUP_FAILED/);
  assert.equal(user.banned, true);
  assert.equal(user.deleted, undefined);
  failSessionCleanup = false;
  await manager.remove({ userId: targetId.toHexString(), actorId: ID_B, headers: new Headers() });
  assert.equal(user.deleted, true);
});

test("an email is available for a new admin after the previous admin is removed", async () => {
  const email = "reusable@example.test";
  const oldId = new ObjectId();
  const otherId = new ObjectId();
  const users = [{ _id: oldId, role: "admin", email, banned: false }, { _id: otherId, role: "admin", email: "other@example.test" }];
  const collection = {
    find: () => ({ toArray: async () => users.filter((user) => !user.deleted).map((user) => ({ ...user })) }),
    findOne: async ({ _id }) => users.find((user) => user._id.equals(_id) && !user.deleted) ?? null,
    deleteOne: async ({ _id }) => { const user = users.find((entry) => entry._id.equals(_id)); user.deleted = true; return { deletedCount: 1 }; },
  };
  const manager = createAdminUserManagement({ collection,
    lockCollection: { findOneAndUpdate: async (_filter, update) => ({ ...update.$set }), deleteOne: async () => {} },
    sessionCollection: { deleteMany: async () => ({ deletedCount: 0 }) }, accountCollection: { deleteMany: async () => ({ deletedCount: 1 }) },
    banUser: async () => { users[0].banned = true; }, unbanUser: async () => {} });
  await manager.remove({ userId: oldId.toHexString(), actorId: ID_B, headers: new Headers() });
  assert.equal(collection.find().toArray && (await collection.find().toArray()).some((user) => user.email === email), false);
});

test("admin user API lists and toggles only after admin authorization", async () => {
  globalThis.__deferAfter = true;
  globalThis.__afterQueue = [];
  globalThis.__adminAuditLogMock = { entries: [] };
  const h = memoryHarness([{ _id: new ObjectId(ID_A), role: "admin", name: "A", email: "a@example.test" }, { _id: new ObjectId(ID_B), role: "admin", name: "B", email: "b@example.test" }]);
  globalThis.__adminUserMock = {
    users: h.users,
    locks: h.locks,
    banUser: async ({ body, headers }) => {
      assert.ok(headers instanceof Headers);
      const user = h.data.find((entry) => entry._id.equals(new ObjectId(body.userId)));
      user.banned = true;
      h.calls.banned.push(body.userId);
      return { user };
    },
    unbanUser: async ({ body, headers }) => {
      assert.ok(headers instanceof Headers);
      return h.manager.activate({ userId: body.userId });
    },
  };
  globalThis.__adminProductMock = { authResult: { session: { user: { id: ID_B, role: "admin" } } } };
  const listed = await GET();
  assert.equal(listed.status, 200);
  const listing = await listed.json();
  assert.equal(listing.users.length, 2);
  assert.equal(listing.isOwner, false);
  const changed = await PATCH({ json: async () => ({ userId: ID_A, action: "deactivate" }) });
  assert.equal(changed.status, 200);
  assert.equal(h.data.find((user) => user._id.equals(new ObjectId(ID_A))).banned, true);
  assert.equal(globalThis.__adminAuditLogMock.entries.length, 0);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries, [{ actorId: ID_B, action: "admin_deactivated", resourceType: "admin_user", recordId: ID_A, before: "", after: "" }]);
  const activated = await PATCH({ json: async () => ({ userId: ID_A, action: "activate" }) });
  assert.equal(activated.status, 200);
  await flushAfterQueue();
  assert.equal(globalThis.__adminAuditLogMock.entries[1].action, "admin_activated");
});

test("DB-authorized owner session without an isOwner session field creates admin internally with an 8-character password", async () => {
  let createInput;
  const newId = new ObjectId();
  let flagUpdate;
  globalThis.__adminUserMock = {
    users: { updateOne: async (filter, update) => { flagUpdate = { filter, update }; return { matchedCount: 1, modifiedCount: 1 }; } },
    locks: {},
    createUser: async (input) => { createInput = input; return { user: { id: newId.toHexString() } }; },
  };
  globalThis.__adminProductMock = { authResult: { session: { user: { id: "owner-id", email: "admin@emarvision.com", name: "Owner", role: "admin" } } } };
  globalThis.__deferAfter = true;
  globalThis.__afterQueue = [];
  const response = await POST({ json: async () => ({ name: "New Admin", email: "new@example.test", password: "12345678", mustChangePassword: false, isOwner: true }) });
  assert.equal(response.status, 201);
  assert.equal(createInput.body.password, "12345678");
  assert.equal(createInput.headers, undefined);
  assert.equal(createInput.body.data.mustChangePassword, true);
  assert.equal(flagUpdate.filter._id.toHexString(), newId.toHexString());
  assert.equal(flagUpdate.update.$set.mustChangePassword, true);
});

test("admin user listing preserves stored isOwner so the owner row can render its badge", async () => {
  let requestedProjection;
  globalThis.__adminUserMock = {
    users: { find: (_filter, options) => { requestedProjection = options.projection; return { toArray: async () => [{ _id: "owner", name: "Owner", email: "admin@example.test", role: "admin", isOwner: true, banned: false }] }; } },
    locks: {},
  };
  globalThis.__adminProductMock = { authResult: { session: { user: { id: "owner", role: "admin", isOwner: true } } } };
  const response = await GET();
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(requestedProjection.isOwner, 1);
  assert.equal(body.users[0].isOwner, true);
});

test("admin user actions use the accessible confirmation dialog and retain item identity", async () => {
  const source = await readFile(new URL("../src/app/admin/(protected)/users/AdminUsers.jsx", import.meta.url), "utf8");
  const dialog = await readFile(new URL("../src/Components/admin/ConfirmDialog.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /window\.confirm/);
  assert.match(source, /setConfirmation\(\{ action: "Remove", user \}\)/);
  assert.match(source, /Are you sure you want to \$\{confirmation\?\.action\.toLowerCase\(\)\} \$\{confirmation\?\.user\.name \|\| confirmation\?\.user\.email\}/);
  assert.match(dialog, /cancelRef\.current\?\.focus\(\)/);
  assert.match(dialog, /event\.key === "Escape"/);
  assert.match(dialog, /disabled=\{pending\}/);
  assert.match(dialog, /bg-red-600/);
});

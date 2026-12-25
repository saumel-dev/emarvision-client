import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { createAdminUserManagement, isUserDisabled } from "../src/app/lib/adminUserManagement.js";
import { GET, PATCH, maxDuration } from "../src/app/api/admin/users/route.js";
import { flushAfterQueue } from "./mocks/next-server.js";

function memoryHarness(initialUsers, { clock = () => new Date() } = {}) {
  const data = initialUsers.map((user) => ({ ...user }));
  let lock = null;
  const users = {
    find(filter) {
      return { toArray: async () => data.filter((user) => !filter.role || user.role === filter.role).map((user) => ({ ...user })) };
    },
    findOne: async (filter) => data.find((user) => user._id === filter._id && user.role === filter.role) ?? null,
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
  const activeSessions = new Set(data.map((user) => user._id));
  const calls = { banned: [], unbanned: [] };
  const manager = createAdminUserManagement({
    collection: users,
    lockCollection: locks,
    wait: async () => new Promise((resolve) => setTimeout(resolve, 2)),
    now: clock,
    banUser: async ({ body }) => {
      calls.banned.push(body.userId);
      const user = data.find((entry) => entry._id === body.userId);
      user.banned = true;
      activeSessions.delete(body.userId);
      return { user };
    },
    unbanUser: async ({ body }) => {
      calls.unbanned.push(body.userId);
      const user = data.find((entry) => entry._id === body.userId);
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

test("owner cannot be deactivated even when another active admin exists", async () => {
  const h = memoryHarness([
    { _id: "owner", role: "admin", isOwner: true, banned: false },
    { _id: "admin-b", role: "admin", banned: false },
  ]);
  await assert.rejects(h.manager.deactivate({ userId: "owner", actorId: "admin-b", headers: new Headers() }), /CANNOT_DISABLE_OWNER/);
  assert.deepEqual(h.calls.banned, []);
});

test("deactivation prevents self-disable and the last active admin", async () => {
  const { manager, calls } = memoryHarness([{ _id: "a", role: "admin" }]);
  await assert.rejects(manager.deactivate({ userId: "a", actorId: "a" }), /CANNOT_DISABLE_SELF/);
  await assert.rejects(manager.deactivate({ userId: "a", actorId: "other" }), /LAST_ACTIVE_ADMIN/);
  assert.deepEqual(calls.banned, []);
});

test("two concurrent deactivations leave at least one active admin and ban revokes sessions", async () => {
  const { manager, data, activeSessions, calls } = memoryHarness([
    { _id: "a", role: "admin", banned: false },
    { _id: "b", role: "admin", banned: false },
  ]);
  const results = await Promise.allSettled([
    manager.deactivate({ userId: "a", actorId: "b" }),
    manager.deactivate({ userId: "b", actorId: "a" }),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected" && result.reason.message === "LAST_ACTIVE_ADMIN").length, 1);
  assert.equal(data.filter((user) => user.role === "admin" && !user.banned).length, 1);
  assert.equal(activeSessions.size, 1);
  assert.equal(calls.banned.length, 1);
});

test("a failed ban releases its owned lock", async () => {
  const h = memoryHarness([{ _id: "a", role: "admin" }, { _id: "b", role: "admin" }]);
  const manager = createAdminUserManagement({
    collection: h.users,
    lockCollection: h.locks,
    banUser: async () => { throw new Error("BAN_FAILED"); },
    unbanUser: async () => {},
  });
  await assert.rejects(manager.deactivate({ userId: "a", actorId: "b" }), /BAN_FAILED/);
  assert.equal(h.locks.getLock(), null);
});

test("an abandoned lock becomes acquirable after its lease expires", async () => {
  let currentTime = new Date("2026-01-01T00:00:00Z");
  const h = memoryHarness([{ _id: "a", role: "admin" }, { _id: "b", role: "admin" }], { clock: () => currentTime });
  h.locks.setLock({ _id: "active-admin-users", owner: "crashed-instance", expiresAt: new Date(currentTime.getTime() - 1) });
  await h.manager.deactivate({ userId: "a", actorId: "b" });
  assert.equal(h.calls.banned.length, 1);
  assert.equal(h.locks.getLock(), null);
});

test("separate managers share one lock, and a stale owner cannot release a newer owner's lock", async () => {
  let currentTime = new Date("2026-01-01T00:00:00Z");
  const h = memoryHarness([{ _id: "a", role: "admin" }, { _id: "b", role: "admin" }], { clock: () => currentTime });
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
  const firstRequest = first.deactivate({ userId: "a", actorId: "b" });
  await firstEntered.promise;
  const firstOwner = h.locks.getLock().owner;
  currentTime = new Date(currentTime.getTime() + 60_001);
  const secondRequest = second.deactivate({ userId: "b", actorId: "a" });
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

test("admin user API lists and toggles only after admin authorization", async () => {
  globalThis.__deferAfter = true;
  globalThis.__afterQueue = [];
  globalThis.__adminAuditLogMock = { entries: [] };
  const h = memoryHarness([{ _id: "a", role: "admin", name: "A", email: "a@example.test" }, { _id: "b", role: "admin", name: "B", email: "b@example.test" }]);
  globalThis.__adminUserMock = {
    users: h.users,
    locks: h.locks,
    banUser: async ({ body }) => {
      const user = h.data.find((entry) => entry._id === body.userId);
      user.banned = true;
      h.calls.banned.push(body.userId);
      return { user };
    },
    unbanUser: async ({ body }) => h.manager.activate({ userId: body.userId }),
  };
  globalThis.__adminProductMock = { authResult: { session: { user: { id: "b", role: "admin" } } } };
  const listed = await GET();
  assert.equal(listed.status, 200);
  const listing = await listed.json();
  assert.equal(listing.users.length, 2);
  assert.equal(listing.isOwner, false);
  const changed = await PATCH({ json: async () => ({ userId: "a", action: "deactivate" }) });
  assert.equal(changed.status, 200);
  assert.equal(h.data.find((user) => user._id === "a").banned, true);
  assert.equal(globalThis.__adminAuditLogMock.entries.length, 0);
  await flushAfterQueue();
  assert.deepEqual(globalThis.__adminAuditLogMock.entries, [{ actorId: "b", action: "admin_deactivated", resourceType: "admin_user", recordId: "a", before: "", after: "" }]);
  const activated = await PATCH({ json: async () => ({ userId: "a", action: "activate" }) });
  assert.equal(activated.status, 200);
  await flushAfterQueue();
  assert.equal(globalThis.__adminAuditLogMock.entries[1].action, "admin_activated");
});

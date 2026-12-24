import assert from "node:assert/strict";
import test, { after } from "node:test";
import { writeFileSync } from "node:fs";
import mongoose from "mongoose";
import { connectDB } from "../../src/app/lib/db.js";
import { createAdminUserManagement } from "../../src/app/lib/adminUserManagement.js";
import Policy from "../../src/app/lib/models/Policy.js";
import seedPolicies from "../../src/data/policy-seed.json" with { type: "json" };
import { ensurePolicies } from "../../src/app/lib/policies.js";

function markIntegrationStage(stage) {
  const marker = process.env.INTEGRATION_STAGE_FILE;
  if (marker) {
    try { writeFileSync(marker, stage, "utf8"); } catch {}
  }
}

markIntegrationStage("connect");
const dbPromise = connectDB();
await dbPromise;
markIntegrationStage("auth");
await mongoose.connection.db.admin().ping();
markIntegrationStage("test");
after(async () => {
  await dbPromise;
  await mongoose.disconnect();
});

test("real ensurePolicies removes all [CLIENT_INPUT] clauses", async () => {
  await dbPromise;
  const slugs = seedPolicies.map(({ slug }) => slug);
  const before = await Policy.find({ slug: { $in: slugs } }).select({ slug: 1 }).lean();
  const existing = new Set(before.map(({ slug }) => slug));
  try {
    const policies = await ensurePolicies();
    assert.ok(policies.length > 0);
    assert.doesNotMatch(JSON.stringify(policies), /\[CLIENT_INPUT:/i);
    for (const policy of policies) {
      for (const section of policy.sections) {
        assert.ok(section.clauses.every((clause) => !/\[CLIENT_INPUT:/i.test(clause)));
      }
    }
  } finally {
    const createdSlugs = slugs.filter((slug) => !existing.has(slug));
    if (createdSlugs.length) await Policy.deleteMany({ slug: { $in: createdSlugs } });
  }
});

test("real MongoDB lock serializes admin deactivation checks and releases its test lock", async () => {
  await dbPromise;
  const locks = mongoose.connection.db.collection("integration_admin_locks");
  const existing = await locks.findOne({ _id: "active-admin-users" });
  assert.equal(existing, null, "dedicated test lock collection must be empty before this test");

  const users = [{ _id: "admin-a", role: "admin", banned: false }, { _id: "admin-b", role: "admin", banned: false }];
  const collection = {
    findOne: async ({ _id }) => users.find((user) => user._id === _id) ?? null,
    find: () => ({ toArray: async () => users.map((user) => ({ ...user })) }),
  };
  const manager = createAdminUserManagement({
    collection,
    lockCollection: locks,
    banUser: async ({ body }) => {
      const user = users.find((entry) => entry._id === body.userId);
      user.banned = true;
      return { user };
    },
    unbanUser: async () => {},
  });

  const results = await Promise.allSettled([
    manager.deactivate({ userId: "admin-a", actorId: "admin-b" }),
    manager.deactivate({ userId: "admin-b", actorId: "admin-a" }),
  ]);
  assert.equal(results.filter(({ status }) => status === "fulfilled").length, 1);
  assert.equal(results.filter(({ status, reason }) => status === "rejected" && reason.message === "LAST_ACTIVE_ADMIN").length, 1);
  assert.equal(await locks.findOne({ _id: "active-admin-users" }), null);
});

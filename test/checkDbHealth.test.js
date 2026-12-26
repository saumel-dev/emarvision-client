import assert from "node:assert/strict";
import test from "node:test";
import { collectDbHealth, formatDbHealth } from "../scripts/check-db-health.mjs";

test("DB health check uses read-only collection operations and emits only safe fields", async () => {
  const calls = [];
  const collections = {
    account: [{ createdAt: new Date("2024-01-02T03:04:05.000Z") }, { createdAt: null }],
    session: [],
  };
  const database = {
    collection(name) {
      calls.push(["collection", name]);
      if (name === "account" || name === "session") {
        return {
          aggregate(pipeline) {
            calls.push(["aggregate", name, pipeline]);
            return { toArray: async () => collections[name] };
          },
        };
      }
      return {
        listIndexes() {
          calls.push(["listIndexes", name]);
          return {
            toArray: async () => name === "applications"
              ? [
                  { name: "_id_", key: { _id: 1 }, v: 2 },
                  { name: "trackingCode_1", key: { trackingCode: 1 }, unique: true, v: 2 },
                ]
              : [],
          };
        },
      };
    },
  };

  const report = await collectDbHealth(database);
  const allowed = new Set(["collection", "aggregate", "listIndexes"]);
  assert.ok(calls.every(([operation]) => allowed.has(operation)), "no insert/update/delete/index-creation operation was called");
  assert.equal(calls.filter(([operation]) => operation === "aggregate").length, 2);
  assert.equal(calls.filter(([operation]) => operation === "listIndexes").length, 3);
  assert.equal(report.orphans.account.count, 2);
  assert.deepEqual(report.orphans.account.createdAt, ["2024-01-02T03:04:05.000Z", null]);
  assert.equal(report.orphans.session.count, 0);
  assert.deepEqual(report.indexes.applications.indexes[1].options, { unique: true });
  assert.ok(report.indexes.applications.missingDeclared.some((index) => index.name === "applications_idempotencyKey_unique"));
  assert.match(formatDbHealth(report), /declared in code but missing/);
  assert.doesNotMatch(formatDbHealth(report), /mongodb(?:\+srv)?:\/\/|password|token|@/i);
});

test("the orphan lookup projects out record IDs and only retains creation dates", async () => {
  let captured;
  const database = {
    collection() {
      return {
        aggregate(pipeline) {
          captured = pipeline;
          return { toArray: async () => [] };
        },
      };
    },
  };
  await collectDbHealth({
    ...database,
    collection(name) {
      if (name === "account" || name === "session") return database.collection(name);
      return { listIndexes: () => ({ toArray: async () => [] }) };
    },
  });
  assert.deepEqual(captured.at(-1), { $project: { _id: 0, createdAt: 1 } });
});

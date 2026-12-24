import test from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { runIntegration, safeErrorDetails } from "../scripts/run-integration-tests.mjs";

const safeEnv = { MONGODB_TEST_URI: "mongodb://unit.invalid/sample_test" };

test("integration runner reports config failures with only safe error name and code", () => {
  const reports = [];
  const status = runIntegration({ env: {}, onFailure: (details) => reports.push(details) });
  assert.equal(status, 1);
  assert.deepEqual(reports, [{ stage: "config", name: "ConfigurationError", code: "MONGODB_TEST_URI_REQUIRED" }]);
});

test("integration runner identifies connect, auth, and test failure stages", () => {
  for (const stage of ["connect", "auth", "test"]) {
    const reports = [];
    const status = runIntegration({
      env: safeEnv,
      getConfig: () => ({ uri: safeEnv.MONGODB_TEST_URI, dbName: "sample_test" }),
      spawn: (_command, _args, options) => {
        writeFileSync(options.env.INTEGRATION_STAGE_FILE, stage, "utf8");
        return { status: 7, error: null };
      },
      onFailure: (details) => reports.push(details),
    });
    assert.equal(status, 7);
    assert.deepEqual(reports, [{ stage, name: "IntegrationTestError", code: "7" }]);
  }
});

test("integration runner hides error messages and rejects unsafe name/code strings", () => {
  assert.deepEqual(safeErrorDetails({ name: "MongoServerError", code: "28000", message: "mongodb://user:secret@private-host" }), { name: "MongoServerError", code: "28000" });
  assert.deepEqual(safeErrorDetails({ name: "private-host", code: "user:secret", message: "sensitive" }), { name: "Error", code: "none" });
});

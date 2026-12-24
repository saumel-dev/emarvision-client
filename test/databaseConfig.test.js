import assert from "node:assert/strict";
import test from "node:test";
import { assertConnectedDatabaseName, getDatabaseConfig } from "../src/app/lib/databaseConfig.js";

test("integration database config requires only MONGODB_TEST_URI and a *_test database", () => {
  assert.throws(
    () => getDatabaseConfig({ MONGODB_URI: "mongodb://unit.invalid/production" }, "test"),
    /MONGODB_TEST_URI is required/,
  );
  assert.throws(
    () => getDatabaseConfig({ MONGODB_TEST_URI: "mongodb://unit.invalid/unsafe", MONGODB_URI: "mongodb://unit.invalid/production" }, "test"),
    /ending in _test/,
  );
  assert.deepEqual(
    getDatabaseConfig({ MONGODB_TEST_URI: "mongodb://unit.invalid/from_uri_test" }, "test"),
    { uri: "mongodb://unit.invalid/from_uri_test", dbName: "from_uri_test", isTest: true },
  );
  assert.deepEqual(
    getDatabaseConfig({ MONGODB_TEST_URI: "mongodb://unit.invalid/from_uri_test", MONGODB_TEST_DB_NAME: "override_test" }, "test"),
    { uri: "mongodb://unit.invalid/from_uri_test", dbName: "override_test", isTest: true },
  );
});

test("database override is ignored outside test runtime and connected names are checked", () => {
  assert.deepEqual(
    getDatabaseConfig({ MONGODB_URI: "mongodb://unit.invalid/ignored", MONGODB_TEST_DB_NAME: "override_test" }, "production"),
    { uri: "mongodb://unit.invalid/ignored", dbName: "emarvision", isTest: false },
  );
  assert.doesNotThrow(() => assertConnectedDatabaseName("safe_test", true));
  assert.throws(() => assertConnectedDatabaseName("emarvision", true), /not ending in _test/);
  assert.doesNotThrow(() => assertConnectedDatabaseName("emarvision", false));
});

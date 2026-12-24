import { spawnSync } from "node:child_process";
import { getDatabaseConfig } from "../src/app/lib/databaseConfig.js";

if (!process.env.MONGODB_TEST_URI) {
  console.error("Integration tests stopped: set MONGODB_TEST_URI to a dedicated *_test database. No connection was attempted.");
  process.exit(1);
}

process.env.NODE_ENV = "test";
try {
  getDatabaseConfig();
} catch (error) {
  console.error(`Integration tests stopped: ${error.message}`);
  process.exit(1);
}

const result = spawnSync(process.execPath, [
  "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
  "--experimental-loader", "./scripts/test-alias-loader.mjs",
  "--test", "test/integration/database.integration.test.js",
], {
  cwd: process.cwd(),
  env: { ...process.env, NODE_ENV: "test" },
  stdio: "ignore",
});

if (result.error || result.status !== 0) {
  console.error("Integration tests failed or could not start. Output suppressed to protect database credentials.");
  process.exit(result.status ?? 1);
}
console.log("Integration tests passed.");

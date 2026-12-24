import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getDatabaseConfig } from "../src/app/lib/databaseConfig.js";

export function safeErrorDetails(error) {
  const safeName = typeof error?.name === "string" && /^[A-Za-z][A-Za-z0-9]{0,39}$/.test(error.name) ? error.name : "Error";
  const safeCode = typeof error?.code === "string" && /^[A-Z0-9_]{1,40}$/.test(error.code) ? error.code : Number.isInteger(error?.code) ? String(error.code) : "none";
  return { name: safeName, code: safeCode };
}

export function runIntegration({ env = process.env, getConfig = getDatabaseConfig, spawn = spawnSync, onFailure = () => {} } = {}) {
  let stage = "config";
  if (!env.MONGODB_TEST_URI) {
    onFailure({ stage, ...safeErrorDetails({ name: "ConfigurationError", code: "MONGODB_TEST_URI_REQUIRED" }) });
    return 1;
  }

  let config;
  try {
    config = getConfig(env, "test");
  } catch (error) {
    onFailure({ stage, ...safeErrorDetails(error) });
    return 1;
  }

  const markerDirectory = mkdtempSync(path.join(os.tmpdir(), "emv-integration-"));
  const markerPath = path.join(markerDirectory, "stage");
  stage = "connect";
  try {
    const result = spawn(process.execPath, [
      "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
      "--experimental-loader", "./scripts/test-alias-loader.mjs",
      "--test", "test/integration/database.integration.test.js",
    ], {
      cwd: process.cwd(),
      env: { ...env, NODE_ENV: "test", MONGODB_TEST_URI: config.uri, MONGODB_TEST_DB_NAME: config.dbName, INTEGRATION_STAGE_FILE: markerPath },
      stdio: "ignore",
    });
    try {
      const marker = readFileSync(markerPath, "utf8");
      if (["connect", "auth", "test"].includes(marker)) stage = marker;
    } catch {}
    if (result.error || result.status !== 0) {
      onFailure({ stage, ...safeErrorDetails(result.error || { name: "IntegrationTestError", code: Number.isInteger(result.status) ? result.status : "none" }) });
      return result.status ?? 1;
    }
    return 0;
  } catch (error) {
    onFailure({ stage, ...safeErrorDetails(error) });
    return 1;
  } finally {
    rmSync(markerDirectory, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const exitCode = runIntegration({ onFailure: ({ stage, name, code }) => console.error(`Integration tests failed at ${stage}; error name=${name} code=${code}.`) });
  if (exitCode) process.exitCode = exitCode;
  else console.log("Integration tests passed.");
}

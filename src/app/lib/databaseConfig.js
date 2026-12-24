function databaseNameFromUri(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/?#]+\/([^?#]*)/i.exec(uri);
  if (!match?.[1]) return "";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return "";
  }
}

export function getDatabaseConfig(env = process.env, runtime = process.env.NODE_ENV) {
  const isTest = runtime === "test";
  const uri = isTest ? env.MONGODB_TEST_URI : env.MONGODB_URI;
  if (!uri) throw new Error(isTest ? "MONGODB_TEST_URI is required for integration tests." : "MongoDB URI is not configured.");

  const dbName = isTest
    ? (env.MONGODB_TEST_DB_NAME || databaseNameFromUri(uri))
    : "emarvision";
  if (!dbName) throw new Error("MongoDB database name is required.");
  if (isTest && !dbName.endsWith("_test")) {
    throw new Error("Integration tests require a database name ending in _test.");
  }

  return { uri, dbName, isTest };
}

export function assertConnectedDatabaseName(name, isTest) {
  if (isTest && (typeof name !== "string" || !name.endsWith("_test"))) {
    throw new Error("Integration tests refused a database not ending in _test.");
  }
}

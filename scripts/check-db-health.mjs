import { MongoClient } from "mongodb";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const COLLECTIONS = {
  applications: [
    { name: "productId_1", key: { productId: 1 }, options: {} },
    { name: "emailStatus_1", key: { emailStatus: 1 }, options: {} },
    { name: "trackingCode_1", key: { trackingCode: 1 }, options: { unique: true } },
    { name: "stage_1", key: { stage: 1 }, options: {} },
    { name: "payment.status_1", key: { "payment.status": 1 }, options: {} },
    { name: "createdAt_-1", key: { createdAt: -1 }, options: {} },
    { name: "productId_1_stage_1_payment.status_1_createdAt_-1", key: { productId: 1, stage: 1, "payment.status": 1, createdAt: -1 }, options: {} },
    { name: "applicant.email_1", key: { "applicant.email": 1 }, options: {} },
    { name: "applicant.phone_1", key: { "applicant.phone": 1 }, options: {} },
    { name: "applications_idempotencyKey_unique", key: { idempotencyKey: 1 }, options: { unique: true, sparse: true } },
  ],
  inquiries: [
    { name: "autoReplyStatus_1", key: { autoReplyStatus: 1 }, options: {} },
    { name: "inquiries_createdAt_desc", key: { createdAt: -1 }, options: {} },
    { name: "inquiries_status_createdAt_desc", key: { status: 1, createdAt: -1 }, options: {} },
  ],
  auditlogs: [
    { name: "auditlogs_createdAt_id_desc", key: { createdAt: -1, _id: -1 }, options: {} },
  ],
};

const AUTH_ORPHAN_PIPELINE = [
  { $lookup: { from: "user", localField: "userId", foreignField: "_id", as: "matchedUsers" } },
  { $match: { matchedUsers: { $eq: [] } } },
  { $project: { _id: 0, createdAt: 1 } },
];

function optionsOf(index) {
  return Object.fromEntries(
    Object.entries(index).filter(([key]) => !["name", "key", "v", "ns"].includes(key)),
  );
}

function dateOnly(value) {
  if (value == null) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function sameKey(left, right) {
  return JSON.stringify(Object.entries(left)) === JSON.stringify(Object.entries(right));
}

function sameOptions(actual, expected) {
  return Object.entries(expected).every(([key, value]) => actual[key] === value);
}

async function readOrphans(database, collectionName) {
  const rows = await database.collection(collectionName).aggregate(AUTH_ORPHAN_PIPELINE).toArray();
  return { count: rows.length, createdAt: rows.map((row) => dateOnly(row.createdAt)) };
}

async function readIndexes(database, collectionName, declared) {
  const indexes = await database.collection(collectionName).listIndexes().toArray();
  const safeIndexes = indexes.map((index) => ({
    name: index.name,
    key: index.key,
    options: optionsOf(index),
  }));
  const missingDeclared = declared.filter((expected) => !safeIndexes.some((actual) =>
    actual.name === expected.name && sameKey(actual.key, expected.key) && sameOptions(actual.options, expected.options),
  )).map(({ name, key, options }) => ({ name, key, options }));
  return { indexes: safeIndexes, missingDeclared };
}

export async function collectDbHealth(database) {
  const orphans = {
    account: await readOrphans(database, "account"),
    session: await readOrphans(database, "session"),
  };
  const indexes = {};
  for (const [collectionName, declared] of Object.entries(COLLECTIONS)) {
    indexes[collectionName] = await readIndexes(database, collectionName, declared);
  }
  return { orphans, indexes };
}

export function formatDbHealth(report) {
  return [
    "Orphan account/session records (no matching user):",
    ...Object.entries(report.orphans).flatMap(([collection, result]) => [
      `  ${collection}: ${result.count}`,
      `  createdAt: ${result.createdAt.length ? result.createdAt.map((date) => date ?? "unknown").join(", ") : "none"}`,
    ]),
    "",
    "Indexes (name, key, options):",
    ...Object.entries(report.indexes).flatMap(([collection, result]) => [
      `  ${collection}:`,
      ...(result.indexes.length
        ? result.indexes.map((index) => `    ${index.name}: key=${JSON.stringify(index.key)} options=${JSON.stringify(index.options)}`)
        : ["    none"]),
      `    declared in code but missing: ${result.missingDeclared.length ? result.missingDeclared.map((index) => index.name).join(", ") : "none"}`,
    ]),
  ].join("\n");
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is not set in the process environment.");
    process.exitCode = 1;
    return;
  }

  const client = new MongoClient(uri, { readPreference: "primaryPreferred" });
  try {
    await client.connect();
    const report = await collectDbHealth(client.db("emarvision"));
    console.log(formatDbHealth(report));
  } catch (error) {
    // Avoid printing driver messages, which can contain server details or credentials.
    console.error(`Database health check failed (${error?.name === "MongoServerSelectionError" ? "connection" : "read"}).`);
    process.exitCode = 1;
  } finally {
    await client.close().catch(() => {});
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { itemTypeByProductId } from "../src/data/productTypes.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadLocalEnv() {
  const envPath = path.join(root, ".env.local");
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || process.env[match[1]] !== undefined) continue;
    let value = match[2];
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

function stableValue(value) {
  if (value === null || typeof value !== "object") return value;
  if (value instanceof Date) return value.toISOString();
  if (value._bsontype === "ObjectId") return value.toString();
  if (Array.isArray(value)) return value.map(stableValue);
  return Object.fromEntries(
    Object.keys(value).sort().map((key) => [key, stableValue(value[key])])
  );
}

function withoutItemType(document) {
  const copy = { ...document };
  delete copy.itemType;
  return stableValue(copy);
}

loadLocalEnv();

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI is not configured.");
}

await mongoose.connect(process.env.MONGODB_URI, {
  dbName: "emarvision",
  serverSelectionTimeoutMS: 10000,
});

try {
  const database = mongoose.connection.db;
  if (database.databaseName !== "emarvision") {
    throw new Error(`Refusing migration: connected to unexpected database '${database.databaseName}'.`);
  }

  const collection = database.collection("products");
  const before = await collection.find({}).toArray();
  const expectedIds = Object.keys(itemTypeByProductId).sort();
  const actualIds = before.map((document) => document.productId).sort();

  if (before.length !== expectedIds.length || JSON.stringify(actualIds) !== JSON.stringify(expectedIds)) {
    throw new Error(
      `Refusing migration: expected exactly 88 known product records, found ${before.length}.`
    );
  }

  const operations = before.map((document) => ({
    updateOne: {
      filter: { _id: document._id },
      update: { $set: { itemType: itemTypeByProductId[document.productId] } },
    },
  }));

  const result = await collection.bulkWrite(operations, { ordered: true });
  const after = await collection.find({}).toArray();
  const beforeById = new Map(before.map((document) => [document.productId, document]));
  const afterById = new Map(after.map((document) => [document.productId, document]));

  for (const productId of expectedIds) {
    const document = afterById.get(productId);
    if (document?.itemType !== itemTypeByProductId[productId]) {
      throw new Error(`Verification failed: product ${productId} has an invalid itemType.`);
    }
    if (JSON.stringify(withoutItemType(beforeById.get(productId))) !== JSON.stringify(withoutItemType(document))) {
      throw new Error(`Verification failed: fields other than itemType changed for product ${productId}.`);
    }
  }

  const counts = after.reduce(
    (summary, document) => ({ ...summary, [document.itemType]: (summary[document.itemType] ?? 0) + 1 }),
    { product: 0, service: 0 }
  );
  console.log(JSON.stringify({
    database: database.databaseName,
    collection: "products",
    matched: result.matchedCount,
    modified: result.modifiedCount,
    counts,
    verified: after.length === 88,
  }, null, 2));
} finally {
  await mongoose.disconnect();
}

import { MongoClient } from "mongodb";
import { getDatabaseConfig, assertConnectedDatabaseName } from "../src/app/lib/databaseConfig.js";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw new Error("Usage: node scripts/set-first-owner.mjs <email>");

const config = getDatabaseConfig();
assertConnectedDatabaseName(config.dbName, config.isTest);
const client = new MongoClient(config.uri);
try {
  await client.connect();
  const users = client.db(config.dbName).collection("user");
  if (await users.findOne({ isOwner: true }, { projection: { _id: 1 } })) throw new Error("An owner is already configured.");
  const result = await users.updateOne({ email, isOwner: { $ne: true } }, { $set: { isOwner: true } });
  if (result.matchedCount !== 1) throw new Error("No user found with that email.");
  console.log(`Owner set for ${email}.`);
} finally {
  await client.close();
}

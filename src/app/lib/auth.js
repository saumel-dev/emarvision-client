import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { assertConnectedDatabaseName, getDatabaseConfig } from "@/app/lib/databaseConfig";

const databaseConfig = getDatabaseConfig();
assertConnectedDatabaseName(databaseConfig.dbName, databaseConfig.isTest);

if (!global._authMongoClient) {
  global._authMongoClient = new MongoClient(databaseConfig.uri);
}
const client = global._authMongoClient;
const db = client.db(databaseConfig.dbName);
export const authDB = db;

// Reuse one connection per serverless instance and make every auth entry point
// await it before touching the adapter. MongoClient.connect() is idempotent
// while connected and can restore a client after a transiently closed topology.
export async function connectAuthDB() {
  assertConnectedDatabaseName(db.databaseName, databaseConfig.isTest);
  await client.connect();
  assertConnectedDatabaseName(client.db(databaseConfig.dbName).databaseName, databaseConfig.isTest);
}

// Better Auth uses baseURL when resolving request URLs and issuing/reading
// cookies. Never let the local .env fallback leak into a production deployment.
const base =
  process.env.NEXT_PUBLIC_BASE_URL &&
  (process.env.NODE_ENV !== "production" ||
    !process.env.NEXT_PUBLIC_BASE_URL.includes("localhost"))
    ? process.env.NEXT_PUBLIC_BASE_URL
    : process.env.NODE_ENV === "production"
      ? "https://www.emarvision.com"
      : "http://localhost:3000";

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: { additionalFields: {
    isOwner: { type: "boolean", required: false, defaultValue: false, input: false },
    mustChangePassword: { type: "boolean", required: false, defaultValue: false, input: false },
  } },
  plugins: [admin()],
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: base,
  trustedOrigins: [
    "https://emarvision.com",
    "https://www.emarvision.com",
    "http://localhost:3000",
  ],
});

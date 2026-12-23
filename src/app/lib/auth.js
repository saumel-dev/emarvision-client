import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";

if (!global._authMongoClient) {
  global._authMongoClient = new MongoClient(process.env.MONGODB_URI);
}
const client = global._authMongoClient;
const db = client.db("emarvision");
export const authDB = db;

// Reuse one connection per serverless instance and make every auth entry point
// await it before touching the adapter. MongoClient.connect() is idempotent
// while connected and can restore a client after a transiently closed topology.
export async function connectAuthDB() {
  await client.connect();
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
  plugins: [admin()],
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: base,
  trustedOrigins: [
    "https://emarvision.com",
    "https://www.emarvision.com",
    "http://localhost:3000",
  ],
});

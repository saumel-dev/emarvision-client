import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const client = new MongoClient(process.env.MONGODB_URI);
const db = client.db("emarvision");

const base = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),
  emailAndPassword: { enabled: true },
  plugins: [admin()],
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: base,
  trustedOrigins: [
    "https://emarvision.com",
    "https://www.emarvision.com",
    "http://localhost:3000",
  ],
  advanced: {
    defaultCookieAttributes: {
      domain: ".emarvision.com",
      sameSite: "lax",
      secure: true,
    },
  },
});

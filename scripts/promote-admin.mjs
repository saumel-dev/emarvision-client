import { MongoClient } from "mongodb";

const email = process.argv[2]?.trim().toLowerCase();
if (!email) {
  console.error("Usage: node scripts/promote-admin.mjs admin@example.com");
  process.exit(1);
}
const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const result = await client.db("emarvision").collection("user").updateOne({ email }, { $set: { role: "admin" } });
console.log(result.matchedCount ? `Admin role ensured for ${email}.` : `No user found for ${email}.`);
await client.close();

import { MongoClient } from "mongodb";
const [email, password, name = "Emarvision Admin"] = process.argv.slice(2);
if (!email || !password) {
  console.error("Usage: npm run create-admin -- admin@example.com 'strong-password' 'Admin name'");
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}
const { auth } = await import("../src/app/lib/auth.js");

const client = new MongoClient(process.env.MONGODB_URI);
await client.connect();
const users = client.db("emarvision").collection("user");
const existing = await users.findOne({ email: email.toLowerCase() });
if (!existing) {
  const result = await auth.api.createUser({ body: { email: email.toLowerCase(), password, name, role: "admin" } });
  if (result?.error) throw new Error(result.error.message);
  console.log(`Created admin ${email}.`);
} else {
  await users.updateOne({ _id: existing._id }, { $set: { role: "admin", name } });
  try {
    await auth.api.setUserPassword({ body: { userId: String(existing._id), newPassword: password } });
  } catch (error) {
    console.warn(`Role fixed for ${email}, but password was not changed: ${error.message}`);
  }
  console.log(`Updated admin role for ${email}.`);
}
await client.close();

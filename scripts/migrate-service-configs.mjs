import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Product from "../src/app/lib/models/Product.js";
import ServiceConfig from "../src/app/lib/models/ServiceConfig.js";
import { createDefaultServiceConfig } from "../src/app/lib/serviceConfigDefaults.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const envPath = path.join(root, ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
  }
}

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
await mongoose.connect(process.env.MONGODB_URI, { dbName: "emarvision" });
try {
  const services = await Product.find({ itemType: "service" }).select("productId price").lean();
  let created = 0;
  for (const service of services) {
    const result = await ServiceConfig.updateOne(
      { productId: service.productId },
      { $setOnInsert: createDefaultServiceConfig(service.productId, service.price) },
      { upsert: true }
    );
    if (result.upsertedCount) created += 1;
  }
  console.log(JSON.stringify({ services: services.length, created, unchanged: services.length - created }, null, 2));
} finally {
  await mongoose.disconnect();
}

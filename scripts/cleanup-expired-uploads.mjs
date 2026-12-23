import mongoose from "mongoose";
import ApplicationUpload from "../src/app/lib/models/ApplicationUpload.js";
import { deleteAuthenticatedAsset } from "../src/app/lib/cloudinarySignedUrl.js";
import { runOrphanCleanup } from "./document-cleanup.mjs";

const execute = process.argv.includes("--execute");
if (process.argv.some((arg) => !["--execute", "--dry-run"].includes(arg))) throw new Error("Use only --dry-run (default) or --execute.");
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI must be provided in the environment.");
await mongoose.connect(process.env.MONGODB_URI, { dbName: "emarvision" });
try {
  if (execute) {
    const indexes = await ApplicationUpload.collection.indexes();
    const ttl = indexes.find((index) => index.key?.expiresAt === 1 && Number.isFinite(index.expireAfterSeconds));
    if (ttl) {
      await ApplicationUpload.collection.dropIndex(ttl.name);
      console.log(`Removed legacy TTL index ${ttl.name}; expired upload records are retained for cleanup.`);
    }
  }
  const result = await runOrphanCleanup({ ApplicationUpload, deleteAsset: deleteAuthenticatedAsset, execute, log: (entry) => console.log(JSON.stringify(entry)) });
  console.log(JSON.stringify(result));
} finally { await mongoose.disconnect(); }

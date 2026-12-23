import mongoose from "mongoose";
import Application from "../src/app/lib/models/Application.js";
import { deleteAuthenticatedAsset } from "../src/app/lib/cloudinarySignedUrl.js";
import { runRetentionCleanup } from "./document-cleanup.mjs";

const execute = process.argv.includes("--execute");
if (process.argv.some((arg) => !["--execute", "--dry-run"].includes(arg))) throw new Error("Use only --dry-run (default) or --execute.");
const days = process.env.DOCUMENT_RETENTION_DAYS;
if (days && (!Number.isInteger(Number(days)) || Number(days) <= 0)) throw new Error("DOCUMENT_RETENTION_DAYS must be a positive whole number; unset or 0 disables cleanup.");
if (!days || Number(days) === 0) {
  console.log("Application document retention is disabled; no documents will be removed.");
} else {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI must be provided in the environment.");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "emarvision" });
  try {
    const result = await runRetentionCleanup({ Application, deleteAsset: deleteAuthenticatedAsset, days, execute, log: (entry) => console.log(JSON.stringify(entry)) });
    console.log(JSON.stringify(result));
  } finally { await mongoose.disconnect(); }
}

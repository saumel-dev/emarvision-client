import nextEnv from "@next/env";
import mongoose from "mongoose";

nextEnv.loadEnvConfig(process.cwd());

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is not configured.");
  process.exit(1);
}

try {
  await mongoose.connect(process.env.MONGODB_URI, { dbName: "emarvision" });
  const db = mongoose.connection.db;
  const visibleServices = await db.collection("products").find(
    { itemType: "service", visible: true },
    { projection: { productId: 1 } }
  ).toArray();
  const ids = visibleServices.map(({ productId }) => productId);
  const configs = await db.collection("serviceconfigs").find(
    { productId: { $in: ids } },
    { projection: { productId: 1, "description.status": 1 } }
  ).toArray();
  const changed = configs.filter((config) => config.description?.status !== "active");

  if (changed.length) {
    await db.collection("serviceconfigs").updateMany(
      { productId: { $in: changed.map(({ productId }) => productId) } },
      { $set: { "description.status": "active" } }
    );
  }

  console.log(JSON.stringify({
    visibleServices: ids.length,
    configsActivated: changed.map(({ productId }) => productId),
    visibleServicesWithoutConfig: ids.filter((id) => !configs.some((config) => config.productId === id)),
  }, null, 2));
} catch (error) {
  console.error("Could not activate visible service configs:", error.name);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}

import mongoose from "mongoose";
import { assertConnectedDatabaseName, getDatabaseConfig } from "@/app/lib/databaseConfig";

let cached = global._mongoose;
if (!cached) {
  cached = global._mongoose = { conn: null, promise: null };
}

export async function connectDB() {
  const config = getDatabaseConfig();
  assertConnectedDatabaseName(config.dbName, config.isTest);
  if (cached.conn) {
    assertConnectedDatabaseName(cached.conn.connection.name, config.isTest);
    return cached.conn;
  }
  if (!cached.promise) {
    cached.promise = mongoose.connect(config.uri, {
      dbName: config.dbName,
    });
  }
  cached.conn = await cached.promise;
  assertConnectedDatabaseName(cached.conn.connection.name, config.isTest);
  return cached.conn;
}

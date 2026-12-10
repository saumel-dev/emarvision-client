import { connectDB } from "@/app/lib/db";
import RateLimitBucket from "@/app/lib/models/RateLimitBucket";

export async function rateLimit(key, limit = 10, windowMs = 60_000) {
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);
  await connectDB();
  const active = await RateLimitBucket.findOneAndUpdate(
    { key, resetAt: { $gt: now }, count: { $lt: limit } },
    { $inc: { count: 1 } },
    { new: true }
  ).lean();
  if (active) return true;
  const expired = await RateLimitBucket.findOneAndUpdate(
    { key, resetAt: { $lte: now } },
    { $set: { count: 1, resetAt } },
    { new: true }
  ).lean();
  if (expired) return true;
  try {
    await RateLimitBucket.create({ key, count: 1, resetAt });
    return true;
  } catch (error) {
    if (error?.code === 11000) {
      const current = await RateLimitBucket.findOne({ key }).select("count resetAt").lean();
      if (current?.resetAt > now && current.count >= limit) return false;
      return rateLimit(key, limit, windowMs);
    }
    throw error;
  }
}

export function requestAddress(request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
